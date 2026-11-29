import { drawFlags } from './drawFlags';
import { drawBaked } from './filterCache';
import type { CharacterDrawOpts } from './characters';

/**
 * TinyRPG "Battle Sprites" monsters (Living Pack 1 + Monster Pack) — 12 brand-new,
 * hand-drawn enemies so the bestiary isn't just recoloured copies of the same mobs.
 * Every sheet is a single-row idle loop that already faces left (toward the hero).
 */
const BASE = './assets/Legacy Collection/Legacy Collection/Assets/TinyRPG/Characters/Battle Sprites';

export type MonsterArt =
  | 'frog'
  | 'mummy'
  | 'twinOgre'
  | 'slime'
  | 'sorcerer'
  | 'centaur'
  | 'redDemon'
  | 'fireHaunt'
  | 'leaper'
  | 'treant'
  | 'vampire'
  | 'witch';

interface ArtSpec {
  src: string;
  frames: number;
  frameW: number;
  frameH: number;
  /** Lowest opaque row (feet / baked shadow) inside the frame. */
  footY: number;
  /** Highest opaque row inside the frame. */
  topY: number;
  /** Horizontal centre of the figure inside the frame. */
  cx: number;
  /** Visible height in game units at scale 1. */
  h: number;
  speed: number;
  /** Sheet already contains a ground shadow. */
  bakedShadow: boolean;
}

const ART: Record<MonsterArt, ArtSpec> = {
  frog: { src: `${BASE}/Living Pack 1/Frog/Frog-sheet.png`, frames: 6, frameW: 63, frameH: 68, footY: 67, topY: 3, cx: 32, h: 58, speed: 1.2, bakedShadow: false },
  mummy: { src: `${BASE}/Living Pack 1/Mummy/Mummy-sheet.png`, frames: 6, frameW: 69, frameH: 83, footY: 79, topY: 10, cx: 36, h: 66, speed: 1.1, bakedShadow: false },
  twinOgre: { src: `${BASE}/Living Pack 1/Ogre/Ogre-sheet.png`, frames: 5, frameW: 128, frameH: 128, footY: 126, topY: 5, cx: 60, h: 92, speed: 0.9, bakedShadow: true },
  slime: { src: `${BASE}/Living Pack 1/Slime/slime-sheet.png`, frames: 4, frameW: 118, frameH: 79, footY: 76, topY: 17, cx: 59, h: 46, speed: 1.1, bakedShadow: false },
  sorcerer: { src: `${BASE}/Living Pack 1/Wizard/wizard-sheet.png`, frames: 6, frameW: 95, frameH: 133, footY: 130, topY: 12, cx: 47, h: 76, speed: 1.1, bakedShadow: true },
  centaur: { src: `${BASE}/Monster Pack Files/spritesheets/centaur.png`, frames: 4, frameW: 112, frameH: 144, footY: 143, topY: 29, cx: 52, h: 82, speed: 1.0, bakedShadow: false },
  redDemon: { src: `${BASE}/Monster Pack Files/spritesheets/demon-sheet.png`, frames: 5, frameW: 112, frameH: 153, footY: 150, topY: 6, cx: 57, h: 92, speed: 1.0, bakedShadow: true },
  fireHaunt: { src: `${BASE}/Monster Pack Files/spritesheets/Fire-haunt.png`, frames: 5, frameW: 112, frameH: 128, footY: 117, topY: 10, cx: 55, h: 76, speed: 1.1, bakedShadow: true },
  leaper: { src: `${BASE}/Monster Pack Files/spritesheets/Jumping-Demon.png`, frames: 6, frameW: 101, frameH: 98, footY: 88, topY: 1, cx: 48, h: 70, speed: 1.0, bakedShadow: true },
  treant: { src: `${BASE}/Monster Pack Files/spritesheets/Treant.png`, frames: 4, frameW: 80, frameH: 84, footY: 84, topY: 1, cx: 40, h: 70, speed: 0.9, bakedShadow: false },
  vampire: { src: `${BASE}/Monster Pack Files/spritesheets/vampire.png`, frames: 4, frameW: 121, frameH: 110, footY: 104, topY: 5, cx: 60, h: 80, speed: 1.0, bakedShadow: true },
  witch: { src: `${BASE}/Monster Pack Files/spritesheets/witch.png`, frames: 5, frameW: 55, frameH: 93, footY: 91, topY: 8, cx: 29, h: 64, speed: 1.2, bakedShadow: true },
};

const images = new Map<MonsterArt, HTMLImageElement>();
function getSheet(art: MonsterArt): HTMLImageElement | null {
  let img = images.get(art);
  if (!img) {
    if (typeof Image === 'undefined') return null;
    img = new Image();
    img.src = encodeURI(ART[art].src);
    images.set(art, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/** Start loading every sheet up front so the first wave never pops in. */
export function preloadMonsterArt(): void {
  (Object.keys(ART) as MonsterArt[]).forEach((a) => getSheet(a));
}

export function isMonsterArt(v: string | undefined): v is MonsterArt {
  return !!v && v in ART;
}

/** Visible height in game units (for HP bar placement). */
export function monsterArtHeight(art: MonsterArt): number {
  return ART[art].h;
}

export function drawMonsterArt(
  ctx: CanvasRenderingContext2D,
  art: MonsterArt,
  x: number,
  y: number,
  opts: CharacterDrawOpts,
  facingRight = false,
): boolean {
  const spec = ART[art];
  const sheet = getSheet(art);
  if (!sheet) return false;
  const scale = opts.scale ?? 1;
  const k = (spec.h / (spec.footY - spec.topY)) * scale;
  const dw = spec.frameW * k;
  const dh = spec.frameH * k;
  // These sheets are idle loops: play them at a calm, fixed ~7 fps on the real clock
  // (not on walk/attack phases, which spin far too fast when sped up)
  const now = typeof performance !== 'undefined' ? performance.now() / 1000 : 0;
  const frame = Math.floor(now * 7 * spec.speed + x * 0.013) % spec.frames;
  const lunge = (opts.attackAnim > 0 ? Math.sin(opts.attackAnim * Math.PI) * 14 * scale : 0) * (facingRight ? 1 : -1);
  // Gentle bob while walking so idle loops still read as movement
  const bob = opts.isWalking ? -Math.abs(Math.sin(now * 5.5)) * 2.5 * scale : 0;

  ctx.save();
  ctx.translate(x + lunge, y + bob);

  if (opts.eliteAura) {
    const ah = spec.h * scale;
    const aura = ctx.createRadialGradient(0, -ah * 0.45, 6, 0, -ah * 0.45, ah * 0.62);
    aura.addColorStop(0, 'rgba(168, 85, 247, 0.42)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -ah * 0.45, ah * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }
  if (!spec.bakedShadow) {
    ctx.fillStyle = 'rgba(10, 14, 22, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 1 * scale, spec.h * 0.3 * scale, 5 * scale, 0, 0, Math.PI * 2);
    if (!drawFlags.noShadow) ctx.fill();
  }

  ctx.imageSmoothingEnabled = false;
  if (opts.hitFlash > 0.18) ctx.filter = 'brightness(2.2)';
  else if (opts.frozen) ctx.filter = 'hue-rotate(175deg) brightness(1.35) saturate(1.6)';
  if (facingRight) ctx.scale(-1, 1);
  drawBaked(ctx, sheet, frame * spec.frameW, 0, spec.frameW, spec.frameH, -spec.cx * k, -spec.footY * k + 2 * scale, dw, dh);
  ctx.filter = 'none';

  if (opts.burning && opts.burning > 0) {
    const fy = -spec.h * 0.6 * scale;
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(spec.h * 0.18 * scale, fy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(spec.h * 0.18 * scale, fy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return true;
}
