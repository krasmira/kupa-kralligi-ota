import { drawBaked } from './filterCache';
import type { HeroId } from './types';

/**
 * SHADOW Series Real Animated Pixel-Art Sprite Sheet Loader & Renderer
 * Integrates:
 *  - The Blind Huntress -> Hero 'woodie' (Orman Avcısı)
 *  - Shadeflit          -> Hero 'rogue'  (Gölge Haydut)
 *  - Hallokin           -> Hero 'mage'   (Gölge Ruh Hallokin)
 *  - Shadowed Wetlands Boss v1.1 -> Major Chapter Boss ('boss_golem')
 *  - Abyssal Gate       -> Runic Dungeon Portal Prop (Chapter 3 & 5!)
 */

const BASE = './assets/Shadow';

type ReadyListener = () => void;

class ShadowAssetBank {
  private images = new Map<string, HTMLImageElement>();
  private listeners: ReadyListener[] = [];

  constructor() {
    // 1. The Blind Huntress (woodie)
    const hBase = `${BASE}/SHADOW Series - The Free Assets/SHADOW Series - The Blind Huntress/Sprite Sheet`;
    this.load('huntress_idle', `${hBase}/1. Idle 48 x 48.png`);
    this.load('huntress_run', `${hBase}/2. Run 48 x 48.png`);
    this.load('huntress_atk', `${hBase}/5. Attack 131 x 56.png`);

    // 2. Shadeflit (rogue)
    const sBase = `${BASE}/SHADOW Series - Shadeflit (Free)`;
    this.load('shadeflit_idle', `${sBase}/idle.png`);
    this.load('shadeflit_run', `${sBase}/run.png`);

    // 3. Hallokin (mage)
    const kBase = `${BASE}/SHADOW Series - Hallokin (free)/png (free)`;
    this.load('hallokin_idle', `${kBase}/idle.png`);
    this.load('hallokin_run', `${kBase}/run.png`);
    this.load('hallokin_atk', `${kBase}/attack-2.png`);

    // 3b. Horned Shadow Berserker (barbarian — matches Shadow / Legacy-Fantasy style!)
    this.load('berserker_idle', `${BASE}/shadow-berserker-idle.png`);
    this.load('berserker_run', `${BASE}/shadow-berserker-run.png`);
    this.load('berserker_atk', `${BASE}/shadow-berserker-attack.png`);

    // 4. The Shadowed Wetlands Boss v1.1 (Major Chapter Boss!)
    const bBase = `${BASE}/SHADOW Series - The Shadowed Wetlands Boss v1.1/Sprite Sheet`;
    this.load('boss_idle', `${bBase}/idle.png`);
    this.load('boss_walk', `${bBase}/walk.png`);
    this.load('boss_atk', `${bBase}/Attack 1.png`);
    this.load('boss_hit', `${bBase}/new/hit.png`);

    // 5. Abyssal Gate prop
    this.load('abyssal_gate', `${BASE}/SHADOW Series - Void Gate/SHADOW Series - Abyssal Gate.png`);

    // 6. Princess Alana (matching Legacy-Fantasy / SHADOW Series pixel-art style!)
    this.load('princess_alana', './assets/princess-alana.png');
  }

  private load(key: string, src: string): void {
    const img = new Image();
    img.src = encodeURI(src);
    img.onload = () => {
      this.images.set(key, img);
      for (const fn of this.listeners) fn();
    };
  }

  get(key: string): HTMLImageElement | null {
    const img = this.images.get(key);
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  onReady(fn: ReadyListener): void {
    this.listeners.push(fn);
  }
}

export const shadowAssets = new ShadowAssetBank();

export interface ShadowDrawOpts {
  walkPhase: number;
  isWalking: boolean;
  attackAnim: number;
  hitFlash: number;
  scale?: number;
  frozen?: boolean;
  burning?: number;
}

interface SheetSpec {
  key: string;
  fw: number;
  fh: number;
  frames: number;
  anchorX: number; // exact center X of character feet inside 1 frame
  anchorY: number; // exact bottom Y of character feet inside 1 frame
  drawScale: number;
  fpsMul: number;
}

function drawAnchoredFrame(
  ctx: CanvasRenderingContext2D,
  sheet: HTMLImageElement,
  spec: SheetSpec,
  frameIdx: number,
  x: number,
  y: number,
  userScale: number,
  flipX: boolean,
  hitFlash: number,
  frozen = false,
): void {
  const s = spec.drawScale * userScale;
  ctx.save();
  ctx.translate(x, y);
  if (flipX) ctx.scale(-1, 1);

  ctx.imageSmoothingEnabled = false;
  if (hitFlash > 0.16) {
    ctx.filter = 'brightness(2.3)';
  } else if (frozen) {
    ctx.filter = 'hue-rotate(175deg) brightness(1.35) saturate(1.6)';
  }

  drawBaked(ctx, 
    sheet,
    frameIdx * spec.fw,
    0,
    spec.fw,
    spec.fh,
    -spec.anchorX * s,
    -spec.anchorY * s,
    spec.fw * s,
    spec.fh * s,
  );
  ctx.restore();
}

/**
 * Draw Real SHADOW Series Animated Heroes:
 *  - woodie -> The Blind Huntress (12f idle, 8f run, 15f sweeping attack!)
 *  - rogue  -> Shadeflit (6f idle, 6f sprint!)
 *  - mage   -> Hallokin (6f idle, 4f run, 7f attack!)
 */
export function drawShadowHero(
  ctx: CanvasRenderingContext2D,
  heroId: HeroId,
  x: number,
  y: number,
  opts: ShadowDrawOpts,
): boolean {
  const scale = opts.scale ?? 1;
  const isAtk = opts.attackAnim > 0.06;

  let spec: SheetSpec | null = null;
  if (heroId === 'woodie') {
    if (isAtk) {
      // Ranged archer shot: use clean forward-facing stance (no leftward melee dash-trail!)
      spec = { key: 'huntress_idle', fw: 48, fh: 48, frames: 12, anchorX: 24, anchorY: 43, drawScale: 1.92, fpsMul: 1.6 };
    } else if (opts.isWalking) {
      spec = { key: 'huntress_run', fw: 48, fh: 48, frames: 8, anchorX: 24, anchorY: 43, drawScale: 1.92, fpsMul: 1.35 };
    } else {
      spec = { key: 'huntress_idle', fw: 48, fh: 48, frames: 12, anchorX: 24, anchorY: 43, drawScale: 1.92, fpsMul: 1.6 };
    }
  } else if (heroId === 'rogue') {
    if (opts.isWalking || isAtk) {
      spec = { key: 'shadeflit_run', fw: 277, fh: 161, frames: 6, anchorX: 62, anchorY: 106, drawScale: 1.85, fpsMul: 1.4 };
    } else {
      spec = { key: 'shadeflit_idle', fw: 277, fh: 161, frames: 6, anchorX: 62, anchorY: 106, drawScale: 1.85, fpsMul: 1.5 };
    }
  } else if (heroId === 'barbarian') {
    if (isAtk) {
      spec = { key: 'berserker_atk', fw: 96, fh: 80, frames: 8, anchorX: 48, anchorY: 66, drawScale: 1.5, fpsMul: 1 };
    } else if (opts.isWalking) {
      spec = { key: 'berserker_run', fw: 80, fh: 80, frames: 8, anchorX: 40, anchorY: 66, drawScale: 1.5, fpsMul: 1.15 };
    } else {
      spec = { key: 'berserker_idle', fw: 64, fh: 80, frames: 4, anchorX: 32, anchorY: 66, drawScale: 1.5, fpsMul: 1.4 };
    }
  } else if (heroId === 'mage') {
    if (isAtk) {
      spec = { key: 'hallokin_atk', fw: 192, fh: 128, frames: 7, anchorX: 57, anchorY: 80, drawScale: 2.55, fpsMul: 1 };
    } else if (opts.isWalking) {
      spec = { key: 'hallokin_run', fw: 192, fh: 128, frames: 4, anchorX: 57, anchorY: 79, drawScale: 2.55, fpsMul: 1.2 };
    } else {
      spec = { key: 'hallokin_idle', fw: 192, fh: 128, frames: 6, anchorX: 57, anchorY: 80, drawScale: 2.55, fpsMul: 1.45 };
    }
  } else {
    return false;
  }

  const sheet = shadowAssets.get(spec.key);
  if (!sheet) return false;

  const frameIdx = isAtk
    ? Math.min(spec.frames - 1, Math.floor((1 - opts.attackAnim) * spec.frames))
    : Math.floor(Math.abs(opts.walkPhase) * spec.fpsMul) % spec.frames;

  const drawX = heroId === 'woodie' && isAtk ? x + Math.sin(opts.attackAnim * Math.PI) * 5 * scale : x;

  // Ground drop shadow
  ctx.save();
  ctx.fillStyle = 'rgba(12, 14, 20, 0.42)';
  ctx.beginPath();
  ctx.ellipse(drawX, y + 2 * scale, 22 * scale, 5.8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawAnchoredFrame(ctx, sheet, spec, frameIdx, drawX, y, scale, false, opts.hitFlash, false);

  // Subtle right-facing arrow-release glint in front of woodie (never to the left!)
  if (heroId === 'woodie' && isAtk && opts.attackAnim > 0.35) {
    ctx.save();
    ctx.globalAlpha = (opts.attackAnim - 0.35) * 1.3;
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 2.5 * scale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(drawX + 18 * scale, y - 34 * scale, 10 * scale, -0.75, 0.75);
    ctx.stroke();
    ctx.restore();
  }
  return true;
}

/**
 * Draw Real SHADOW Series - The Shadowed Wetlands Boss v1.1 (Major Chapter Boss!)
 */
export function drawShadowBoss(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: ShadowDrawOpts,
): boolean {
  const scale = opts.scale ?? 1;
  const isAtk = opts.attackAnim > 0.08;
  const isHit = opts.hitFlash > 0.35;

  let spec: SheetSpec = isHit
    ? { key: 'boss_hit', fw: 247, fh: 87, frames: 1, anchorX: 84, anchorY: 86, drawScale: 1.28, fpsMul: 1 }
    : isAtk
      ? { key: 'boss_atk', fw: 247, fh: 87, frames: 10, anchorX: 109, anchorY: 86, drawScale: 1.18, fpsMul: 1 }
      : opts.isWalking
        ? { key: 'boss_walk', fw: 247, fh: 87, frames: 14, anchorX: 83, anchorY: 86, drawScale: 1.28, fpsMul: 1.6 }
        : { key: 'boss_idle', fw: 247, fh: 87, frames: 14, anchorX: 83, anchorY: 86, drawScale: 1.28, fpsMul: 1.5 };

  const sheet = shadowAssets.get(spec.key);
  if (!sheet) return false;

  const frameIdx = isHit
    ? 0
    : isAtk
      ? Math.min(spec.frames - 1, Math.floor((1 - opts.attackAnim) * spec.frames))
      : Math.floor(Math.abs(opts.walkPhase) * spec.fpsMul) % spec.frames;

  // Lock Shadow Boss torso position across all 10 attack frames so its body never shifts onto the hero!
  if (spec.key === 'boss_atk') {
    const bossAtkAnchors = [109, 109, 98, 100, 100, 100, 115, 128, 118, 109];
    spec = { ...spec, anchorX: bossAtkAnchors[frameIdx] ?? 109 };
  }

  // Menacing dark purple shadow aura beneath the Wetlands Boss!
  ctx.save();
  const aura = ctx.createRadialGradient(x, y - 44 * scale, 6, x, y - 44 * scale, 68 * scale);
  aura.addColorStop(0, 'rgba(139, 92, 246, 0.55)');
  aura.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(x, y - 44 * scale, 68 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(10, 8, 16, 0.48)';
  ctx.beginPath();
  ctx.ellipse(x, y + 3 * scale, 42 * scale, 8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Flip horizontally so the Shadow Boss faces LEFT toward our hero!
  drawAnchoredFrame(ctx, sheet, spec, frameIdx, x, y, scale, true, opts.hitFlash, opts.frozen);
  return true;
}

/** Draw Real SHADOW Series - Abyssal Gate Runic Portal Prop (for Dark Crypt / Dragon Spire!) */
export function drawShadowAbyssalGate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
): boolean {
  const gate = shadowAssets.get('abyssal_gate');
  if (!gate) return false;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  drawBaked(ctx, gate, x, y, w, h);
  ctx.restore();
  return true;
}

/** Draw Princess Alana in sleek SHADOW Series pixel-art style (with cinematic shadow-snare grab!) */
// Nearest-neighbour 4x upscale of the 33x64 pixel-art princess, baked once. Drawing this
// (instead of the raw sprite at a fractional scale) keeps every pixel the same size.
let princessHi: HTMLCanvasElement | null = null;
function getPrincessHi(img: HTMLImageElement): HTMLCanvasElement {
  if (princessHi) return princessHi;
  const k = 4;
  const c = document.createElement('canvas');
  c.width = img.naturalWidth * k;
  c.height = img.naturalHeight * k;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  g.drawImage(img, 0, 0, c.width, c.height);
  princessHi = c;
  return c;
}

/** Head-and-shoulders portrait of Princess Alana for dialogue boxes (crisp pixels). */
export function drawPrincessPortrait(ctx: CanvasRenderingContext2D, w: number, h: number): boolean {
  const img = shadowAssets.get('princess_alana');
  if (!img) return false;
  const hi = getPrincessHi(img);
  const k = hi.width / img.naturalWidth;
  // Source crop (sprite pixels): crown, face, hood and shoulders
  const sx = 0;
  const sy = 0;
  const sw = 26;
  const sh = 26;
  const scale = Math.max(w / sw, h / sh) * 1.02;
  const dw = sw * scale;
  const dh = sh * scale;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(hi, sx * k, sy * k, sw * k, sh * k, (w - dw) / 2 + w * 0.06, h - dh + h * 0.04, dw, dh);
  ctx.restore();
  return true;
}

export function drawShadowPrincess(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  scale = 1,
  panicked = false,
): boolean {
  const img = shadowAssets.get('princess_alana');
  if (!img) return false;
  const hi = getPrincessHi(img);

  // Pixel size on the stage: same chunky pixel density as the heroes
  const px = 1.42 * scale;
  const targetW = img.naturalWidth * px;
  const targetH = img.naturalHeight * px;

  // Calm idle: tiny 1-pixel breathing bob (snapped, no squash / no rotation = no distortion)
  const bob = panicked ? 0 : Math.round((Math.sin(time * 2.4) * 0.5 + 0.5) * 1) * px * 0.5;
  const liftY = panicked ? 12 * scale + Math.sin(time * 5.2) * 3 * scale : 0;
  const shakeX = panicked ? Math.round(Math.sin(time * 22) * 1.2) : 0;

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));

  // Soft ground shadow (shrinks when lifted)
  ctx.fillStyle = panicked ? 'rgba(59, 7, 100, 0.42)' : 'rgba(14, 18, 24, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * scale, (panicked ? 13 : 19) * scale, 5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  if (panicked) {
    const cy = -targetH * 0.5 - liftY;
    const snareGlow = ctx.createRadialGradient(0, cy, 6, 0, cy, 48 * scale);
    snareGlow.addColorStop(0, 'rgba(168, 85, 247, 0.42)');
    snareGlow.addColorStop(1, 'rgba(88, 28, 135, 0)');
    ctx.fillStyle = snareGlow;
    ctx.beginPath();
    ctx.arc(0, cy, 48 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(shakeX, -liftY + bob);
  ctx.imageSmoothingEnabled = true;
  const left = -targetW * 0.45;
  const top = -targetH + 2 * scale;

  // Draw in horizontal strips: head & torso stay still, the lower cloak sways
  // gently like it's catching the wind (offsets grow towards the hem).
  const strips = 16;
  const srcStripH = hi.height / strips;
  const dstStripH = targetH / strips;
  for (let i = 0; i < strips; i++) {
    const t = i / (strips - 1);
    const sway = t < 0.45 ? 0 : (t - 0.45) / 0.55;
    const dx = sway * sway * (panicked ? Math.sin(time * 9 + i * 0.5) * 3.2 : Math.sin(time * 1.8 - i * 0.35) * 1.8) * scale;
    drawBaked(ctx, hi, 0, i * srcStripH, hi.width, srcStripH + 0.5, left + dx, top + i * dstStripH, targetW, dstStripH + 0.6);
  }

  // Sparkle on the crown every few seconds
  const tw = (time * 0.45) % 1;
  if (!panicked && tw < 0.12) {
    const a = 1 - tw / 0.12;
    ctx.fillStyle = `rgba(255, 251, 235, ${a.toFixed(2)})`;
    const cx = left + 11 * px;
    const cy = top + 2 * px;
    ctx.fillRect(cx - 0.75, cy - 4, 1.5, 8);
    ctx.fillRect(cx - 4, cy - 0.75, 8, 1.5);
  }

  // Swirling shadow-snare bands when captured
  if (panicked) {
    const spin = time * 3;
    ctx.lineWidth = 2.6 * scale;
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
    ctx.beginPath();
    ctx.ellipse(0, -targetH * 0.46, 17 * scale, 5 * scale, -0.18 + Math.sin(spin) * 0.08, 0, Math.PI);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(88, 28, 135, 0.9)';
    ctx.lineWidth = 2 * scale;
    ctx.beginPath();
    ctx.ellipse(0, -targetH * 0.34, 19 * scale, 5.5 * scale, 0.14 - Math.sin(spin) * 0.08, 0, Math.PI);
    ctx.stroke();

    const popY = -targetH - 12 * scale + Math.sin(time * 9) * 2;
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#141218';
    ctx.lineWidth = 2.5;
    ctx.font = `900 ${Math.round(16 * scale)}px "Baloo 2", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeText('!', 0, popY);
    ctx.fillText('!', 0, popY);
  }
  ctx.restore();
  return true;
}
