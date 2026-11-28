/**
 * Pour (ball-drop) minigame art — "Kupa Krallığı" treasure-vault look.
 * Everything expensive (backdrop, ball shading) is pre-rendered once into
 * offscreen canvases so the per-frame cost stays low on phones.
 */
import { STAGE_H, STAGE_W, type MultiplierGate } from './types';

const FONT = '"Titan One", "Baloo 2", system-ui, sans-serif';
const INK = '#0F1618';
const BAKE = 2; // bake resolution multiplier (crisp on DPR 1.5–2 screens)

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

// ───────────────────────── Backdrop ─────────────────────────
let backdrop: HTMLCanvasElement | null = null;

function bakeBackdrop(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = STAGE_W * BAKE;
  c.height = STAGE_H * BAKE;
  const g = c.getContext('2d')!;
  g.scale(BAKE, BAKE);

  // Deep royal-vault gradient
  const bg = g.createLinearGradient(0, 0, 0, STAGE_H);
  bg.addColorStop(0, '#1b1636');
  bg.addColorStop(0.45, '#151a33');
  bg.addColorStop(1, '#0b0f1f');
  g.fillStyle = bg;
  g.fillRect(0, 0, STAGE_W, STAGE_H);

  // Bevelled stone blocks with lit top edges
  const rowH = 40;
  const colW = 78;
  for (let r = 0; r * rowH < STAGE_H + rowH; r++) {
    const y = r * rowH;
    const off = (r % 2) * (colW / 2);
    for (let cI = -1; cI * colW < STAGE_W + colW; cI++) {
      const x = cI * colW - off;
      const seed = (r * 31 + cI * 17) % 7;
      g.fillStyle = seed === 0 ? 'rgba(255,255,255,0.045)' : seed === 3 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.018)';
      g.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      g.fillStyle = 'rgba(190, 200, 255, 0.07)';
      g.fillRect(x + 3, y + 2, colW - 6, 2);
      g.fillStyle = 'rgba(0, 0, 0, 0.28)';
      g.fillRect(x + 3, y + rowH - 4, colW - 6, 2);
    }
  }

  // Twin light shafts from the portal
  for (const [cx, w, a] of [
    [STAGE_W * 0.5, 210, 0.11],
    [STAGE_W * 0.5, 110, 0.1],
  ] as const) {
    const shaft = g.createLinearGradient(0, 80, 0, STAGE_H * 0.92);
    shaft.addColorStop(0, `rgba(165, 180, 252, ${a})`);
    shaft.addColorStop(1, 'rgba(165, 180, 252, 0)');
    g.fillStyle = shaft;
    g.beginPath();
    g.moveTo(cx - 30, 90);
    g.lineTo(cx + 30, 90);
    g.lineTo(cx + w, STAGE_H * 0.92);
    g.lineTo(cx - w, STAGE_H * 0.92);
    g.closePath();
    g.fill();
  }

  // Warm treasure glow rising from the floor
  const floor = g.createRadialGradient(STAGE_W / 2, STAGE_H - 40, 10, STAGE_W / 2, STAGE_H - 40, STAGE_W * 0.75);
  floor.addColorStop(0, 'rgba(250, 204, 21, 0.2)');
  floor.addColorStop(0.5, 'rgba(245, 158, 11, 0.06)');
  floor.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = floor;
  g.fillRect(0, STAGE_H * 0.45, STAGE_W, STAGE_H * 0.55);

  // Vignette
  const vig = g.createRadialGradient(STAGE_W / 2, STAGE_H * 0.48, STAGE_H * 0.25, STAGE_W / 2, STAGE_H * 0.48, STAGE_H * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(3, 4, 12, 0.62)');
  g.fillStyle = vig;
  g.fillRect(0, 0, STAGE_W, STAGE_H);
  return c;
}

export function drawPourBackdrop(ctx: CanvasRenderingContext2D, time: number): void {
  if (!backdrop) backdrop = bakeBackdrop();
  ctx.drawImage(backdrop, 0, 0, STAGE_W, STAGE_H);

  // Drifting golden dust motes (cheap rects)
  for (let i = 0; i < 18; i++) {
    const speed = 9 + (i % 5) * 4;
    const y = STAGE_H - (((time * speed + i * 97) % (STAGE_H + 40)) - 20);
    const x = ((i * 73 + 29) % (STAGE_W - 40)) + 20 + Math.sin(time * 0.8 + i) * 9;
    const a = 0.18 + 0.22 * (0.5 + 0.5 * Math.sin(time * 2 + i * 1.7));
    ctx.fillStyle = i % 3 === 0 ? `rgba(196, 181, 253, ${a.toFixed(2)})` : `rgba(253, 224, 71, ${a.toFixed(2)})`;
    const s = i % 4 === 0 ? 3 : 2;
    ctx.fillRect(x, y, s, s);
  }
}

// ───────────────────────── Balls ─────────────────────────
const ballCache = new Map<string, HTMLCanvasElement>();
const BALL_PAL = {
  white: ['#ffffff', '#e2e8f0', '#94a3b8'],
  gold: ['#fffbeb', '#facc15', '#b45309'],
  gem: ['#f5e1ff', '#c084fc', '#6b21a8'],
} as const;

function ballSprite(type: 'white' | 'gold' | 'gem', r: number): HTMLCanvasElement {
  const rq = Math.round(r * 2) / 2;
  const key = `${type}|${rq}`;
  const hit = ballCache.get(key);
  if (hit) return hit;
  const pad = 3;
  const size = Math.ceil((rq + pad) * 2 * BAKE);
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  g.scale(BAKE, BAKE);
  const cx = rq + pad;
  const [hi, mid, lo] = BALL_PAL[type];
  const grad = g.createRadialGradient(cx - rq * 0.35, cx - rq * 0.4, rq * 0.1, cx, cx, rq);
  grad.addColorStop(0, hi);
  grad.addColorStop(0.55, mid);
  grad.addColorStop(1, lo);
  g.fillStyle = grad;
  g.beginPath();
  g.arc(cx, cx, rq, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 1.6;
  g.strokeStyle = INK;
  g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.95)';
  g.beginPath();
  g.ellipse(cx - rq * 0.32, cx - rq * 0.38, rq * 0.3, rq * 0.2, -0.6, 0, Math.PI * 2);
  g.fill();
  if (type === 'gem') {
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(cx - rq * 0.55, cx);
    g.lineTo(cx, cx - rq * 0.55);
    g.lineTo(cx + rq * 0.55, cx);
    g.stroke();
  }
  ballCache.set(key, c);
  return c;
}

export function drawPourBall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  type: 'white' | 'gold' | 'gem',
  vx: number,
  vy: number,
  time: number,
): void {
  // Motion trail
  if (Math.abs(vy) > 60 || Math.abs(vx) > 60) {
    ctx.strokeStyle =
      type === 'gold' ? 'rgba(250, 204, 21, 0.38)' : type === 'gem' ? 'rgba(192, 132, 252, 0.42)' : 'rgba(199, 210, 254, 0.3)';
    ctx.lineWidth = r * 1.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - vx * 0.05, y - vy * 0.05);
    ctx.stroke();
  }
  const spr = ballSprite(type, r);
  const s = spr.width / BAKE;
  ctx.drawImage(spr, x - s / 2, y - s / 2, s, s);
  // Gold/gem twinkle
  if (type !== 'white' && Math.sin(time * 9 + x * 0.3) > 0.82) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + r * 0.2, y - r - 3, 2, 6);
    ctx.fillRect(x + r * 0.2 - 2, y - r - 1, 6, 2);
  }
}

// ───────────────────────── Gates ─────────────────────────
function gatePalette(gate: MultiplierGate): [string, string, string] {
  if (gate.isMystery && !gate.revealed) return ['#f0abfc', '#a855f7', '#581c87'];
  if (gate.op === 'add') return ['#99f6e4', '#14b8a6', '#115e59'];
  if (gate.value >= 4) return ['#fde68a', '#f59e0b', '#92400e'];
  if (gate.value >= 3) return ['#c4b5fd', '#7c3aed', '#3b0764'];
  return ['#bbf7d0', '#22c55e', '#14532d'];
}

export function drawPourGate(ctx: CanvasRenderingContext2D, gate: MultiplierGate, time: number): void {
  const [hi, mid, lo] = gatePalette(gate);
  const w = gate.width;
  const h = gate.height;
  const pop = 1 + gate.flash * 0.14;
  ctx.save();
  ctx.translate(gate.x, gate.y);
  ctx.scale(pop, pop);
  const x = -w / 2;
  const y = -h / 2;

  // Soft colour halo (no shadowBlur)
  ctx.globalAlpha = 0.22 + gate.flash * 0.4 + 0.06 * Math.sin(time * 4 + gate.id);
  ctx.fillStyle = mid;
  rr(ctx, x - 7, y - 7, w + 14, h + 14, 14);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Dark iron frame
  ctx.fillStyle = '#111827';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 10);
  ctx.fill();

  // Glassy energy body
  const body = ctx.createLinearGradient(0, y, 0, y + h);
  body.addColorStop(0, hi);
  body.addColorStop(0.45, mid);
  body.addColorStop(1, lo);
  ctx.fillStyle = gate.flash > 0.35 ? '#ffffff' : body;
  rr(ctx, x, y, w, h, 8);
  ctx.fill();

  // Moving diagonal energy stripes, clipped to the body
  ctx.save();
  rr(ctx, x, y, w, h, 8);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  const shift = (time * 38) % 24;
  for (let sx = x - h - 24 + shift; sx < x + w + 24; sx += 24) {
    ctx.beginPath();
    ctx.moveTo(sx, y + h);
    ctx.lineTo(sx + 10, y + h);
    ctx.lineTo(sx + 10 + h, y);
    ctx.lineTo(sx + h, y);
    ctx.closePath();
    ctx.fill();
  }
  // Glossy top highlight
  ctx.fillStyle = 'rgba(255,255,255,0.42)';
  rr(ctx, x + 4, y + 2, w - 8, Math.max(3, h * 0.22), 3);
  ctx.fill();
  ctx.restore();

  // Gold end caps
  for (const capX of [x - 5, x + w - 5]) {
    const cap = ctx.createLinearGradient(capX, 0, capX + 10, 0);
    cap.addColorStop(0, '#a16207');
    cap.addColorStop(0.5, '#fde047');
    cap.addColorStop(1, '#a16207');
    ctx.fillStyle = cap;
    rr(ctx, capX, y - 4, 10, h + 8, 4);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Label
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  if (gate.isMystery && !gate.revealed) {
    ctx.font = `900 17px ${FONT}`;
    const n = Math.max(3, Math.floor(w / 30));
    for (let q = 0; q < n; q++) {
      const qx = x + (w / n) * (q + 0.5);
      const qy = Math.sin(time * 6 + q * 1.3) * 2.5;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = lo;
      ctx.strokeText('?', qx, qy + 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillText('?', qx, qy + 1);
    }
  } else {
    const label = gate.op === 'mul' ? `×${gate.value}` : `+${gate.value}`;
    const big = gate.op === 'mul' && gate.value >= 3;
    ctx.font = `900 ${big ? 22 : 19}px ${FONT}`;
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = lo;
    ctx.strokeText(label, 0, 1.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, 0, 1.5);
  }

  // Hit ring
  if (gate.flash > 0.05) {
    ctx.strokeStyle = `rgba(255,255,255,${(gate.flash * 0.8).toFixed(2)})`;
    ctx.lineWidth = 3;
    const grow = (1 - gate.flash) * 16;
    rr(ctx, x - 6 - grow, y - 6 - grow, w + 12 + grow * 2, h + 12 + grow * 2, 12 + grow);
    ctx.stroke();
  }
  ctx.restore();
}

// ───────────────────────── Ball hopper (dropper) ─────────────────────────
export function drawPourPortal(ctx: CanvasRenderingContext2D, x: number, y: number, remaining: number, time: number): void {
  ctx.save();
  ctx.translate(x, y - 14);

  // Soft glow behind
  const glow = ctx.createRadialGradient(0, 4, 6, 0, 4, 58);
  glow.addColorStop(0, 'rgba(253, 224, 71, 0.32)');
  glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 4, 58, 0, Math.PI * 2);
  ctx.fill();

  // Hopper body: wide top, narrowing into a nozzle
  const body = new Path2D();
  body.moveTo(-36, -22);
  body.lineTo(36, -22);
  body.lineTo(30, 6);
  body.lineTo(11, 20);
  body.lineTo(11, 30);
  body.lineTo(-11, 30);
  body.lineTo(-11, 20);
  body.lineTo(-30, 6);
  body.closePath();
  const gold = ctx.createLinearGradient(-36, 0, 36, 0);
  gold.addColorStop(0, '#92400e');
  gold.addColorStop(0.3, '#fde047');
  gold.addColorStop(0.55, '#facc15');
  gold.addColorStop(1, '#a16207');
  ctx.fillStyle = gold;
  ctx.fill(body);
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.stroke(body);

  // Glass window with the remaining balls stacked inside
  ctx.save();
  const win = new Path2D();
  win.moveTo(-28, -16);
  win.lineTo(28, -16);
  win.lineTo(23, 3);
  win.lineTo(-23, 3);
  win.closePath();
  ctx.fillStyle = '#1e1b4b';
  ctx.fill(win);
  ctx.clip(win);
  const shown = Math.min(remaining, 14);
  for (let i = 0; i < shown; i++) {
    const row = Math.floor(i / 7);
    const col = i % 7;
    const bx = -21 + col * 7 + (row % 2) * 3.5;
    const by = -1 - row * 6.5 + Math.sin(time * 6 + i) * 0.4;
    ctx.fillStyle = i % 5 === 2 ? '#facc15' : '#f8fafc';
    ctx.beginPath();
    ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(-26, -15, 10, 17);
  ctx.restore();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke(win);

  // Rim band + rivets
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect?.(-40, -28, 80, 9, 4);
  if (!ctx.roundRect) ctx.rect(-40, -28, 80, 9);
  ctx.fill();
  ctx.stroke();
  for (const rx of [-30, -10, 10, 30]) {
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(rx, -23.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nozzle shine + ready blink
  ctx.fillStyle = remaining > 0 && Math.sin(time * 6) > 0 ? '#fde047' : '#78350f';
  ctx.fillRect(-7, 27, 14, 3);

  // Count badge on the side
  const label = `×${remaining}`;
  ctx.font = `900 17px ${FONT}`;
  const tw = ctx.measureText(label).width;
  const bw = Math.max(40, tw + 26);
  const bx0 = x > STAGE_W - 120 ? -42 - bw : 42;
  ctx.fillStyle = '#1f2937';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(bx0, -18, bw, 26, 13);
  else ctx.rect(bx0, -18, bw, 26);
  ctx.fill();
  ctx.stroke();
  // ball icon
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(bx0 + 12, -5, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(bx0 + 10, -7, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = INK;
  ctx.strokeText(label, bx0 + 21, -4);
  ctx.fillStyle = '#fde047';
  ctx.fillText(label, bx0 + 21, -4);
  ctx.restore();
}

// ───────────────────────── Royal Cup (collector) ─────────────────────────
export function drawPourCup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  collected: number,
  pulse: number,
  ready: boolean,
  time: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1 + pulse * 0.14, 1 - pulse * 0.09);

  if (ready) {
    const rg = ctx.createRadialGradient(0, -10, 12, 0, -10, 62);
    rg.addColorStop(0, 'rgba(250, 204, 21, 0.4)');
    rg.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, -10, 62, 0, Math.PI * 2);
    ctx.fill();
  }

  // Handles
  ctx.lineWidth = 7;
  ctx.strokeStyle = INK;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * 46, -6, 13, s > 0 ? -1.3 : 1.84, s > 0 ? 1.3 : 4.44);
    ctx.stroke();
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#eab308';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * 46, -6, 13, s > 0 ? -1.3 : 1.84, s > 0 ? 1.3 : 4.44);
    ctx.stroke();
  }

  // Body
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, '#92400e');
  body.addColorStop(0.25, '#fde047');
  body.addColorStop(0.5, '#facc15');
  body.addColorStop(0.8, '#d97706');
  body.addColorStop(1, '#78350f');
  ctx.fillStyle = body;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-46, -24);
  ctx.lineTo(46, -24);
  ctx.lineTo(34, 22);
  ctx.quadraticCurveTo(0, 32, -34, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Moving shine sweep
  ctx.save();
  ctx.clip();
  const sx = ((time * 50) % 180) - 90;
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  ctx.beginPath();
  ctx.moveTo(sx - 8, -26);
  ctx.lineTo(sx + 6, -26);
  ctx.lineTo(sx - 10, 32);
  ctx.lineTo(sx - 24, 32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Gem studs
  for (const [gx, col] of [
    [-24, '#ef4444'],
    [24, '#3b82f6'],
  ] as const) {
    ctx.fillStyle = col;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gx, 2);
    ctx.lineTo(gx + 5, 8);
    ctx.lineTo(gx, 14);
    ctx.lineTo(gx - 5, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Rim
  ctx.fillStyle = '#fef08a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(0, -24, 48, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1e1b4b';
  ctx.beginPath();
  ctx.ellipse(0, -24, 40, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Balls peeking out of the cup when it has some
  if (collected > 0) {
    const n = Math.min(7, 1 + Math.floor(Math.log2(collected + 1)));
    for (let i = 0; i < n; i++) {
      const bx = (i - (n - 1) / 2) * 10;
      ctx.fillStyle = i % 3 === 1 ? '#facc15' : '#f8fafc';
      ctx.beginPath();
      ctx.arc(bx, -26 - (i % 2) * 2, 4.5, Math.PI, 0);
      ctx.fill();
    }
  }

  // Count
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const txt = String(collected);
  ctx.font = `900 ${txt.length > 3 ? 21 : 25}px ${FONT}`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.strokeText(txt, 0, 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(txt, 0, 2);
  ctx.restore();
}
