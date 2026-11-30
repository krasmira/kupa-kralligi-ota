/**
 * Market chest opening: drop → tap to shake (×2) → burst → item card flips in → collect.
 * Particles on a canvas, everything else is CSS animation.
 */
import { audio } from '../game/audio';
import { haptics } from '../game/haptics';
import { openTopLayer, closeTopLayer } from './dialogs';
import { gearArtSrc } from './icons';

export interface ChestOpenInfo {
  kind: 'silver' | 'gold';
  slot: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  itemName: string;
  rarityName: string;
  color: string;
  cardsAdded: number;
  bonusGold?: number;
  stars?: number;
  lang: 'tr' | 'en';
}

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  max: number;
  color: string;
  kind: 'coin' | 'spark' | 'star';
  spin: number;
}

const $ = (id: string) => document.getElementById(id) as HTMLElement;
let dlg: HTMLDialogElement | null = null;
let raf = 0;
let parts: P[] = [];
let step = 0;
let autoTimer = 0;
let info: ChestOpenInfo | null = null;
let resolveClose: (() => void) | null = null;

function ensureDom(): HTMLDialogElement {
  if (dlg) return dlg;
  dlg = document.createElement('dialog');
  dlg.id = 'chestOpenDialog';
  dlg.className = 'co-dialog';
  dlg.innerHTML = `
    <div class="co-stage" id="coStage">
      <div class="co-rays" aria-hidden="true"></div>
      <div class="co-rays co-rays--b" aria-hidden="true"></div>
      <div class="co-glow" aria-hidden="true"></div>
      <canvas class="co-fx" id="coFx" aria-hidden="true"></canvas>
      <div class="co-title" id="coTitle"></div>
      <div class="co-chest-wrap" id="coChestWrap"><div class="co-chest-inner" aria-hidden="true"></div><img class="co-chest co-chest--body" id="coChest" alt="" draggable="false" /><img class="co-chest co-chest--lid" id="coChestLid" alt="" draggable="false" /><div class="co-chest-beam" aria-hidden="true"></div><div class="co-chest-shine"></div></div>
      <div class="co-hint" id="coHint"></div>
      <div class="co-flash" aria-hidden="true"></div>
      <div class="co-card" id="coCard">
        <div class="co-card-ribbon" id="coRibbon"></div>
        <div class="co-card-art"><img id="coItemImg" alt="" draggable="false" /></div>
        <div class="co-card-stars" id="coStars"></div>
        <div class="co-card-name" id="coItemName"></div>
        <div class="co-card-rewards" id="coRewards"></div>
      </div>
      <button type="button" class="btn-fight-royal co-collect" id="coCollect"><span>TOPLA</span></button>
    </div>`;
  document.body.appendChild(dlg);
  dlg.addEventListener('cancel', (e) => e.preventDefault());
  $('coStage').addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('#coCollect')) return;
    advance();
  });
  $('coCollect').addEventListener('click', close);
  return dlg;
}

function setStep(n: number): void {
  step = n;
  const st = $('coStage');
  st.dataset.step = String(n);
  window.clearTimeout(autoTimer);
  // never get stuck: advance on its own if the player doesn't tap
  if (n >= 1 && n <= 3) autoTimer = window.setTimeout(advance, n === 1 ? 2200 : 900);
}

function advance(): void {
  if (!info) return;
  if (step === 0) return; // still dropping
  if (step === 1 || step === 2) {
    setStep(step + 1);
    const wrap = $('coChestWrap');
    wrap.classList.remove('shake');
    void wrap.offsetWidth;
    wrap.classList.add('shake');
    audio.playAttack();
    void haptics.light();
    burst(10 + step * 8, 0.55, false);
    $('coHint').textContent = info.lang === 'tr' ? (step === 2 ? 'BİR DAHA!' : 'AÇ!') : step === 2 ? 'AGAIN!' : 'OPEN!';
    return;
  }
  if (step === 3) {
    open();
  }
}

function open(): void {
  if (!info) return;
  setStep(4);
  const big = info.rarity === 'legendary' ? 2.2 : info.rarity === 'epic' ? 1.6 : 1;
  burst(Math.round(70 * big), 1, true);
  audio.playFanfare();
  void haptics.heavy();
  // lid swings open first (step 4), then the item card flies out (step 5)
  window.setTimeout(() => {
    setStep(5);
    audio.playBuyCard();
    void haptics.success();
    if (info && info.rarity !== 'common') window.setTimeout(() => burst(Math.round(26 * big), 0.8, true, 0.42), 260);
  }, 1100);
}

function close(): void {
  window.clearTimeout(autoTimer);
  cancelAnimationFrame(raf);
  parts = [];
  info = null;
  if (dlg) void closeTopLayer(dlg);
  resolveClose?.();
  resolveClose = null;
}

/** Spawn particles from the chest. */
function burst(n: number, power: number, withCoins: boolean, yFrac = 0.5): void {
  if (!info) return;
  const cv = $('coFx') as HTMLCanvasElement;
  const w = cv.width;
  const h = cv.height;
  const cx = w / 2;
  const cy = h * yFrac;
  const dpr = w / Math.max(1, cv.clientWidth);
  const cols = [info.color, '#ffffff', '#fde68a', info.color];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (220 + Math.random() * 520) * power * dpr;
    const coin = withCoins && Math.random() < (info.kind === 'gold' ? 0.4 : 0.22);
    parts.push({
      x: cx + (Math.random() - 0.5) * 30 * dpr,
      y: cy + (Math.random() - 0.5) * 20 * dpr,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 260 * power * dpr,
      r: (coin ? 7 + Math.random() * 4 : 2 + Math.random() * 4) * dpr,
      life: 0,
      max: 0.9 + Math.random() * 0.9,
      color: coin ? '#fbbf24' : cols[i % cols.length],
      kind: coin ? 'coin' : Math.random() < 0.35 ? 'star' : 'spark',
      spin: Math.random() * 6,
    });
  }
}

function loop(ts: number, last: number): void {
  const cv = $('coFx') as HTMLCanvasElement;
  const dt = Math.min(0.05, (ts - last) / 1000);
  const r = cv.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.round(r.width * dpr);
  const H = Math.round(r.height * dpr);
  if (cv.width !== W || cv.height !== H) {
    cv.width = W;
    cv.height = H;
  }
  const ctx = cv.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, W, H);
    const g = 900 * dpr;
    for (const p of parts) {
      p.life += dt;
      p.vy += g * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.spin += dt * 8;
      const a = Math.max(0, 1 - p.life / p.max);
      ctx.globalAlpha = a;
      if (p.kind === 'coin') {
        const sx = Math.abs(Math.cos(p.spin)) * p.r + 1;
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, sx + 1.5 * dpr, p.r + 1.5 * dpr, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fcd34d';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, sx, p.r, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'star') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spin * 0.4);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        const s = p.r * 2.2;
        ctx.moveTo(0, -s);
        ctx.quadraticCurveTo(0, 0, s, 0);
        ctx.quadraticCurveTo(0, 0, 0, s);
        ctx.quadraticCurveTo(0, 0, -s, 0);
        ctx.quadraticCurveTo(0, 0, 0, -s);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    parts = parts.filter((p) => p.life < p.max);
  }
  raf = requestAnimationFrame((t) => loop(t, ts));
}

/** Play the full opening sequence; resolves when the player taps TOPLA. */
export function playChestOpening(i: ChestOpenInfo): Promise<void> {
  const d = ensureDom();
  info = i;
  parts = [];
  const tr = i.lang === 'tr';
  const st = $('coStage');
  st.className = `co-stage co-stage--${i.kind} co-r--${i.rarity}`;
  st.style.setProperty('--co-col', i.color);
  const chestSrc = i.kind === 'gold' ? './assets/ui/royal-chest-hd.png' : './assets/ui/silver-chest-hd.png';
  ($('coChest') as HTMLImageElement).src = chestSrc;
  ($('coChestLid') as HTMLImageElement).src = chestSrc;
  $('coTitle').textContent = i.kind === 'gold' ? (tr ? 'ALTIN SANDIK' : 'GOLD CHEST') : tr ? 'GÜMÜŞ SANDIK' : 'SILVER CHEST';
  $('coHint').textContent = tr ? 'DOKUN!' : 'TAP!';
  $('coRibbon').textContent = i.rarityName.toLocaleUpperCase(tr ? 'tr-TR' : 'en-US');
  ($('coItemImg') as HTMLImageElement).src = gearArtSrc(i.slot, i.rarity);
  $('coItemName').textContent = i.itemName;
  const stars = i.stars ?? { common: 1, rare: 2, epic: 3, legendary: 4 }[i.rarity];
  $('coStars').innerHTML = '★'.repeat(stars);
  $('coRewards').innerHTML =
    `<span class="co-chip co-chip--card">+${i.cardsAdded} ${tr ? 'Kart' : i.cardsAdded > 1 ? 'Cards' : 'Card'}</span>` +
    (i.bonusGold ? `<span class="co-chip co-chip--gold"><i></i>+${i.bonusGold}</span>` : '');
  ($('coCollect') as HTMLElement).querySelector('span')!.textContent = tr ? 'TOPLA' : 'COLLECT';
  const wrap = $('coChestWrap');
  wrap.classList.remove('shake');
  openTopLayer(d);
  setStep(0);
  window.clearTimeout(autoTimer);
  window.setTimeout(() => {
    if (info !== i) return;
    void haptics.medium();
    burst(14, 0.45, false, 0.56);
    setStep(1);
  }, 620);
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame((t) => loop(t, t));
  return new Promise<void>((res) => {
    resolveClose = res;
  });
}
