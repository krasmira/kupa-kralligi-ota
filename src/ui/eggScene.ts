/**
 * Egg cinematics: finding the dragon egg after the boss, and hatching it in the Pets screen.
 * Pixel scene on a canvas inside a full-screen layer; the player's own hero walks up to the egg.
 */
import { drawFullBodyHero } from '../game/characters';
import { drawPet } from '../game/pets';
import type { HeroId } from '../game/types';

const W = 300;
const H = 200;

function drawEgg(ctx: CanvasRenderingContext2D, x: number, y: number, sc: number, glow: number, crack: number, time: number): void {
  ctx.save();
  ctx.translate(x, y);
  if (glow > 0) {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 60 * sc);
    g.addColorStop(0, `rgba(165, 243, 252, ${0.55 * glow})`);
    g.addColorStop(1, 'rgba(165, 243, 252, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-60 * sc, -60 * sc, 120 * sc, 120 * sc);
  }
  ctx.scale(sc, sc);
  ctx.fillStyle = '#0b1530';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createLinearGradient(-15, -20, 15, 20);
  body.addColorStop(0, '#f0f9ff');
  body.addColorStop(0.5, '#93c5fd');
  body.addColorStop(1, '#3b82f6');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // crystal spots
  ctx.fillStyle = '#a5f3fc';
  for (const [sx, sy, r] of [[-6, -8, 3], [5, -2, 4], [-3, 8, 3], [7, 10, 2]] as Array<[number, number, number]>) {
    ctx.beginPath();
    ctx.moveTo(sx, sy - r);
    ctx.lineTo(sx + r, sy);
    ctx.lineTo(sx, sy + r);
    ctx.lineTo(sx - r, sy);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillRect(-9, -14, 3, 7);
  // cracks
  if (crack > 0) {
    ctx.strokeStyle = '#0b1530';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const n = Math.ceil(crack * 6);
    let cx = -12;
    let cy = -2;
    ctx.moveTo(cx, cy);
    for (let i = 0; i < n; i++) {
      cx += 4;
      cy += i % 2 ? 4 : -4;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
    if (crack > 0.7) {
      ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * Math.sin(time * 20)})`;
      ctx.fillRect(-2, -3, 4, 2);
    }
  }
  ctx.restore();
}

function caveBg(ctx: CanvasRenderingContext2D, time: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#07142e');
  g.addColorStop(1, '#16457a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 10; i++) {
    const x = 10 + i * 31;
    const len = 14 + ((i * 13) % 18);
    ctx.fillStyle = '#5fa8d3';
    ctx.beginPath();
    ctx.moveTo(x - 5, 0);
    ctx.lineTo(x, len);
    ctx.lineTo(x + 5, 0);
    ctx.fill();
  }
  ctx.fillStyle = '#dbeafe';
  ctx.fillRect(0, 160, W, 40);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 160, W, 3);
  // nest of ice shards around the egg spot
  ctx.fillStyle = '#7dd3fc';
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(190 + i * 9 - 4, 162);
    ctx.lineTo(190 + i * 9, 150 - Math.abs(i) * -2);
    ctx.lineTo(190 + i * 9 + 4, 162);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(200, 240, 255, 0.7)';
  for (let i = 0; i < 14; i++) ctx.fillRect((i * 47 + time * 10) % W, (i * 31 + time * 18) % 160, 2, 2);
}

function layer(): { el: HTMLDivElement; cv: HTMLCanvasElement; caption: HTMLDivElement; btns: HTMLDivElement } {
  document.getElementById('eggLayer')?.remove();
  const el = document.createElement('div');
  el.id = 'eggLayer';
  el.className = 'mode-layer egg-layer';
  el.innerHTML = `<div class="mode-sheet egg-sheet"><canvas class="egg-cv" width="${W * 2}" height="${H * 2}"></canvas><div class="egg-caption"></div><div class="mode-btns egg-btns"></div></div>`;
  document.body.appendChild(el);
  const cv = el.querySelector('canvas') as HTMLCanvasElement;
  return { el, cv, caption: el.querySelector('.egg-caption') as HTMLDivElement, btns: el.querySelector('.egg-btns') as HTMLDivElement };
}

/** After the dragon falls: hero walks slowly to the egg, it rises, trembles and glows. */
export function playEggFind(heroId: HeroId, tr: boolean, onDone: (action: 'ok' | 'rush') => void, rushCost: number, minutes: number): void {
  const { el, cv, caption, btns } = layer();
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const t0 = performance.now();
  let shownButtons = false;
  caption.textContent = tr ? 'Ejderin yuvasında bir şey parlıyor…' : 'Something glows in the dragon’s nest…';
  const tick = (now: number): void => {
    if (!el.isConnected) return;
    const t = (now - t0) / 1000;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.imageSmoothingEnabled = false;
    caveBg(ctx, t);
    // hero walks in slowly (0 → 2.6s)
    const walk = Math.min(1, t / 2.6);
    const hx = 30 + walk * 118;
    drawFullBodyHero(ctx, heroId, hx, 160, { walkPhase: t * 5, isWalking: walk < 1, attackAnim: 0, hitFlash: 0, scale: 0.8 });
    // egg: rests, then floats up (2.6 → 4s), trembles (4 → 5.4s)
    const rise = Math.max(0, Math.min(1, (t - 2.6) / 1.4));
    const shake = t > 4 ? Math.sin(t * 40) * Math.min(3, (t - 4) * 3) : 0;
    const ey = 140 - rise * 46 + Math.sin(t * 2.2) * rise * 3;
    drawEgg(ctx, 190 + shake, ey, 1.2, 0.3 + rise * 0.7 + (t > 4 ? 0.3 : 0), 0, t);
    if (t > 4.2) {
      ctx.fillStyle = '#fef9c3';
      for (let i = 0; i < 6; i++) {
        const a = t * 2 + i;
        ctx.fillRect(190 + Math.cos(a) * 30, ey + Math.sin(a * 1.3) * 24, 2, 2);
      }
    }
    if (t > 2.6 && t < 4) caption.textContent = tr ? 'Yumurta yavaşça havaya yükseliyor…' : 'The egg slowly rises into the air…';
    if (t >= 4 && !shownButtons) caption.textContent = tr ? 'Titriyor! İçinde bir şey kıpırdıyor…' : 'It trembles! Something moves inside…';
    if (t >= 5.6 && !shownButtons) {
      shownButtons = true;
      caption.innerHTML = tr
        ? `<b>BUZ EJDERİ YUMURTASI</b> senin!<br>Kuluçkada: <b>${minutes} dk</b> sonra çatlar. Petler ekranından takip et.`
        : `The <b>ICE DRAGON EGG</b> is yours!<br>Incubating: hatches in <b>${minutes} min</b>. Track it in Pets.`;
      btns.innerHTML = `<button type="button" class="mode-go" data-a="ok">${tr ? 'Kuluçkaya Koy' : 'Incubate'}</button><button type="button" class="mode-go mode-go--alt" data-a="rush">💎 ${rushCost} ${tr ? 'Hemen Çatlat' : 'Hatch Now'}</button>`;
      btns.querySelectorAll<HTMLButtonElement>('button').forEach((b) =>
        b.addEventListener('click', () => {
          el.remove();
          onDone(b.dataset.a as 'ok' | 'rush');
        }),
      );
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** Hatch: egg shakes, cracks, bursts — the baby pet pops out. */
export function playHatch(petId: string, tr: boolean, petName: string, onDone: () => void): void {
  const { el, cv, caption, btns } = layer();
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const t0 = performance.now();
  let done = false;
  caption.textContent = tr ? 'Yumurta çatlıyor…' : 'The egg is cracking…';
  const tick = (now: number): void => {
    if (!el.isConnected) return;
    const t = (now - t0) / 1000;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.imageSmoothingEnabled = false;
    caveBg(ctx, t);
    if (t < 2.4) {
      const shake = Math.sin(t * 38) * Math.min(4, t * 2.5);
      drawEgg(ctx, 150 + shake, 120 - Math.min(1, t) * 20, 1.5, 0.6 + t * 0.2, Math.min(1, t / 2), t);
    } else {
      // burst + baby
      const q = Math.min(1, (t - 2.4) / 0.5);
      ctx.fillStyle = `rgba(255,255,255,${1 - q})`;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const r = 10 + q * 50;
        ctx.fillStyle = '#bfdbfe';
        ctx.fillRect(150 + Math.cos(a) * r, 100 + Math.sin(a) * r, 4, 3);
      }
      drawPet(ctx, petId, 150, 150, t, 2.6);
      if (!done && t > 3) {
        done = true;
        caption.innerHTML = tr ? `<b>${petName}</b> doğdu! Petler’den kuşan ve besleyerek büyüt.` : `<b>${petName}</b> is born! Equip it in Pets and feed it to grow.`;
        btns.innerHTML = `<button type="button" class="mode-go">${tr ? 'Harika!' : 'Awesome!'}</button>`;
        btns.querySelector('button')?.addEventListener('click', () => {
          el.remove();
          onDone();
        });
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
