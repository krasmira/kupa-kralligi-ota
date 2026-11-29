/**
 * Sezon 8 · Kavurucu Çöl — procedural pixel-art desert (no external images).
 * Each parallax layer is painted once at low resolution into a seamlessly tiling canvas,
 * then drawn scaled up with smoothing off so it matches the rest of the pixel world.
 */

const W = 256; // tile width (low-res px) — every wave period divides this so layers tile seamlessly

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function ridge(x: number, waves: Array<[number, number, number]>): number {
  let y = 0;
  for (const [amp, period, phase] of waves) y += amp * Math.sin(((x / W) * Math.PI * 2 * W) / period + phase);
  return y;
}

interface Layer {
  c: HTMLCanvasElement;
  h: number;
}

const cache = new Map<string, Layer>();

function mk(h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return [c, g];
}

/** Fill a dune band: top edge follows `top(x)`, light rim, body colour, dithered shadow. */
function duneBand(g: CanvasRenderingContext2D, h: number, top: (x: number) => number, rim: string, body: string, shade: string, r: () => number): void {
  for (let x = 0; x < W; x++) {
    const t = Math.round(top(x));
    const slope = top((x + 1) % W) - top(x);
    g.fillStyle = body;
    g.fillRect(x, t, 1, h - t);
    g.fillStyle = rim;
    g.fillRect(x, t, 1, 2);
    // Lee side (descending to the right) gets a shade wedge
    if (slope > 0.12) {
      g.fillStyle = shade;
      g.fillRect(x, t + 2, 1, Math.min(h - t - 2, 10 + Math.round(slope * 14)));
    }
    // sparse dither grains
    for (let y = t + 4; y < h; y += 5) if (r() < 0.07) {
      g.fillStyle = shade;
      g.fillRect(x, y, 1, 1);
    }
  }
}

function pyramid(g: CanvasRenderingContext2D, cx: number, base: number, size: number, lit: string, dark: string): void {
  for (let i = 0; i < size; i++) {
    const y = base - size + i;
    g.fillStyle = lit;
    g.fillRect(cx - i, y, i, 1);
    g.fillStyle = dark;
    g.fillRect(cx, y, i, 1);
  }
  // stone courses
  g.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = base - size + 4; y < base; y += 4) {
    const half = y - (base - size);
    g.fillRect(cx - half, y, half * 2, 1);
  }
}

function column(g: CanvasRenderingContext2D, x: number, base: number, hgt: number, broken: boolean, c1: string, c2: string): void {
  g.fillStyle = c1;
  g.fillRect(x - 3, base - 3, 9, 3);
  g.fillRect(x - 2, base - hgt, 7, hgt - 3);
  g.fillStyle = c2;
  g.fillRect(x + 3, base - hgt, 2, hgt - 3);
  g.fillRect(x, base - hgt + 2, 1, hgt - 6);
  if (!broken) {
    g.fillStyle = c1;
    g.fillRect(x - 3, base - hgt - 3, 9, 3);
  } else {
    g.fillStyle = c1;
    g.fillRect(x - 2, base - hgt - 2, 3, 2);
  }
}

function cactus(g: CanvasRenderingContext2D, x: number, base: number, hgt: number): void {
  const dk = '#2f6b2f', md = '#4c9a3c', hi = '#7cc35a';
  g.fillStyle = dk;
  g.fillRect(x - 1, base - hgt, 5, hgt);
  g.fillStyle = md;
  g.fillRect(x, base - hgt, 3, hgt);
  g.fillStyle = hi;
  g.fillRect(x, base - hgt + 1, 1, hgt - 2);
  // arms
  const a = Math.round(hgt * 0.45);
  g.fillStyle = dk;
  g.fillRect(x - 5, base - a - 1, 5, 4);
  g.fillRect(x - 5, base - a - 8, 4, 8);
  g.fillRect(x + 3, base - a - 5, 5, 4);
  g.fillRect(x + 5, base - a - 11, 4, 8);
  g.fillStyle = md;
  g.fillRect(x - 4, base - a - 7, 2, 8);
  g.fillRect(x + 6, base - a - 10, 2, 7);
  // flower
  g.fillStyle = '#f472b6';
  g.fillRect(x + 1, base - hgt - 1, 2, 1);
}

function skull(g: CanvasRenderingContext2D, x: number, base: number): void {
  g.fillStyle = '#f5f0e1';
  g.fillRect(x, base - 4, 6, 4);
  g.fillRect(x + 1, base - 5, 4, 1);
  g.fillStyle = '#3b2a1c';
  g.fillRect(x + 1, base - 3, 1, 1);
  g.fillRect(x + 4, base - 3, 1, 1);
  // horns
  g.fillStyle = '#d6c9a8';
  g.fillRect(x - 2, base - 5, 2, 1);
  g.fillRect(x + 6, base - 5, 2, 1);
}

function getLayer(id: 'far' | 'mid' | 'near'): Layer {
  const hit = cache.get(id);
  if (hit) return hit;
  let out: Layer;
  if (id === 'far') {
    const h = 90;
    const [c, g] = mk(h);
    const r = rng(811);
    // Far pyramids sit behind the far dunes
    pyramid(g, 60, 70, 34, '#f3c98b', '#d39a5c');
    pyramid(g, 92, 72, 22, '#f3c98b', '#d39a5c');
    pyramid(g, 186, 72, 40, '#f3c98b', '#d39a5c');
    duneBand(g, h, (x) => 66 + ridge(x, [[5, 128, 0.4], [3, 64, 1.3], [1.5, 32, 2.1]]), '#ffe2ae', '#f0bd7f', '#dba468', r);
    out = { c, h };
  } else if (id === 'mid') {
    const h = 100;
    const [c, g] = mk(h);
    const r = rng(377);
    const top = (x: number): number => 58 + ridge(x, [[9, 256, 0.9], [5, 128, 2.6], [2, 64, 0.2]]);
    duneBand(g, h, top, '#ffd08a', '#e9a35c', '#c9823f', r);
    // ruined temple columns standing on the dune crest
    for (const [x, hh, b] of [[40, 30, false], [52, 24, true], [64, 30, false], [150, 20, true], [214, 26, false]] as Array<[number, number, boolean]>) {
      column(g, x, Math.round(top(x)) + 4, hh, b, '#e8c48e', '#b98a55');
    }
    // lintel across the first trio
    g.fillStyle = '#e8c48e';
    g.fillRect(36, Math.round(top(52)) + 4 - 33, 36, 3);
    out = { c, h };
  } else {
    const h = 90;
    const [c, g] = mk(h);
    const r = rng(1931);
    const top = (x: number): number => 54 + ridge(x, [[11, 256, 2.2], [6, 128, 0.7], [2.5, 64, 1.9]]);
    duneBand(g, h, top, '#f7b46a', '#d2853f', '#a9622a', r);
    cactus(g, 30, Math.round(top(30)) + 3, 26);
    cactus(g, 172, Math.round(top(172)) + 3, 20);
    skull(g, 110, Math.round(top(110)) + 3);
    skull(g, 230, Math.round(top(230)) + 3);
    out = { c, h };
  }
  cache.set(id, out);
  return out;
}

function tile(ctx: CanvasRenderingContext2D, L: Layer, stageW: number, bottomY: number, k: number, scrollX: number, par: number): void {
  const tw = W * k;
  const th = L.h * k;
  const off = ((scrollX * par) % tw + tw) % tw;
  for (let x = -off; x < stageW + tw; x += tw) ctx.drawImage(L.c, Math.floor(x), Math.round(bottomY - th), Math.ceil(tw) + 1, Math.ceil(th));
}

/** Full desert backdrop from sky down to the sand road. */
export function drawDesertBiome(
  ctx: CanvasRenderingContext2D,
  stageW: number,
  topY: number,
  groundY: number,
  totalH: number,
  scrollX: number,
  time: number,
  cliffY: number,
): void {
  // Sky: deep apricot to pale haze
  const sky = ctx.createLinearGradient(0, topY, 0, groundY);
  sky.addColorStop(0, '#3a6fb0');
  sky.addColorStop(0.35, '#7fb4d9');
  sky.addColorStop(0.7, '#f7d79a');
  sky.addColorStop(1, '#f2b27a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, topY, stageW, groundY - topY + 20);

  // Pixel sun with stepped halo
  const sx = stageW * 0.76;
  const sy = topY + (groundY - topY) * 0.3;
  const px = 3;
  for (const [rad, col] of [[44, 'rgba(255,236,170,0.18)'], [32, 'rgba(255,236,170,0.3)'], [22, '#ffe9a8'], [17, '#fff6d6']] as Array<[number, string]>) {
    ctx.fillStyle = col;
    for (let y = -rad; y <= rad; y += px) {
      const hw = Math.floor(Math.sqrt(Math.max(0, rad * rad - y * y)) / px) * px;
      ctx.fillRect(Math.round(sx - hw), Math.round(sy + y), hw * 2, px);
    }
  }

  // Drifting pixel clouds
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 3; i++) {
    const span = stageW + 160;
    const cx = (((i * 170 + time * 4 - scrollX * 0.03) % span) + span) % span - 80;
    const cy = topY + (groundY - topY) * (0.12 + i * 0.09);
    ctx.fillRect(Math.round(cx), Math.round(cy), 54, 6);
    ctx.fillRect(Math.round(cx + 9), Math.round(cy - 6), 30, 6);
    ctx.fillRect(Math.round(cx + 15), Math.round(cy - 9), 15, 3);
  }

  const k = Math.max(2, Math.min(4, Math.round((groundY - Math.max(0, topY)) / 150)));
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  tile(ctx, getLayer('far'), stageW, groundY - 30 * k * 0.5, k * 0.9, scrollX, 0.12);
  tile(ctx, getLayer('mid'), stageW, groundY - 8 * k * 0.5, k, scrollX, 0.3);
  tile(ctx, getLayer('near'), stageW, groundY + 6, k, scrollX, 0.55);
  ctx.restore();

  // Heat shimmer band just above the road
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = '#fff3d0';
  for (let i = 0; i < 6; i++) {
    const y = groundY - 18 + i * 3 + Math.sin(time * 3 + i) * 1.5;
    ctx.fillRect(0, Math.round(y), stageW, 1);
  }
  ctx.restore();

  // Sand road
  ctx.fillStyle = '#ffe2a8';
  ctx.fillRect(0, groundY - 5, stageW, 4);
  const road = ctx.createLinearGradient(0, groundY, 0, cliffY + 10);
  road.addColorStop(0, '#e8b46e');
  road.addColorStop(0.55, '#c98b48');
  road.addColorStop(1, '#8a5a2b');
  ctx.fillStyle = road;
  ctx.fillRect(0, groundY - 1, stageW, Math.max(24, cliffY - groundY + 10));
  // wind ripples
  const span = 70;
  const off = ((scrollX * 0.96) % span + span) % span;
  for (let x = -off - span; x < stageW + span; x += span) {
    ctx.fillStyle = 'rgba(138, 74, 26, 0.28)';
    ctx.fillRect(Math.round(x + 6), groundY + 10, 18, 2);
    ctx.fillRect(Math.round(x + 34), groundY + 22, 24, 2);
    ctx.fillStyle = 'rgba(255, 230, 170, 0.35)';
    ctx.fillRect(Math.round(x + 8), groundY + 8, 14, 1);
    ctx.fillRect(Math.round(x + 36), groundY + 20, 20, 1);
  }
  ctx.fillStyle = '#5b3a1c';
  ctx.fillRect(0, cliffY + 8, stageW, Math.max(0, totalH - cliffY));
}
