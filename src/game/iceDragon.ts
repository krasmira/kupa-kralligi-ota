/**
 * Buz Ejderi — hand-drawn (procedural) pixel dragon for the Frozen Cave.
 * Painted each frame on a small low-res canvas and scaled up with smoothing off, so it matches the
 * game's pixel art. Faces left (toward the hero). Poses: asleep → waking → idle (wing beats) → attack (rears up).
 */

const W = 180;
const H = 124;
let cv: HTMLCanvasElement | null = null;
let g: CanvasRenderingContext2D | null = null;
let flashCv: HTMLCanvasElement | null = null;

const INK = '#0b1530';
const C = {
  deep: '#1e3a8a',
  body: '#60a5fa',
  bodyHi: '#bfdbfe',
  belly: '#e0f2fe',
  wing: '#2563eb',
  wingHi: '#93c5fd',
  horn: '#f8fafc',
  hornSh: '#94a3b8',
  crystal: '#a5f3fc',
  eye: '#67e8f9',
};

export interface DragonPose {
  /** 0 = asleep, 1 = fully awake */
  wake: number;
  /** 0..1 attack (rear up + roar) */
  attack: number;
  hitFlash: number;
  time: number;
  dead?: boolean;
}

function ensure(): CanvasRenderingContext2D | null {
  if (g) return g;
  cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  g = cv.getContext('2d');
  if (g) g.imageSmoothingEnabled = false;
  return g;
}

function blob(c: CanvasRenderingContext2D, pts: Array<[number, number]>, fill: string, stroke = INK, lw = 2): void {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (lw > 0) {
    c.lineWidth = lw;
    c.strokeStyle = stroke;
    c.lineJoin = 'round';
    c.stroke();
  }
}

function paint(p: DragonPose): void {
  const c = ensure();
  if (!c || !cv) return;
  c.clearRect(0, 0, W, H);
  const w = Math.max(0, Math.min(1, p.wake));
  const breath = Math.sin(p.time * (w < 1 ? 1.4 : 2.2)) * (w < 1 ? 1.2 : 1);
  const flap = w * (Math.sin(p.time * 3.2) * 0.5 + 0.5); // 0..1 wing beat
  const rear = p.attack;
  const groundY = 116;
  const bx = 100; // body centre x
  const by = groundY - 30 - breath * 0.6 - rear * 6;

  // ── Tail (behind, sweeping to the right with ice spikes) ──
  const tailWave = Math.sin(p.time * 1.6) * 4 * (0.3 + w * 0.7);
  c.lineCap = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 15;
  c.beginPath();
  c.moveTo(bx + 18, by + 8);
  c.quadraticCurveTo(bx + 52, by + 22 + tailWave, bx + 74, by - 6 - tailWave);
  c.stroke();
  c.strokeStyle = C.body;
  c.lineWidth = 11;
  c.stroke();
  c.strokeStyle = C.deep;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(bx + 24, by + 14);
  c.quadraticCurveTo(bx + 52, by + 26 + tailWave, bx + 72, by - 2 - tailWave);
  c.stroke();
  blob(c, [[bx + 70, by - 4 - tailWave], [bx + 80, by - 18 - tailWave], [bx + 78, by - 2 - tailWave], [bx + 86, by - 8 - tailWave], [bx + 76, by + 2 - tailWave]], C.crystal);

  // ── Far wing ──
  const wingLift = (1 - w) * 22 + flap * -10 - rear * 8;
  blob(c, [
    [bx + 6, by - 14],
    [bx + 26, by - 54 + wingLift * 0.9],
    [bx + 56, by - 60 + wingLift],
    [bx + 52, by - 36 + wingLift * 0.6],
    [bx + 40, by - 20],
  ], C.deep);

  // ── Back legs ──
  blob(c, [[bx + 10, by + 10], [bx + 22, by + 8], [bx + 24, groundY], [bx + 8, groundY], [bx + 12, groundY - 10]], C.body);
  blob(c, [[bx + 6, groundY - 3], [bx + 26, groundY - 3], [bx + 27, groundY], [bx + 5, groundY]], C.horn, INK, 1.5);

  // ── Body ──
  c.beginPath();
  c.ellipse(bx, by, 36, 22 + breath * 0.5, -0.08, 0, Math.PI * 2);
  c.fillStyle = C.body;
  c.fill();
  c.lineWidth = 2.5;
  c.strokeStyle = INK;
  c.stroke();
  // belly plates
  c.save();
  c.beginPath();
  c.ellipse(bx - 6, by + 8, 26, 12, -0.1, 0, Math.PI);
  c.fillStyle = C.belly;
  c.fill();
  c.restore();
  c.strokeStyle = '#7dd3fc';
  c.lineWidth = 1.2;
  for (let i = -3; i <= 3; i++) {
    c.beginPath();
    c.moveTo(bx - 6 + i * 7, by + 8);
    c.lineTo(bx - 8 + i * 7, by + 18);
    c.stroke();
  }
  // back highlight
  c.beginPath();
  c.ellipse(bx + 4, by - 12, 22, 6, -0.1, Math.PI, Math.PI * 2);
  c.strokeStyle = C.bodyHi;
  c.lineWidth = 3;
  c.stroke();
  // ice crystal spines along the back
  for (let i = 0; i < 5; i++) {
    const sx = bx - 18 + i * 10;
    const sy = by - 20 + Math.abs(i - 2) * 2;
    const hgt = 9 - Math.abs(i - 2) * 1.5;
    blob(c, [[sx - 4, sy + 2], [sx, sy - hgt], [sx + 4, sy + 2]], C.crystal, INK, 1.5);
  }

  // ── Front legs ──
  const step = rear * -10;
  blob(c, [[bx - 26, by + 6], [bx - 12, by + 10], [bx - 14, groundY + step * 0.2], [bx - 30, groundY + step * 0.2], [bx - 28, groundY - 12]], C.body);
  blob(c, [[bx - 34, groundY - 3 + step * 0.2], [bx - 12, groundY - 3 + step * 0.2], [bx - 11, groundY + step * 0.2], [bx - 35, groundY + step * 0.2]], C.horn, INK, 1.5);
  for (let i = 0; i < 3; i++) blob(c, [[bx - 36 + i * 4, groundY + step * 0.2], [bx - 38 + i * 4, groundY + 3 + step * 0.2], [bx - 34 + i * 4, groundY + step * 0.2]], C.hornSh, INK, 1);

  // ── Neck + head (asleep: head on the ground; awake: raised; attack: reared up) ──
  const headX = bx - 46 - w * 8 + rear * 6;
  const headY = groundY - 14 - w * 46 - rear * 14 + breath * 0.8;
  c.lineCap = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 18;
  c.beginPath();
  c.moveTo(bx - 24, by - 6);
  c.quadraticCurveTo(bx - 40, by - 10 - w * 10, headX + 10, headY + 4);
  c.stroke();
  c.strokeStyle = C.body;
  c.lineWidth = 14;
  c.stroke();
  c.strokeStyle = C.belly;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(bx - 26, by + 2);
  c.quadraticCurveTo(bx - 44, by - 2 - w * 10, headX + 8, headY + 10);
  c.stroke();

  // head: long snout pointing left
  const jaw = rear * 6;
  blob(c, [
    [headX + 14, headY - 8],
    [headX - 4, headY - 9],
    [headX - 22, headY - 4],
    [headX - 26, headY + 1],
    [headX - 18, headY + 4],
    [headX + 12, headY + 6],
  ], C.body);
  // lower jaw (opens when roaring)
  blob(c, [[headX - 20, headY + 3 + jaw * 0.3], [headX + 10, headY + 6], [headX + 8, headY + 11 + jaw * 0.2], [headX - 14, headY + 8 + jaw]], C.bodyHi);
  if (jaw > 1) {
    c.fillStyle = '#e0f2fe';
    for (let i = 0; i < 4; i++) c.fillRect(headX - 18 + i * 5, headY + 4, 2, 3);
  }
  // nostril frost puff (no fire!)
  if (w > 0.5 && Math.sin(p.time * 2) > 0.3) {
    c.fillStyle = 'rgba(224, 242, 254, 0.8)';
    c.fillRect(headX - 30, headY - 3, 3, 3);
    c.fillRect(headX - 34, headY - 6, 2, 2);
  }
  // horns sweeping back
  blob(c, [[headX + 6, headY - 8], [headX + 26, headY - 24 - w * 4], [headX + 12, headY - 6]], C.horn, INK, 1.5);
  blob(c, [[headX + 2, headY - 8], [headX + 16, headY - 28 - w * 4], [headX + 8, headY - 7]], C.hornSh, INK, 1.5);
  // frill
  blob(c, [[headX + 12, headY - 2], [headX + 22, headY - 6], [headX + 20, headY + 2], [headX + 26, headY + 2], [headX + 14, headY + 6]], C.crystal, INK, 1.2);
  // eye: closed line while asleep, glowing when awake
  if (w < 0.35) {
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(headX - 2, headY - 3);
    c.lineTo(headX + 5, headY - 2);
    c.stroke();
  } else {
    const glow = 0.6 + 0.4 * Math.sin(p.time * 5);
    c.fillStyle = `rgba(103, 232, 249, ${0.35 * glow})`;
    c.fillRect(headX - 5, headY - 7, 11, 7);
    c.fillStyle = C.eye;
    c.fillRect(headX - 2, headY - 5, 6, 3);
    c.fillStyle = INK;
    c.fillRect(headX - 1, headY - 5, 2, 3);
  }

  // ── Near wing (in front) ──
  const nwLift = (1 - w) * 26 + flap * -14 - rear * 10;
  blob(c, [
    [bx - 6, by - 12],
    [bx + 8, by - 58 + nwLift * 0.9],
    [bx + 38, by - 72 + nwLift],
    [bx + 64, by - 62 + nwLift],
    [bx + 50, by - 44 + nwLift * 0.7],
    [bx + 40, by - 30 + nwLift * 0.4],
    [bx + 22, by - 16],
  ], C.wing);
  // wing bones + membrane highlight
  c.strokeStyle = C.wingHi;
  c.lineWidth = 2;
  for (const [tx, ty] of [[bx + 8, by - 58], [bx + 38, by - 72], [bx + 64, by - 62]] as Array<[number, number]>) {
    c.beginPath();
    c.moveTo(bx - 2, by - 14);
    c.lineTo(tx, ty + (tx === bx + 8 ? nwLift * 0.9 : tx === bx + 38 ? nwLift : nwLift));
    c.stroke();
  }
  // icicles hanging from the wing edge
  for (let i = 0; i < 3; i++) {
    const ix = bx + 26 + i * 12;
    const iy = by - 40 + nwLift * 0.6 + i * 2;
    blob(c, [[ix - 2, iy], [ix, iy + 6], [ix + 2, iy]], C.crystal, INK, 1);
  }

  // Zzz while asleep
  if (w < 0.2) {
    c.fillStyle = '#e0f2fe';
    c.font = 'bold 9px monospace';
    const z = (p.time * 0.8) % 1;
    c.globalAlpha = 1 - z;
    c.fillText('z', headX - 8, headY - 14 - z * 14);
    c.globalAlpha = 1 - ((z + 0.5) % 1);
    c.fillText('Z', headX - 2, headY - 20 - ((z + 0.5) % 1) * 14);
    c.globalAlpha = 1;
  }
}

/** Draw the dragon with its feet at (x, footY). k = world px per art px. */
export function drawIceDragon(ctx: CanvasRenderingContext2D, x: number, footY: number, k: number, p: DragonPose): void {
  paint(p);
  if (!cv) return;
  const dw = W * k;
  const dh = H * k;
  const dx = x - 100 * k;
  const dy = footY - 116 * k;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  // soft ground shadow
  ctx.fillStyle = 'rgba(6, 16, 40, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, footY, 58 * k, 6 * k, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(cv, Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
  if (p.hitFlash > 0.05) {
    if (!flashCv) {
      flashCv = document.createElement('canvas');
      flashCv.width = W;
      flashCv.height = H;
    }
    const f = flashCv.getContext('2d');
    if (f) {
      f.clearRect(0, 0, W, H);
      f.drawImage(cv, 0, 0);
      f.globalCompositeOperation = 'source-in';
      f.fillStyle = '#ffffff';
      f.fillRect(0, 0, W, H);
      f.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = Math.min(1, p.hitFlash) * 0.8;
      ctx.drawImage(flashCv, Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
    }
  }
  ctx.restore();
}
