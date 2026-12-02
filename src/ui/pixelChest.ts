/**
 * Event chest drawn as pixel art (matches the game's sprites) with a real lid:
 * closed → shakes → lid pops back → gold pile, light beam and coins burst out.
 */
const SW = 34;
const SH = 30;
const C = {
  O: '#2a1608', w: '#6b3a1a', W: '#8b4f24', L: '#a8652e', i: '#3d1d0b', I: '#5a2c12',
  g: '#a8681a', G: '#e8b43a', Y: '#fde68a', r: '#dc2626', R: '#fca5a5', k: '#1c1208',
};
type Px = (x: number, y: number, w: number, h: number, c: string) => void;
const BANDS = [6, 25];

function sprite(draw: (p: Px) => void): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = SW;
  cv.height = SH;
  const g = cv.getContext('2d')!;
  draw((x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  });
  return cv;
}

function body(p: Px): void {
  p(1, 14, 32, 15, C.O);
  p(2, 15, 30, 13, C.W);
  for (const y of [15, 19, 23]) p(2, y, 30, 1, C.L);
  for (const y of [18, 22]) p(2, y, 30, 1, C.w);
  p(2, 25, 30, 2, C.g);
  p(2, 25, 30, 1, C.G);
  p(2, 27, 30, 1, C.w);
  for (const bx of BANDS) {
    p(bx, 15, 3, 13, C.G);
    p(bx, 15, 1, 13, C.Y);
    p(bx + 2, 15, 1, 13, C.g);
    p(bx + 1, 17, 1, 1, C.g);
    p(bx + 1, 23, 1, 1, C.g);
  }
  // lock plate (spans the lid seam)
  p(13, 12, 8, 9, C.O);
  p(14, 13, 6, 7, C.G);
  p(14, 13, 1, 7, C.Y);
  p(19, 13, 1, 7, C.g);
  p(14, 19, 6, 1, C.g);
  p(16, 15, 2, 2, C.k);
  p(16.5, 17, 1, 2, C.k);
}

function lidClosed(p: Px, dy = 0): void {
  p(6, 3 + dy, 22, 1, C.O);
  p(4, 4 + dy, 26, 1, C.O);
  p(5, 4 + dy, 24, 1, C.L);
  p(3, 5 + dy, 28, 1, C.O);
  p(4, 5 + dy, 26, 1, C.L);
  p(1, 6 + dy, 32, 8, C.O);
  p(2, 6 + dy, 30, 7, C.W);
  p(2, 6 + dy, 30, 2, C.L);
  p(2, 9 + dy, 30, 1, C.w);
  p(2, 12 + dy, 30, 2, C.G);
  p(2, 12 + dy, 30, 1, C.Y);
  for (const bx of BANDS) {
    p(bx, 4 + dy, 3, 9, C.G);
    p(bx, 4 + dy, 1, 9, C.Y);
    p(bx + 2, 4 + dy, 1, 9, C.g);
  }
  p(15, 6 + dy, 4, 3, C.O);
  p(16, 6 + dy, 2, 2, C.r);
  p(16, 6 + dy, 1, 1, C.R);
}

function lidOpen(p: Px): void {
  // inside of the lid, tipped back (perspective trapezoid), far edge on top
  for (let y = 0; y <= 12; y++) {
    const l = Math.max(1, 6 - Math.floor((y * 5) / 12));
    const r = 33 - l;
    p(l - 1, y, r - l + 2, 1, C.O);
    if (y === 0 || y === 12) continue;
    p(l, y, r - l, 1, y <= 2 ? C.G : y % 3 === 0 ? '#5c3016' : '#7a4220');
    if (y === 1) p(l, y, r - l, 1, C.Y);
  }
  for (const bx of BANDS) {
    p(bx, 3, 3, 9, C.G);
    p(bx, 3, 1, 9, C.Y);
    p(bx + 2, 3, 1, 9, C.g);
  }
}

function goldPile(p: Px): void {
  p(2, 12, 30, 3, C.i);
  for (let y = 7; y <= 14; y++) {
    const hw = Math.min(14, Math.round((y - 6) * 2.2));
    p(17 - hw, y, hw * 2, 1, C.G);
    p(17 - hw, y, 1, 1, C.O);
    p(17 + hw - 1, y, 1, 1, C.O);
    if (y === 7) p(17 - hw, y - 1, hw * 2, 1, C.O);
  }
  // shine on the mound + coin edges
  p(14, 7, 4, 1, C.Y);
  p(12, 8, 3, 1, C.Y);
  p(10, 10, 2, 1, C.Y);
  for (const [x, y] of [[8, 12], [13, 11], [19, 10], [22, 12], [26, 13], [6, 14], [16, 12], [24, 9]] as const) {
    p(x, y, 2, 1, C.Y);
    p(x, y + 1, 2, 1, C.g);
  }
  // gems
  p(10, 12, 2, 2, C.r);
  p(10, 12, 1, 1, C.R);
  p(21, 10, 2, 2, '#22d3ee');
  p(21, 10, 1, 1, '#cffafe');
  p(25, 12, 2, 2, '#a855f7');
  p(25, 12, 1, 1, '#e9d5ff');
}

let frames: HTMLCanvasElement[] | null = null;
function getFrames(): HTMLCanvasElement[] {
  if (frames) return frames;
  const closed = sprite((p) => {
    lidClosed(p);
    body(p);
  });
  const half = sprite((p) => {
    p(2, 10, 30, 4, C.Y);
    lidClosed(p, -4);
    body(p);
  });
  const open = sprite((p) => {
    lidOpen(p);
    goldPile(p);
    body(p);
  });
  frames = [closed, half, open];
  return frames;
}

const CW = 186;
const CH = 150;
const K = 4; // pixel size

interface Coin { x: number; y: number; vx: number; vy: number; s: number }

function render(cv: HTMLCanvasElement, t: number, openT: number | null, coins: Coin[]): void {
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (cv.width !== CW * dpr) {
    cv.width = CW * dpr;
    cv.height = CH * dpr;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, CW, CH);
  ctx.imageSmoothingEnabled = false;
  const [closed, half, open] = getFrames();
  const cx = CW / 2;
  const baseY = CH - 8;
  const ot = openT === null ? -1 : openT;
  let frame = closed;
  let rot = 0;
  let jx = 0;
  let sq = 1;
  if (ot >= 0 && ot < 0.7) {
    rot = Math.sin(ot * 38) * 0.07 * (0.4 + ot);
    jx = Math.sin(ot * 51) * 1.5;
  } else if (ot >= 0.7 && ot < 0.84) {
    frame = half;
    sq = 0.9;
  } else if (ot >= 0.84) {
    frame = open;
    sq = ot < 1.0 ? 1.08 - (ot - 0.84) * 0.5 : 1;
  }
  const isOpen = frame === open;
  // shadow
  ctx.fillStyle = 'rgba(40, 16, 0, 0.35)';
  ctx.fillRect(cx - 58, baseY - 2, 116, 6);
  // light beam + glow from the open chest
  if (isOpen) {
    const a = Math.min(1, (ot - 0.84) * 4);
    ctx.save();
    ctx.globalAlpha = a * (0.75 + 0.15 * Math.sin(t * 5));
    const beamTop = baseY - SH * K - 30;
    const gr = ctx.createLinearGradient(0, beamTop, 0, baseY - 16 * K);
    gr.addColorStop(0, 'rgba(255, 250, 220, 0)');
    gr.addColorStop(1, 'rgba(255, 240, 170, 0.95)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.moveTo(cx - 52, baseY - 15 * K);
    ctx.lineTo(cx + 52, baseY - 15 * K);
    ctx.lineTo(cx + 26, beamTop);
    ctx.lineTo(cx - 26, beamTop);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // chest sprite
  const bob = ot < 0 ? Math.round(Math.sin(t * 2.2) * 1.5) : 0;
  ctx.save();
  ctx.translate(cx + jx, baseY + bob);
  ctx.rotate(rot);
  ctx.scale(1 / sq, sq);
  ctx.drawImage(frame, (-SW * K) / 2, -SH * K, SW * K, SH * K);
  ctx.restore();
  // lock glint while closed
  if (ot < 0 && Math.sin(t * 2.6) > 0.93) {
    ctx.fillStyle = '#fff';
    const gx = cx + 1 * K;
    const gy = baseY + bob - 14 * K;
    ctx.fillRect(gx - 1, gy - 6, 2, 12);
    ctx.fillRect(gx - 6, gy - 1, 12, 2);
  }
  // sparkles above the gold
  if (isOpen) {
    for (let k = 0; k < 6; k++) {
      const ph = (t * 1.4 + k / 6) % 1;
      const sx = cx - 40 + ((k * 37) % 80);
      const sy = baseY - 15 * K - ph * 50;
      ctx.globalAlpha = 1 - ph;
      ctx.fillStyle = k % 2 ? '#fff7cc' : '#fde047';
      ctx.fillRect(Math.round(sx), Math.round(sy), 3, 3);
    }
    ctx.globalAlpha = 1;
  }
  // flying coins (pixel coins that spin)
  for (const c of coins) {
    const spin = Math.abs(Math.cos(t * 10 + c.s));
    const w = Math.max(2, Math.round(8 * spin));
    ctx.fillStyle = C.O;
    ctx.fillRect(Math.round(c.x - w / 2) - 1, Math.round(c.y) - 1, w + 2, 10);
    ctx.fillStyle = C.G;
    ctx.fillRect(Math.round(c.x - w / 2), Math.round(c.y), w, 8);
    ctx.fillStyle = C.Y;
    ctx.fillRect(Math.round(c.x - w / 2), Math.round(c.y), Math.max(1, Math.round(w / 3)), 3);
  }
}

/** Shows the closed chest gently bobbing while the player decides. */
export function idlePixelChest(cv: HTMLCanvasElement): void {
  const tick = (): void => {
    if (!cv.isConnected || cv.dataset.opening === '1') return;
    render(cv, performance.now() / 1000, null, []);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** Shake → lid pops → beam and a burst of coins. Keeps glowing afterwards. */
export function openPixelChest(cv: HTMLCanvasElement): void {
  cv.dataset.opening = '1';
  const t0 = performance.now();
  const coins: Coin[] = [];
  let spawned = false;
  let last = t0;
  const tick = (now: number): void => {
    if (!cv.isConnected) return;
    const ot = (now - t0) / 1000;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (ot >= 0.84 && !spawned) {
      spawned = true;
      for (let k = 0; k < 16; k++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
        const sp = 160 + Math.random() * 140;
        coins.push({ x: CW / 2 + (Math.random() - 0.5) * 30, y: CH - 8 - 15 * K, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, s: Math.random() * 6 });
      }
    }
    for (let k = coins.length - 1; k >= 0; k--) {
      const c = coins[k];
      c.vy += 520 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      if (c.y > CH + 20) coins.splice(k, 1);
    }
    render(cv, now / 1000, ot, coins);
    if (ot < 12) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
