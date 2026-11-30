import { filtered } from './filterCache';
import { legacyAssets } from './legacyAssets';

/**
 * Biome ground ("the floor the characters walk on") — one consistent pixel-art system
 * for every map: a material lip on top (grass / snow / ash / flagstone / gold / moss / sand)
 * and a rocky body below, tiled seamlessly and scrolled with the world.
 */

const U = 3; // world pixels per art pixel
const TW = 40; // tile width in art pixels (seamless)
const TH = 28; // tile height in art pixels

interface GroundPal {
  lip: string[]; // top material: light → dark
  body: string; // body base
  bodyDark: string;
  rock: string;
  rockHi: string;
  rockLo: string;
  accent?: string; // sparkles: lava veins, coins, shells…
  accentHi?: string;
  tuft: 'grass' | 'snow' | 'ash' | 'stone' | 'gold' | 'moss' | 'sand';
}

const PALS: Record<number, GroundPal> = {
  1: { lip: ['#a6d94e', '#7fb534', '#5b8f24', '#3f6a1a'], body: '#3b2a1c', bodyDark: '#24180f', rock: '#5c4330', rockHi: '#7a5a40', rockLo: '#2e2016', accent: '#8c6a48', tuft: 'grass' },
  2: { lip: ['#ffffff', '#e4f3ff', '#b9dcf7', '#86b8e0'], body: '#2d5175', bodyDark: '#1b3450', rock: '#4675a3', rockHi: '#7fb0de', rockLo: '#22405f', accent: '#c8ecff', accentHi: '#ffffff', tuft: 'snow' },
  3: { lip: ['#6b3a2e', '#4a241c', '#341712', '#220d0a'], body: '#231010', bodyDark: '#150808', rock: '#3d1b17', rockHi: '#5a2a22', rockLo: '#1a0a09', accent: '#f97316', accentHi: '#fde047', tuft: 'ash' },
  4: { lip: ['#9a98c4', '#7473a3', '#555483', '#3a3962'], body: '#2a2745', bodyDark: '#1a1830', rock: '#423e66', rockHi: '#5d5888', rockLo: '#211e38', accent: '#a78bfa', tuft: 'stone' },
  5: { lip: ['#fff2a8', '#fcd34d', '#f59e0b', '#b45309'], body: '#4a2316', bodyDark: '#2c140c', rock: '#6b3522', rockHi: '#8f4a30', rockLo: '#331a10', accent: '#fbbf24', accentHi: '#fff7c2', tuft: 'gold' },
  6: { lip: ['#9cc46a', '#719c45', '#4f7633', '#355424'], body: '#2a3230', bodyDark: '#1a201f', rock: '#3f4b47', rockHi: '#5a6862', rockLo: '#222a28', accent: '#7fa38e', tuft: 'moss' },
  8: { lip: ['#ffe2a8', '#f0c27f', '#d99c55', '#b0743a'], body: '#9a6532', bodyDark: '#6b431f', rock: '#c98b48', rockHi: '#e8b46e', rockLo: '#7a4c22', accent: '#7cc35a', accentHi: '#fff3d0', tuft: 'sand' },
  7: { lip: ['#f7e3b0', '#e8cb8b', '#cfab66', '#a8834a'], body: '#7a5c38', bodyDark: '#54402a', rock: '#9a7a52', rockHi: '#c2a172', rockLo: '#5e472d', accent: '#f9a8d4', accentHi: '#ffffff', tuft: 'sand' },
};

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const cache = new Map<number, HTMLCanvasElement>();

function buildTile(season: number): HTMLCanvasElement {
  const pal = PALS[season] ?? PALS[1];
  const c = document.createElement('canvas');
  c.width = TW;
  c.height = TH;
  const g = c.getContext('2d')!;
  const r = rng(season * 7919 + 13);
  const px = (x: number, y: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(((x % TW) + TW) % TW, y, 1, 1);
  };

  // Body
  g.fillStyle = pal.body;
  g.fillRect(0, 0, TW, TH);
  g.fillStyle = pal.bodyDark;
  g.fillRect(0, TH - 8, TW, 8);
  for (let x = 0; x < TW; x++) if (r() < 0.5) px(x, TH - 9, pal.bodyDark);

  // Rocks / bricks
  if (pal.tuft === 'stone') {
    // Dungeon: staggered brick courses
    for (let row = 0; row < 4; row++) {
      const y0 = 6 + row * 5;
      const off = row % 2 === 0 ? 0 : 5;
      for (let bx = -10; bx < TW; bx += 10) {
        const x0 = bx + off;
        for (let x = 1; x < 10; x++) {
          for (let y = 0; y < 4; y++) {
            const col = y === 0 ? pal.rockHi : y === 3 ? pal.rockLo : pal.rock;
            px(x0 + x, y0 + y, row >= 3 ? pal.rockLo : col);
          }
        }
      }
    }
  } else {
    const stones = 9;
    for (let i = 0; i < stones; i++) {
      const cx = Math.floor((i / stones) * TW + r() * 3);
      const cy = 8 + Math.floor(r() * (TH - 16));
      const w = 3 + Math.floor(r() * 3);
      const h = 2 + Math.floor(r() * 2);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const corner = (x === 0 || x === w - 1) && (y === 0 || y === h - 1);
          if (corner) continue;
          px(cx + x, cy + y, y === 0 ? pal.rockHi : y === h - 1 ? pal.rockLo : pal.rock);
        }
      }
      px(cx + w - 1, cy + h, pal.rockLo);
    }
    // Specks
    for (let i = 0; i < 26; i++) px(Math.floor(r() * TW), 6 + Math.floor(r() * (TH - 10)), r() < 0.5 ? pal.rockLo : pal.rock);
  }

  // Accents (lava veins, gold nuggets, shells, frost glints…)
  if (pal.accent) {
    if (pal.tuft === 'ash') {
      // Glowing lava cracks
      let x = 2;
      let y = 9;
      for (let i = 0; i < 30; i++) {
        px(x, y, i % 4 === 0 ? pal.accentHi! : pal.accent);
        x += 1;
        if (r() < 0.4) y = Math.max(7, Math.min(TH - 6, y + (r() < 0.5 ? -1 : 1)));
      }
    } else {
      const n = pal.tuft === 'gold' ? 9 : pal.tuft === 'sand' ? 4 : 5;
      for (let i = 0; i < n; i++) {
        const x = Math.floor(r() * TW);
        const y = 8 + Math.floor(r() * (TH - 14));
        px(x, y, pal.accent);
        if (pal.accentHi) px(x, y - 1, pal.accentHi);
        if (pal.tuft === 'gold' || pal.tuft === 'sand') px(x + 1, y, pal.accent);
      }
    }
  }

  // Top lip (material layer) — rows 0..5
  const [l0, l1, l2, l3] = pal.lip;
  for (let x = 0; x < TW; x++) {
    const depth = 4 + (r() < 0.35 ? 1 : 0) + (r() < 0.15 ? 1 : 0);
    for (let y = 0; y < depth; y++) {
      const col = y === 0 ? l0 : y === 1 ? l1 : y < depth - 1 ? l2 : l3;
      px(x, y + 1, col);
    }
    // Drips / overhang under the lip
    if (r() < 0.18) px(x, depth + 1, l3);
  }
  // Tufts poking above the lip
  for (let x = 0; x < TW; x++) {
    const t = r();
    if (pal.tuft === 'grass' || pal.tuft === 'moss') {
      if (t < 0.45) px(x, 0, t < 0.2 ? l0 : l1);
    } else if (pal.tuft === 'snow') {
      if (t < 0.6) px(x, 0, l0);
    } else if (pal.tuft === 'gold') {
      if (t < 0.3) {
        px(x, 0, l1);
        px(x + 1, 0, l0);
      }
    } else if (pal.tuft === 'sand') {
      if (t < 0.12) px(x, 0, l1);
    } else if (pal.tuft === 'ash') {
      if (t < 0.1) px(x, 0, pal.accent!);
    }
  }
  // Highlight line for stone & ice
  if (pal.tuft === 'stone') {
    for (let x = 0; x < TW; x += 10) {
      px(x, 1, l3);
      px(x, 2, l3);
      px(x, 3, l3);
    }
  }
  return c;
}

function getTile(season: number): HTMLCanvasElement {
  let t = cache.get(season);
  if (!t) {
    t = buildTile(season);
    cache.set(season, t);
  }
  return t;
}

const ENV = './assets/Legacy Collection/Legacy Collection/Assets/Gothicvania/Environments';

interface ArtGround {
  src: string;
  /** Top tile: source rect */
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  /** Row (inside the top tile) where feet should rest */
  feet: number;
  /** Repeating body rect drawn below the top tile */
  by: number;
  bh: number;
  /** World px per source px */
  k: number;
  filter?: string;
  snowCap?: boolean;
  deep: string;
}

// Real hand-drawn platform tiles from each biome's own Gothicvania pack
const ART_GROUND: Record<number, ArtGround> = {
  1: { src: `${ENV}/country-platform-files/layers/country-platform-tileset.png`, sx: 48, sy: 104, sw: 48, sh: 56, feet: 19, by: 136, bh: 24, k: 1.7, deep: '#1d3324' },
  2: { src: `${ENV}/Rocky Beach environment/layers/tileset.png`, sx: 32, sy: 34, sw: 48, sh: 46, feet: 6, by: 56, bh: 24, k: 1.7, filter: 'saturate(0.55) hue-rotate(12deg) brightness(1.18)', snowCap: true, deep: '#14303a' },
  3: { src: `${ENV}/Rocky Pass Files/PNG/tileset.png`, sx: 48, sy: 16, sw: 32, sh: 64, feet: 9, by: 48, bh: 32, k: 1.7, deep: '#2a1209' },
  4: { src: `${ENV}/Gothic-Castle-Files/PNG/layers/gothic-castle-tileset.png`, sx: 32, sy: 32, sw: 32, sh: 32, feet: 5, by: 48, bh: 16, k: 1.9, deep: '#141309' },
  5: { src: `${ENV}/treasure-hoard-platform/PNG/ground.png`, sx: 0, sy: 0, sw: 48, sh: 48, feet: 6, by: 16, bh: 32, k: 1.7, deep: '#231a26' },
  6: { src: `${ENV}/Rocky Beach environment/layers/tileset.png`, sx: 32, sy: 34, sw: 48, sh: 46, feet: 6, by: 56, bh: 24, k: 1.7, filter: 'saturate(0.85) brightness(0.92)', deep: '#0f2226' },
  7: { src: `${ENV}/Underwater Fantasy/PNG/layers/sand.png`, sx: 0, sy: 110, sw: 256, sh: 82, feet: 5, by: 140, bh: 52, k: 1.4, deep: '#1b3f7a' },
};

const artImgs = new Map<number, HTMLImageElement>();
function artImage(season: number): HTMLImageElement | null {
  const spec = ART_GROUND[season];
  if (!spec || typeof Image === 'undefined') return null;
  let img = artImgs.get(season);
  if (!img) {
    img = new Image();
    img.src = encodeURI(spec.src);
    artImgs.set(season, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}
export function preloadGroundArt(): void {
  for (const s of Object.keys(ART_GROUND)) artImage(Number(s));
}

function drawSnowCap(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, scrollX: number, u: number): void {
  const step = 2 * u;
  const off = ((scrollX % step) + step) % step;
  for (let x = x0 - off; x < x1 + step; x += step) {
    const wx = x + scrollX;
    const bump = Math.round((Math.sin(wx * 0.045) * 1.6 + Math.sin(wx * 0.13) * 0.9) + 2) * u * 0.5;
    ctx.fillStyle = '#9cc8ea';
    ctx.fillRect(Math.floor(x), y - bump + 5 * u, step + 1, 2 * u);
    ctx.fillStyle = '#e8f6ff';
    ctx.fillRect(Math.floor(x), y - bump, step + 1, 5 * u);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.floor(x), y - bump, step + 1, u);
  }
}

/**
 * Draws the ground band. `topY` is the walking line minus 8 world px (feet stand at topY + 8).
 * `scale` multiplies the art size (battle = 1, lobby can be bigger).
 */
export function drawBiomeGround(
  ctx: CanvasRenderingContext2D,
  season: number,
  x0: number,
  x1: number,
  topY: number,
  bottomY: number,
  scrollX: number,
  scale = 1,
  coverFrom?: number,
): number {
  if (typeof document === 'undefined') return topY + 8 * scale;
  let feetY = topY + 8 * scale;
  const spec = ART_GROUND[season];
  const img = artImage(season);
  if (spec && img) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const k = spec.k * scale;
    const tw = Math.round(spec.sw * k);
    const th = Math.round(spec.sh * k);
    // Lobby: pin the tile's top edge over the old painted road so no seam shows,
    // and let the characters stand on the tile's own walking line.
    if (coverFrom !== undefined) feetY = Math.round(coverFrom + spec.feet * k);
    const y = Math.round(feetY - spec.feet * k);
    const off = ((scrollX % tw) + tw) % tw;
    ctx.fillStyle = spec.deep;
    ctx.fillRect(x0, y + th - 2, x1 - x0, Math.max(0, bottomY - y - th + 2));
    // Colour filter baked once (live ctx.filter on ~100 tile blits per frame made Buzul Vadi lag)
    const src = spec.filter ? filtered(img, spec.filter) : img;
    for (let x = x0 - off - tw; x < x1 + tw; x += tw) {
      ctx.drawImage(src, spec.sx, spec.sy, spec.sw, spec.sh, Math.floor(x), y, tw + 1, th);
      // Repeat the body texture downward so the floor never looks like a thin strip
      const bh = Math.round(spec.bh * k);
      for (let yy = y + th; yy < bottomY; yy += bh) {
        ctx.drawImage(src, spec.sx, spec.by, spec.sw, spec.bh, Math.floor(x), yy, tw + 1, bh);
      }
    }
    if (spec.snowCap) drawSnowCap(ctx, x0, x1, y + 1 * k, scrollX, 1.6 * scale);
    // Depth: darken the floor gradually below the walking line
    const g = ctx.createLinearGradient(0, feetY + 10 * scale, 0, feetY + 90 * scale);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = g;
    ctx.fillRect(x0, feetY + 10 * scale, x1 - x0, Math.max(0, bottomY - feetY));
    ctx.restore();
    return feetY;
  }
  drawProceduralGround(ctx, season, x0, x1, topY, bottomY, scrollX, scale);
  return feetY;
}

let lobbyWalkY: number | null = null;
/** Where the lobby hero's feet are (the pet follows this line). */
export function getLobbyWalkY(): number | null {
  return lobbyWalkY;
}

/** Lobby floor: art ground pinned over the old road + a dark fade so the CTA area stays calm. */
export function drawLobbyGround(
  ctx: CanvasRenderingContext2D,
  season: number,
  w: number,
  h: number,
  roadTopY: number,
  scrollX: number,
): number {
  const feet = drawBiomeGround(ctx, season, 0, w, roadTopY, h, scrollX, 1.3, roadTopY - 7);
  const fadeTop = feet + 26;
  const g = ctx.createLinearGradient(0, fadeTop, 0, Math.min(h, fadeTop + 150));
  g.addColorStop(0, 'rgba(8, 12, 20, 0)');
  g.addColorStop(0.55, 'rgba(8, 12, 20, 0.7)');
  g.addColorStop(1, 'rgba(8, 12, 20, 0.94)');
  ctx.fillStyle = g;
  ctx.fillRect(0, fadeTop, w, h - fadeTop);
  lobbyWalkY = feet;
  return feet;
}

/** Fallback while the tile art is still loading. */
function drawProceduralGround(
  ctx: CanvasRenderingContext2D,
  season: number,
  x0: number,
  x1: number,
  topY: number,
  bottomY: number,
  scrollX: number,
  scale = 1,
): void {

  if (typeof document === 'undefined') return;
  const u = U * scale;
  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // Season 1 uses the real Legacy-Fantasy forest platform tile (grass lip + rocky earth).
  const forest = season === 1 ? legacyAssets.get('tiles') : null;
  if (forest) {
    const sw = 48;
    const sh = 72;
    const k = scale * 1.25;
    const tw = Math.round(sw * k);
    const off = ((scrollX % tw) + tw) % tw;
    const y = topY - Math.round(12 * k);
    const body = Math.round(sh * k);
    ctx.fillStyle = '#1b160f';
    ctx.fillRect(x0, y + body - 4, x1 - x0, Math.max(0, bottomY - (y + body - 4)));
    for (let x = x0 - off - tw; x < x1 + tw; x += tw) {
      ctx.drawImage(forest, 16, 8, sw, sh, Math.floor(x), y, tw + 1, body);
    }
    ctx.restore();
    return;
  }

  const tile = getTile(season);
  const tw = TW * u;
  const th = TH * u;
  const off = ((scrollX % tw) + tw) % tw;
  const pal = PALS[season] ?? PALS[1];
  // Fill anything below the tile with the deep body colour
  ctx.fillStyle = pal.bodyDark;
  ctx.fillRect(x0, topY + th - u, x1 - x0, Math.max(0, bottomY - topY - th + u));
  for (let x = x0 - off - tw; x < x1 + tw; x += tw) {
    ctx.drawImage(tile, 0, 0, TW, TH, Math.floor(x), topY, tw + 0.5, th);
  }
  // Soft contact shadow so the band reads as solid floor
  const sh = ctx.createLinearGradient(0, topY + 6 * u, 0, topY + th);
  sh.addColorStop(0, 'rgba(0,0,0,0)');
  sh.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = sh;
  ctx.fillRect(x0, topY + 6 * u, x1 - x0, th - 6 * u);
  ctx.restore();
}

let cabinCanvas: HTMLCanvasElement | null = null;
/** Cosy log cabin, pixel-drawn on a 72×64 grid (double detail so it matches the scene's pixel density). */
function buildCabin(): HTMLCanvasElement {
  const W = 72;
  const H = 64;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const P = (x: number, y: number, w: number, h: number, col: string) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  const K = '#1a120c';
  const hash = (x: number, y: number) => {
    let n = (x * 374761393 + y * 668265263) >>> 0;
    n = ((n ^ (n >>> 13)) * 1274126177) >>> 0;
    return (n >>> 0) / 4294967295;
  };

  // ── Chimney (stone, behind roof)
  P(49, 2, 11, 22, K);
  for (let y = 3; y < 23; y++) {
    for (let x = 50; x < 59; x++) {
      const row = Math.floor((y - 3) / 3);
      const brickEdge = (y - 3) % 3 === 2 || (x + (row % 2) * 2) % 4 === 0;
      P(x, y, 1, 1, brickEdge ? '#4b4540' : x < 52 ? '#9c948c' : x > 56 ? '#6e6761' : '#857d76');
    }
  }
  P(47, 1, 15, 3, K);
  P(48, 2, 13, 1, '#a8a098');

  // ── Walls: stacked logs
  P(7, 27, 58, 29, K);
  for (let y = 28; y < 55; y++) {
    const band = (y - 28) % 6;
    for (let x = 8; x < 64; x++) {
      let col = band === 0 ? '#c38a52' : band === 1 ? '#a8723f' : band === 2 || band === 3 ? '#8f5e33' : band === 4 ? '#6f4626' : '#3b2414';
      if ((band === 2 || band === 3) && hash(x, y) > 0.86) col = '#7a4f2a'; // grain
      if (band === 1 && hash(x, y) > 0.9) col = '#b98149';
      P(x, y, 1, 1, col);
    }
  }
  // log ends (round cuts)
  for (let y = 28; y < 54; y += 6) {
    for (const lx of [4, 61]) {
      P(lx, y, 7, 5, K);
      P(lx + 1, y + 1, 5, 3, '#d9a066');
      P(lx + 2, y + 2, 3, 1, '#b27a45');
      P(lx + 1, y + 1, 1, 1, '#f0c38a');
    }
  }

  // ── Door (planks + hinges)
  P(15, 33, 15, 22, K);
  for (let x = 16; x < 29; x++) {
    const plank = Math.floor((x - 16) / 4);
    for (let y = 34; y < 55; y++) P(x, y, 1, 1, (x - 16) % 4 === 3 ? '#2a170b' : plank % 2 ? '#5a361b' : '#4c2d16');
  }
  P(16, 34, 13, 1, '#7a4a25');
  P(16, 38, 13, 2, '#2a170b');
  P(16, 49, 13, 2, '#2a170b');
  P(25, 44, 2, 2, '#fbbf24');
  P(25, 44, 1, 1, '#fff2b0');

  // ── Window: frame, cross, warm glow + flower box
  P(38, 32, 17, 15, K);
  P(39, 33, 15, 13, '#ffd76a');
  for (let y = 33; y < 46; y++) for (let x = 39; x < 54; x++) if (x + y < 79) P(x, y, 1, 1, '#ffe9a3');
  P(40, 34, 4, 2, '#fff8dc');
  P(46, 33, 2, 13, K);
  P(39, 39, 15, 2, K);
  P(36, 46, 21, 4, K);
  P(37, 47, 19, 2, '#7a4a25');
  for (let i = 0; i < 6; i++) {
    const fx = 38 + i * 3;
    P(fx, 44, 2, 2, i % 2 ? '#f472b6' : '#facc15');
    P(fx + 1, 45, 1, 2, '#3f6212');
  }

  // ── Roof: shingled gable with ridge
  for (let i = 0; i < 22; i++) {
    const y = 5 + i;
    const half = 5 + i * 1.62;
    const x0 = Math.round(36 - half);
    const w = Math.round(half * 2);
    P(x0 - 2, y, w + 4, 1, K);
    for (let x = x0; x < x0 + w; x++) {
      const row = Math.floor(i / 3);
      const edge = i % 3 === 2 || (x + row * 3) % 6 === 0;
      let col = edge ? '#6e2a1d' : row % 2 ? '#a8432f' : '#9a3c2a';
      if (!edge && i % 3 === 0) col = '#c4553d';
      P(x, y, 1, 1, col);
    }
    if (i > 0 && i < 21) {
      P(x0, y, 2, 1, '#e07a5f');
      P(x0 + w - 2, y, 2, 1, '#7a2e20');
    }
  }
  P(1, 26, 70, 2, K);
  P(3, 26, 66, 1, '#5c2418');
  P(32, 3, 8, 3, K);
  P(34, 4, 4, 1, '#e07a5f');

  // ── Stone foundation
  P(5, 55, 62, 8, K);
  for (let x = 6; x < 66; x += 7) {
    const top = (x / 7) % 2 === 0;
    P(x, 56, 6, 3, top ? '#a39d96' : '#8a847e');
    P(x, 56, 6, 1, '#c4beb7');
    P(x + 3, 59, 6, 3, top ? '#7a746f' : '#938d87');
    P(x + 3, 59, 6, 1, '#aaa49d');
  }
  return c;
}

export function drawPixelCabin(ctx: CanvasRenderingContext2D, x: number, groundY: number, px: number, time: number): void {
  if (typeof document === 'undefined') return;
  if (!cabinCanvas) cabinCanvas = buildCabin();
  const p = px / 2; // grid is double resolution
  const w = 72 * p;
  const h = 64 * p;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  // Ground shadow
  ctx.fillStyle = 'rgba(10, 14, 22, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, groundY, w * 0.5, 7 * p, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(cabinCanvas, Math.round(x), Math.round(groundY - h), w, h);
  // Chimney smoke: soft rounded pixel clouds that rise, swell, drift with the wind and fade
  const cx0 = x + 54 * p;
  const cy0 = groundY - h + 2 * p;
  for (let i = 0; i < 6; i++) {
    const t = (((time * 0.22 + i / 6) % 1) + 1) % 1;
    const r = (2 + t * 6) * p; // radius grows as it rises
    const px0 = cx0 + t * t * 26 * p + Math.sin(time * 1.3 + i * 2.1) * 2 * p;
    const py0 = cy0 - t * 46 * p;
    const a = t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88;
    ctx.globalAlpha = 0.55 * a;
    // pixel disc: rows of rects (rounded silhouette)
    const step = p;
    for (let yy = -r; yy <= r; yy += step) {
      const half = Math.sqrt(Math.max(0, r * r - yy * yy));
      const lx = Math.round((px0 - half) / p) * p;
      const rx = Math.round((px0 + half) / p) * p;
      const ry = Math.round((py0 + yy) / p) * p;
      ctx.fillStyle = yy < -r * 0.35 ? '#f8fafc' : yy < r * 0.4 ? '#e2e8f0' : '#cbd5e1';
      ctx.fillRect(lx, ry, Math.max(p, rx - lx), step);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
