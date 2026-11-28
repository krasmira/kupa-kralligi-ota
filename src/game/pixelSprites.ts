import type { EnemyKind, HeroId } from './types';

/**
 * 1:1 Authentic Cup Heroes Chibi Pixel-Art Sprite Engine.
 * Every hero, princess, goblin, skeleton, orc, imp, and boss is rendered from
 * crisp hand-crafted pixel matrices with 1px pure black outlines, matching the
 * exact pixel-art aesthetic of original Cup Heroes.
 */

type Palette = Record<string, string>;

const PALETTE: Palette = {
  '.': '',
  k: '#141218', // Crisp black pixel outline
  w: '#FFFFFF', // Pure white / feather / eye highlight / bone
  s: '#F5C9A6', // Skin peach
  S: '#D99E76', // Skin shadow
  // Woodie hair & cloak
  h: '#B55317', // Hair mid brown
  H: '#E07A28', // Hair highlight orange-brown
  d: '#6E2E0D', // Hair dark brown
  g: '#2D8A4E', // Cloak green
  G: '#47B868', // Cloak light green
  t: '#1E4C3E', // Tunic dark teal
  b: '#5C3A21', // Leather / bow wood
  r: '#D93B2B', // Red bow grip / cape / imp skin
  R: '#F25C4B', // Bright red highlight
  y: '#F7C948', // Gold belt / crown / eyes
  Y: '#FFE885', // Bright gold
  a: '#94A3B8', // Steel mid
  A: '#E2E8F0', // Steel bright
  m: '#475569', // Steel dark
  p: '#7C3AED', // Rogue purple
  P: '#A855F7', // Purple bright
  c: '#38BDF8', // Cyan dress / frost magic
  C: '#BAE6FD', // Bright cyan
  u: '#2563EB', // Royal blue
  // Goblin / Orc greens
  o: '#2E7D32', // Goblin skin
  O: '#4CAF50', // Goblin light green
  e: '#1B5E20', // Goblin shadow
  l: '#7CB342', // Orc olive
  L: '#AED581', // Orc light
  // Boss / stone / purple dark
  v: '#334155', // Golem dark rock
  V: '#64748B', // Golem light rock
  f: '#F97316', // Fire / ginger beard
  n: '#FDE047', // Princess blonde hair
  N: '#FEF08A', // Blonde bright
  z: '#3E2723', // Dark boots / trousers
};

// 18x18 Chibi Woodie (Spiky brown hair, green cloak, white quiver, red bow!)
const WOODIE_IDLE = [
  '......kkkkkk......',
  '....kkHHhhHHkk....',
  '...kHHhHHHHhHkk...',
  '..kHhhHHHHhhHHhk..',
  '..khhksssssskhdk..',
  '..kdkssksSkskkdk..',
  '...kkssksSkssk....',
  '...ksssssssssk....',
  '.kk.kkGGGGGGkk.kk.',
  'kwwkkgtttttgkkrrk.',
  '.kwwkgtgytggkr.rk.',
  '..kbkgggggggkr.rk.',
  '...k.kzzzzzk.krrk.',
  '.....kzzkzzk..kk..',
  '.....kzzkzzk......',
  '.....kbbkbbk......',
  '.....kkkkkkk......',
];

const WOODIE_WALK_B = [
  '......kkkkkk......',
  '....kkHHhhHHkk....',
  '...kHHhHHHHhHkk...',
  '..kHhhHHHHhhHHhk..',
  '..khhksssssskhdk..',
  '..kdkssksSkskkdk..',
  '...kkssksSkssk....',
  '...ksssssssssk....',
  '.kk.kkGGGGGGkk.kk.',
  'kwwkkgtttttgkkrrk.',
  '.kwwkgtgytggkr.rk.',
  '..kbkgggggggkr.rk.',
  '...k.kzzzzzk.krrk.',
  '....kzzk.kzzk.kk..',
  '...kbbk...kbbk....',
  '...kkk.....kkk....',
  '..................',
];

// 18x18 Chibi Barbarian (Horned helmet, ginger beard, heavy battleaxe!)
const BARBARIAN_IDLE = [
  '.kk...kkkkkk...kk.',
  'kAAk.kmmmmmmk.kAAk',
  '.kAAkmAAAAAAmkAAk.',
  '..kkmAmmmmmmAmkk..',
  '...kssssssssssk...',
  '...ksksskkssks....',
  '...kffssssssffk...',
  '...kffffffffffk...',
  '....kffSSSSffk.kk.',
  '...kkssrrrrsskkAAk',
  '..ksskbbbbbbsskbAk',
  '..ksskbbYYbbsskbAk',
  '...kk.kzzzzzk..kbk',
  '......kzzkzzk..kbk',
  '......kbbkbbk...k.',
  '......kkkkkkk.....',
  '..................',
];

// 18x18 Chibi Knight (Silver plumed helm, blue cape, sword & shield!)
const KNIGHT_IDLE = [
  '......kkuuuk......',
  '.....kuCCCCuk.....',
  '....kkAAAAAAkk....',
  '...kAAaaaaaaAAk...',
  '...kAakkkkkkaAk...',
  '...kAakcAAckaAk...',
  '...kAAaaaaaaAAk...',
  '....kkmmmmmmkk..k.',
  '..kk.kAAAAAAk..kAk',
  '.kAAkkuuYYuukk.kAk',
  '.kAukkuAAAAukkkYAk',
  '.kAukkuAAAAukk.kbk',
  '..kk..kmmkmmk...k.',
  '......kmmkmmk.....',
  '......kaakaak.....',
  '......kkkkkkk.....',
  '..................',
];

// 18x18 Chibi Rogue (Purple assassin hood, glowing cyan eyes, twin daggers!)
const ROGUE_IDLE = [
  '.....kkkkkkkk.....',
  '....kPPppppPPk....',
  '...kPppPPPPppPk...',
  '...kpkkkkkkkkpk...',
  '...kpkcSssSckpk...',
  '...kppkkkkkkppk...',
  '...kppppppppppk...',
  '....kkppppppkk....',
  '.kk..kppYYppk..kk.',
  'kAAk.kppppppk.kAAk',
  '.kbk.kppmmppk.kbk.',
  '..k...kzzzzk...k..',
  '......kzzkzzk.....',
  '......kppkppk.....',
  '......kkkkkkk.....',
  '..................',
  '..................',
];

// 18x18 Chibi Frost Mage (Pointed cyan wizard hat, frost staff!)
const MAGE_IDLE = [
  '.......kkkk.......',
  '......kCCCCk......',
  '.....kccCCcck.....',
  '....kcccccccck....',
  '...kYYYYYYYYYYk...',
  '..kkkkkkkkkkkkkk..',
  '....kssssssssk....',
  '....kskssssksk....',
  '....kssssssssk.kk.',
  '...kkcccccccckkCCk',
  '..kcckuuccuuckkCYk',
  '..kcckuuccuuck.kbk',
  '...kk.kcuucuk..kbk',
  '......kcckcck..kbk',
  '......kuukuuk...k.',
  '......kkkkkkk.....',
  '..................',
];

// 18x18 Princess Alana (Gold crown, big blonde ponytail, cyan dress — exact screenshot 2 & 11!)
const PRINCESS_IDLE = [
  '.....kYkYkYk......',
  '....kYYYYYYYk.....',
  '...kNNnnnnnNNkk...',
  '..kNNnnnnnnnNNnk..',
  '..kNnksssssknNNk..',
  '..kNksGsssGskNNk..',
  '..kNksssssssknNk..',
  '...kksssssssknNk..',
  '....kkCCCCCkkNNk..',
  '...ksscccccsknNk..',
  '...kskcCCCckskk...',
  '....kkcccccsk.....',
  '....kcccccccsk....',
  '....kCcccccCck....',
  '....kCCCCCCCCk....',
  '....kkkkkkkkkk....',
  '..................',
];

// 18x18 Goblin with Wooden Club (Exact match to screenshots 5, 6, 7, 10!)
const GOBLIN_IDLE = [
  '..................',
  '..................',
  '....kkkkkkkkkk....',
  '..kkOOooooooOOkk..',
  '.kOOooOOOOOOooOOk.',
  '..kkkooykkyookkk..',
  '....koooooooook...',
  '....keooooooek....',
  '.kk..keeeeeeek....',
  'kbbk.kbbzzbbk.....',
  'kbbbkkeooooek.....',
  '.kbbkkeeeeeeek....',
  '..kbbkzzzzzzk.....',
  '...kk.kzzkzzk.....',
  '......keekeek.....',
  '......kkkkkkk.....',
  '..................',
];

const GOBLIN_WALK_B = [
  '..................',
  '..................',
  '....kkkkkkkkkk....',
  '..kkOOooooooOOkk..',
  '.kOOooOOOOOOooOOk.',
  '..kkkooykkyookkk..',
  '....koooooooook...',
  '....keooooooek....',
  '.kk..keeeeeeek....',
  'kbbk.kbbzzbbk.....',
  'kbbbkkeooooek.....',
  '.kbbkkeeeeeeek....',
  '..kbbkzzzzzzk.....',
  '...kkkzzk.kzzk....',
  '....keek...keek...',
  '....kkk.....kkk...',
  '..................',
];

// 18x18 Skeleton Warrior
const SKELETON_IDLE = [
  '..................',
  '.....kkkkkkkk.....',
  '....kwwwwwwwwk....',
  '...kwwwwwwwwwwk...',
  '...kwwkwwwwkwwk...',
  '...kwwkwwwwkwwk...',
  '....kwwkkkkwwk....',
  '.....kwwkkwwk.....',
  '.kk..kkkkkkkk.....',
  'kAAk..kwwwwk......',
  'kAAk.kwkwwkwk.....',
  '.kbk..kwwwwk......',
  '..k...kawkawk.....',
  '......kwwkwwk.....',
  '......kwwkwwk.....',
  '......kkkkkkk.....',
  '..................',
];

// 18x18 Heavy Orc Brute
const ORC_IDLE = [
  '....kkkkkkkkkk....',
  '...kLLllllllLLk...',
  '..kLllLLLLLLllLk..',
  '..klllrkllkrlllk..',
  '..klllwllllwlllk..',
  '...kllllllllllk...',
  '.kk.kkmmmmmmkk.kk.',
  'kbbkmmaammaammkLLk',
  'kbbkmmLLLLLLmmkLLk',
  'kbbkmmbbYYbbmmkLLk',
  '.kbk..kzzzzzk..kk.',
  '..k...kzzkzzk.....',
  '......kzzkzzk.....',
  '......kbbkbbk.....',
  '......kkkkkkk.....',
  '..................',
  '..................',
];

// 18x18 Ranged Crimson Imp
const IMP_IDLE = [
  '..kk..........kk..',
  '.kYYk.kkkkkk.kYYk.',
  '..kYkkrRRRRrkYYk..',
  '...kkrRRRRRRrkk...',
  '...krrykrrykrk....',
  '...krrrrrrrrrk....',
  '.kk.krrrrrrrk.kk..',
  'kRRkkrrYYYYrrkkRRk',
  'kRrk.krrrrrrk.krRk',
  '.kk...krrrrk...kk.',
  '......krrkrrk.....',
  '......krrkrrk.....',
  '......kzzkzzk.....',
  '......kkkkkkk.....',
  '..................',
  '..................',
  '..................',
];

// 20x20 Boss Troll King (Crown, huge club, mossy heavy body)
const BOSS_TROLL = [
  '......kYkYkYk.......',
  '.....kYYYYYYYk......',
  '....kkOOOOOOkk......',
  '...kOOooooooOOk.....',
  '..kOoorrkkrrOOOk....',
  '..kOooookkooooOk....',
  '..kOowooooooowOk....',
  '...kkeeeeeeeeekk....',
  '.kk.kOooooooOOkk....',
  'kbbkkoOOOOOOookk....',
  'kbbbkobbYYbbokook...',
  'kbbbkkoooooookook...',
  '.kbbkkeeeeeeek.kk...',
  '..kbbkzzzzzzzk......',
  '...kk.kzzkkzzk......',
  '......kzzkkzzk......',
  '......keekkeek......',
  '......kkkkkkkk......',
];

// 20x20 Boss Dark Golem (Glowing molten eyes, crystal shoulders!)
const BOSS_GOLEM = [
  '.....kkkkkkkkkk.....',
  '...kkVVvvvvvvVVkk...',
  '..kVVvvVVVVVVvvVVk..',
  '..kVvvkffvvffkvVVk..',
  '..kVvvvVVVVVVvvvVk..',
  '.kkvvvvvffffvvvvvkk.',
  'kPPkvvvvvvvvvvvvkPPk',
  'kPpkVVvvPPPPvvVVkpPk',
  'kPpkVVvvPccPvvVVkpPk',
  '.kkkvvvvPPPPvvvvkkk.',
  '...kvvvvvvvvvvvvk...',
  '...kVVvvvvvvvvVVk...',
  '....kvvvvkkvvvvk....',
  '....kvvvvkkvvvvk....',
  '....kVVVVkkVVVVk....',
  '....kkkkkkkkkkkk....',
];

const spriteCache = new Map<string, HTMLCanvasElement>();

function bakePixelMatrix(key: string, grid: string[], flipX = false): HTMLCanvasElement {
  const cacheKey = `${key}_${flipX ? 'L' : 'R'}`;
  const existing = spriteCache.get(cacheKey);
  if (existing) return existing;

  const h = grid.length;
  const w = Math.max(...grid.map((row) => row.length));
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d')!;

  for (let y = 0; y < h; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const color = PALETTE[ch];
      if (!color) continue;
      octx.fillStyle = color;
      const px = flipX ? w - 1 - x : x;
      octx.fillRect(px, y, 1, 1);
    }
  }

  spriteCache.set(cacheKey, off);
  return off;
}

export interface PixelDrawOpts {
  walkPhase: number;
  isWalking: boolean;
  attackAnim: number;
  hitFlash: number;
  scale?: number;
  frozen?: boolean;
  burning?: number;
  eliteAura?: boolean;
}

export function drawPixelHero(
  ctx: CanvasRenderingContext2D,
  heroId: HeroId,
  x: number,
  y: number,
  opts: PixelDrawOpts,
): void {
  const scale = opts.scale ?? 1;
  const strideFrame = opts.isWalking && Math.sin(opts.walkPhase) > 0;

  let grid = WOODIE_IDLE;
  let key: string = heroId;
  if (heroId === 'woodie') {
    grid = strideFrame ? WOODIE_WALK_B : WOODIE_IDLE;
    key = strideFrame ? 'woodie_b' : 'woodie_a';
  } else if (heroId === 'barbarian') {
    grid = BARBARIAN_IDLE;
  } else if (heroId === 'knight') {
    grid = KNIGHT_IDLE;
  } else if (heroId === 'rogue') {
    grid = ROGUE_IDLE;
  } else if (heroId === 'mage') {
    grid = MAGE_IDLE;
  }

  const sprite = bakePixelMatrix(key, grid, false);
  const pixelSize = 3.1 * scale;
  const dw = sprite.width * pixelSize;
  const dh = sprite.height * pixelSize;

  const hop = opts.isWalking ? Math.abs(Math.sin(opts.walkPhase)) * 5 * scale : Math.sin(opts.walkPhase * 0.7) * 1.2;
  const lunge = opts.attackAnim > 0 ? Math.sin(opts.attackAnim * Math.PI) * 9 * scale : 0;
  const tilt = opts.isWalking ? Math.sin(opts.walkPhase) * 0.055 : opts.attackAnim * 0.09;

  ctx.save();
  ctx.translate(x + lunge, y);

  // Crisp soft oval ground shadow (matches Cup Heroes screenshots!)
  ctx.fillStyle = 'rgba(20, 18, 24, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * scale, 18 * scale, 5.2 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -hop);
  ctx.rotate(tilt);

  // Crisp pixel-art rendering!
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, -dw / 2, -dh + 4 * scale, dw, dh);

  if (opts.hitFlash > 0.05) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.8, opts.hitFlash * 0.8)})`;
    ctx.fillRect(-dw / 2, -dh, dw, dh + 8);
  }

  ctx.restore();
}

export function drawPixelPrincess(ctx: CanvasRenderingContext2D, x: number, y: number, time: number, scale = 1): void {
  const sprite = bakePixelMatrix('princess', PRINCESS_IDLE, false);
  const pixelSize = 3.05 * scale;
  const dw = sprite.width * pixelSize;
  const dh = sprite.height * pixelSize;
  const bob = Math.sin(time * 3.2) * 1.4;

  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(20, 18, 24, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * scale, 16 * scale, 4.8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -bob);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, -dw / 2, -dh + 4 * scale, dw, dh);
  ctx.restore();
}

export function drawPixelEnemy(
  ctx: CanvasRenderingContext2D,
  kind: EnemyKind,
  x: number,
  y: number,
  opts: PixelDrawOpts,
): void {
  const scale = opts.scale ?? 1;
  const strideFrame = Math.sin(opts.walkPhase) > 0;

  let grid = GOBLIN_IDLE;
  let key: string = kind;
  if (kind === 'goblin') {
    grid = strideFrame ? GOBLIN_WALK_B : GOBLIN_IDLE;
    key = strideFrame ? 'goblin_b' : 'goblin_a';
  } else if (kind === 'skeleton') {
    grid = SKELETON_IDLE;
  } else if (kind === 'orc') {
    grid = ORC_IDLE;
  } else if (kind === 'imp') {
    grid = IMP_IDLE;
  } else if (kind === 'boss_troll') {
    grid = BOSS_TROLL;
  } else if (kind === 'boss_golem') {
    grid = BOSS_GOLEM;
  }

  const sprite = bakePixelMatrix(key, grid, false);
  const pixelSize = (kind === 'boss_troll' || kind === 'boss_golem' ? 3.5 : 3.05) * scale;
  const dw = sprite.width * pixelSize;
  const dh = sprite.height * pixelSize;

  const hop = opts.isWalking ? Math.abs(Math.sin(opts.walkPhase)) * 4.5 * scale : Math.sin(opts.walkPhase * 0.8) * 1.2;
  const lunge = opts.attackAnim > 0 ? -Math.sin(opts.attackAnim * Math.PI) * 10 * scale : 0;

  ctx.save();
  ctx.translate(x + lunge, y);

  // Purple elite glow (just like Cup Heroes screenshot 7!)
  if (opts.eliteAura || kind === 'boss_troll' || kind === 'boss_golem') {
    const aura = ctx.createRadialGradient(0, -dh * 0.45, 4, 0, -dh * 0.45, dw * 0.65);
    aura.addColorStop(0, 'rgba(168, 85, 247, 0.55)');
    aura.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -dh * 0.45, dw * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp dark oval shadow
  ctx.fillStyle = 'rgba(20, 18, 24, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * scale, 17 * scale, 5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -hop);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, -dw / 2, -dh + 4 * scale, dw, dh);

  if (opts.hitFlash > 0.05) {
    ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.7, opts.hitFlash * 0.7)})`;
    ctx.beginPath();
    ctx.arc(0, -dh * 0.5, dw * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Frozen crystal overlay
  if (opts.frozen) {
    ctx.fillStyle = 'rgba(125, 211, 252, 0.42)';
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 2;
    ctx.fillRect(-dw * 0.42, -dh * 0.9, dw * 0.84, dh * 0.88);
    ctx.strokeRect(-dw * 0.42, -dh * 0.9, dw * 0.84, dh * 0.88);
  }

  // Flame burn glow
  if (opts.burning && opts.burning > 0) {
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(dw * 0.25, -dh * 0.75, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(dw * 0.25, -dh * 0.75, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
