import { drawBaked } from './filterCache';
import type { HeroId } from './types';

/**
 * High-Detail Legacy-Fantasy-Matched Pixel-Art Hero Sprites (28x32 grids)
 * Each hero has a completely distinct silhouette, headwear, weapon, and
 * multi-frame Idle / Run / Attack animation matching Legacy-Fantasy's pixel density!
 * (Knight uses the official Legacy-Fantasy broadsword sprite sheet.)
 */

const PAL: Record<string, string> = {
  '.': '',
  k: '#1B161A', // Warm dark pixel outline (matches Legacy-Fantasy!)
  // Skin
  s: '#F5C69E',
  S: '#D99B72',
  // Hair / Beard / Fur
  h: '#9C4A1A',
  H: '#C96828',
  f: '#D95B1C', // Ginger beard
  F: '#F58534',
  u: '#D6C7B2', // Ivory horns / fur highlight
  U: '#9E8D78', // Fur shadow
  // Ranger Green (Woodie)
  g: '#2E6F3A',
  G: '#4D9E4A',
  e: '#1E4A29',
  // Wood / Leather / Boots
  b: '#6E4022',
  B: '#9E6136',
  d: '#402415',
  // Gold / Brass
  y: '#F2B830',
  Y: '#FFE678',
  // Steel / Silver
  a: '#94A3B8',
  A: '#E2E8F0',
  m: '#475569',
  // Crimson / Red
  r: '#B91C1C',
  R: '#EF4444',
  // Rogue Purple / Shadow
  p: '#5B21B6',
  P: '#8B5CF6',
  v: '#2E1065',
  // Frost Mage Blue / Cyan
  c: '#0284C7',
  C: '#38BDF8',
  i: '#BAE6FD',
  w: '#FFFFFF',
};

// =========================================================================
// 1. OKÇU WOODIE — Green Hooded Ranger, Quiver of Red Arrows & Recurve Bow!
// =========================================================================
const WOODIE_IDLE = [
  '..........kkkkkk............',
  '........kkGGGGGGkk..........',
  '.......kGGggggggGGk.........',
  '......kGggHHhHHhggGk........',
  '......kGgHHssssHHgGk........',
  '......kGgHskssksHgGk........',
  '......kegHssssssHgek........',
  '.......kkSssssssSkk.........',
  '...kRkk..kkGGGGkk....kk.....',
  '..kRRwkk.kGggggGk...kBk.....',
  '...kbbkk.kGggygGk..kBbk.....',
  '....kbbk.keggggGk..kBk.k....',
  '.....kbbkkGGGGGGk.kBk..k....',
  '......kk.kbbYYbbk.kBkkkkA...',
  '.........kggggggk.kBk..k....',
  '.........kegegegk..kBk.k....',
  '.........kddkkddk...kBk.....',
  '.........kddkkddk....kk.....',
  '.........kddkkddk...........',
  '.........kbbkkbbk...........',
  '.........kBBkkBBk...........',
  '.........kkkkkkkk...........',
];

const WOODIE_RUN = [
  '..........kkkkkk............',
  '........kkGGGGGGkk..........',
  '.......kGGggggggGGk.........',
  '......kGggHHhHHhggGk........',
  '......kGgHHssssHHgGk........',
  '......kGgHskssksHgGk........',
  '......kegHssssssHgek........',
  '.......kkSssssssSkk.........',
  '..kRkk...kkGGGGkk....kk.....',
  '.kRRwkk..kGggggGk...kBk.....',
  '..kbbkk..kGggygGk..kBbk.....',
  '...kbbk..keggggGk..kBk.k....',
  '....kbbkkkGGGGGGk.kBk..k....',
  '.....kk..kbbYYbbk.kBkkkkA...',
  '.........kggggggk.kBk..k....',
  '........kddk..kddk.kBk.k....',
  '.......kddk....kddk.kBk.....',
  '......kbbk......kbbk.kk.....',
  '......kBBk......kBBk........',
  '......kkkk......kkkk........',
  '............................',
  '............................',
];

const WOODIE_ATK = [
  '..........kkkkkk............',
  '........kkGGGGGGkk..........',
  '.......kGGggggggGGk.........',
  '......kGggHHhHHhggGk........',
  '......kGgHHssssHHgGk........',
  '......kGgHskssksHgGk........',
  '......kegHssssssHgek........',
  '.......kkSssssssSkk...kk....',
  '...kRkk..kkGGGGkk....kBk....',
  '..kRRwkk.kGggggGk...kBbk....',
  '...kbbkk.kGggygGk..kBk.kk...',
  '....kbbk.keggggGkkkBk...k...',
  '.....kbbkkGGGGGGkBkkAkkkkA..',
  '......kk.kbbYYbbk..kBk..k...',
  '.........kggggggk...kBk.k...',
  '.........kegegegk....kBk....',
  '........kddk..kddk....kk....',
  '........kddk..kddk..........',
  '........kbbk..kbbk..........',
  '........kBBk..kBBk..........',
  '........kkkk..kkkk..........',
  '............................',
];

// =========================================================================
// 3. HAYDUT (ROGUE) — Shadow Assassin Hood, Glowing Cyan Eyes & Twin Daggers!
// =========================================================================
const ROGUE_IDLE = [
  '.........kkkkkkkk...........',
  '.......kkPPppppPPkk.........',
  '......kPPppppppppPPk........',
  '.....kPppvvvvvvvvppPk.......',
  '.....kppvkkkkkkkkvppk.......',
  '.....kpvkCskkkkCskvpk.......',
  '.....kppkrrrrrrrrkppk.......',
  '......kkpRRRRRRRRpkk........',
  '....kkkppvvvYYvvvppkk.......',
  '...kPppkppvvvvvvppkAAk......',
  '..kPpvk.kppvvvvppkAAak......',
  '..kAvk..kppbbbbppkbkk.......',
  '.kAAk...kvvYYYYvvk..........',
  '..kk....kvvvvvvvvk..........',
  '........kvvvkkvvvk..........',
  '........kpppkkpppk..........',
  '........kvvvkkvvvk..........',
  '........kdddkkdddk..........',
  '........kmmmkmmmk...........',
  '........kkkkkkkk............',
];

const ROGUE_RUN = [
  '.........kkkkkkkk...........',
  '.......kkPPppppPPkk.........',
  '......kPPppppppppPPk........',
  '.....kPppvvvvvvvvppPk.......',
  '.....kppvkkkkkkkkvppk.......',
  '.....kpvkCskkkkCskvpk.......',
  '.....kppkrrrrrrrrkppk.......',
  '......kkpRRRRRRRRpkk........',
  '...kkkkppvvvYYvvvppkk.......',
  '..kPppkkppvvvvvvppkAAk......',
  '.kPpvk..kppvvvvppkAAak......',
  'kAAvk...kppbbbbppkbkk.......',
  '.kkk....kvvYYYYvvk..........',
  '.......kvvvk..kvvvk.........',
  '......kpppk....kpppk........',
  '.....kdddk......kdddk.......',
  '.....kmmmk......kmmmk.......',
  '.....kkkk........kkkk.......',
  '............................',
  '............................',
];

const ROGUE_ATK = [
  '.........kkkkkkkk...........',
  '.......kkPPppppPPkk.........',
  '......kPPppppppppPPk........',
  '.....kPppvvvvvvvvppPk.......',
  '.....kppvkkkkkkkkvppk.......',
  '.....kpvkCskkkkCskvpk.......',
  '.....kppkrrrrrrrrkppk.......',
  '......kkpRRRRRRRRpkk..kk....',
  '....kkkppvvvYYvvvppkkkAAk...',
  '...kPppkppvvvvvvppkbbAAAak..',
  '..kPpvk.kppvvvvppk...kkkk...',
  '...kkk..kppbbbbppkkkAAk.....',
  '........kvvYYYYvvkbAAAak....',
  '.......kvvvk..kvvvk.kkk.....',
  '.......kpppk..kpppk.........',
  '.......kvvvk..kvvvk.........',
  '.......kdddk..kdddk.........',
  '.......kmmmk..kmmmk.........',
  '.......kkkkk..kkkkk.........',
  '............................',
];

// =========================================================================
// 4. BUZ BÜYÜCÜSÜ (FROST MAGE) — Pointed Wizard Hat, Frost Robe & Crystal Staff!
// =========================================================================
const MAGE_IDLE = [
  '...........kkkk.............',
  '..........kCCCck............',
  '.........kccCCcck...........',
  '........kccCCCCcck..........',
  '.......kccccYYcccck.........',
  '......kYYYYYYYYYYYYk........',
  '....kkkkkkkkkkkkkkkkkk......',
  '......kccsssssssscck...kkk..',
  '.......kskssssssksk...kwiwk.',
  '.......kssssssssssk..kwiCiwk',
  '.......kksswwwwsskk...kCCCk.',
  '......kCCcwwwwwccCCk...kYk..',
  '.....kCCccccccccCCcck..kbk..',
  '.....kccCccYYYYccCcck..kbk..',
  '.....kccCccYYYYccCcck..kbk..',
  '......kkccccccccckkk...kbk..',
  '.......kcccCCCCcck.....kbk..',
  '.......kccCCCCCCck.....kbk..',
  '......kcccCCCCCCcck....kbk..',
  '......kYYccccccccYYk...kbk..',
  '......kkkkkkkkkkkkkk...kk...',
];

const MAGE_RUN = [
  '...........kkkk.............',
  '..........kCCCck............',
  '.........kccCCcck...........',
  '........kccCCCCcck..........',
  '.......kccccYYcccck.........',
  '......kYYYYYYYYYYYYk........',
  '....kkkkkkkkkkkkkkkkkk......',
  '......kccsssssssscck...kkk..',
  '.......kskssssssksk...kwiwk.',
  '.......kssssssssssk..kwiCiwk',
  '.......kksswwwwsskk...kCCCk.',
  '.....kCCccwwwwwccCCk...kYk..',
  '....kCCcccccccccCCcck..kbk..',
  '.....kccCccYYYYccCcck..kbk..',
  '......kkccccccccckkk...kbk..',
  '......kcccCCCCccck.....kbk..',
  '.....kccCCk..kCCcck....kbk..',
  '....kYYcck....kccYYk...kbk..',
  '....kkkkk......kkkkk...kk...',
  '............................',
  '............................',
];

const MAGE_ATK = [
  '...........kkkk.......kkk...',
  '..........kCCCck.....kwiwk..',
  '.........kccCCcck...kwiiiwk.',
  '........kccCCCCcck..kwiCiwk.',
  '.......kccccYYcccck..kCCCk..',
  '......kYYYYYYYYYYYYk..kYk...',
  '....kkkkkkkkkkkkkkkkkkkbk...',
  '......kccsssssssscck..kbk...',
  '.......kskssssssksk...kbk...',
  '.......kssssssssssk...kbk...',
  '.......kksswwwwsskk..kkbk...',
  '......kCCcwwwwwccCCkkCkbk...',
  '.....kCCccccccccCCcck.kbk...',
  '.....kccCccYYYYccCcck.kbk...',
  '......kkccccccccckkk..kbk...',
  '.......kcccCCCCcck....kbk...',
  '.......kccCCCCCCck....kk....',
  '......kcccCCCCCCcck.........',
  '......kYYccccccccYYk........',
  '......kkkkkkkkkkkkkk........',
  '............................',
];

const cache = new Map<string, HTMLCanvasElement>();

function bake(key: string, grid: string[]): HTMLCanvasElement {
  const hit = cache.get(key);
  if (hit) return hit;
  const h = grid.length;
  const w = Math.max(...grid.map((r) => r.length));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < h; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const col = PAL[row[x]];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  cache.set(key, c);
  return c;
}

export interface CustomHeroDrawOpts {
  walkPhase: number;
  isWalking: boolean;
  attackAnim: number;
  hitFlash: number;
  scale?: number;
}

export function drawDistinctHero(
  ctx: CanvasRenderingContext2D,
  heroId: HeroId,
  x: number,
  y: number,
  opts: CustomHeroDrawOpts,
): boolean {
  // Knight uses Legacy-Fantasy broadsword; Barbarian uses Shadow Berserker sheets!
  if (heroId === 'knight' || heroId === 'barbarian') return false;

  const scale = opts.scale ?? 1;
  const isAtk = opts.attackAnim > 0.1;
  const runToggle = opts.isWalking && Math.sin(opts.walkPhase) > 0;

  let grid = WOODIE_IDLE;
  let key = `${heroId}_idle`;

  if (heroId === 'woodie') {
    grid = isAtk ? WOODIE_ATK : runToggle ? WOODIE_RUN : WOODIE_IDLE;
    key = isAtk ? 'w_atk' : runToggle ? 'w_run' : 'w_idle';
  } else if (heroId === 'rogue') {
    grid = isAtk ? ROGUE_ATK : runToggle ? ROGUE_RUN : ROGUE_IDLE;
    key = isAtk ? 'r_atk' : runToggle ? 'r_run' : 'r_idle';
  } else if (heroId === 'mage') {
    grid = isAtk ? MAGE_ATK : runToggle ? MAGE_RUN : MAGE_IDLE;
    key = isAtk ? 'm_atk' : runToggle ? 'm_run' : 'm_idle';
  }

  const sprite = bake(key, grid);
  const px = 3.05 * scale;
  const dw = sprite.width * px;
  const dh = sprite.height * px;

  const hop = opts.isWalking ? Math.abs(Math.sin(opts.walkPhase)) * 5.5 * scale : Math.sin(opts.walkPhase * 0.7) * 1.3;
  const lunge = opts.attackAnim > 0 ? Math.sin(opts.attackAnim * Math.PI) * 10 * scale : 0;
  const tilt = opts.isWalking ? Math.sin(opts.walkPhase) * 0.05 : opts.attackAnim * 0.07;

  ctx.save();
  ctx.translate(x + lunge, y);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(14, 18, 22, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * scale, 22 * scale, 6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -hop);
  ctx.rotate(tilt);

  // Frost Mage soft arcane glow around staff crystal
  if (heroId === 'mage') {
    const glow = ctx.createRadialGradient(dw * 0.34, -dh * 0.56, 2, dw * 0.34, -dh * 0.56, 22 * scale);
    glow.addColorStop(0, 'rgba(125, 211, 252, 0.65)');
    glow.addColorStop(1, 'rgba(125, 211, 252, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(dw * 0.34, -dh * 0.56, 22 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.imageSmoothingEnabled = false;
  if (opts.hitFlash > 0.15) {
    ctx.filter = 'brightness(2.2)';
  }
  drawBaked(ctx, sprite, -dw / 2, -dh + 4 * scale, dw, dh);
  ctx.restore();
  return true;
}
