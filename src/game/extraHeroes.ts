import { drawBaked } from './filterCache';
import { drawMonsterArt, monsterArtHeight } from './monsters';
import type { CharacterDrawOpts } from './characters';
import type { HeroId } from './types';

/**
 * Gothicvania heroes 9..12 (sprites already shipped in public/assets):
 *  - reaper    -> Characters/death          (Ölüm Meleği)
 *  - toad      -> Characters/mutant-toad    (Zehir Kurbağası)
 *  - nightmare -> Characters/Nightmare-Files (Kabus Atı)
 *  - dancer    -> Characters/Dancing Girl Files (Rüzgar Dansçısı)
 */

const CHAR_BASE = './assets/Legacy Collection/Legacy Collection/Assets/Gothicvania/Characters';

type Listener = () => void;

class ExtraHeroAssets {
  private images = new Map<string, HTMLImageElement>();
  private listeners: Listener[] = [];

  constructor() {
    this.load('reaper_walk', `${CHAR_BASE}/death/Spritesheets/death-walk.png`);
    this.load('reaper_lamp', `${CHAR_BASE}/death/Spritesheets/death-lamp-walk.png`);

    this.load('toad_idle', `${CHAR_BASE}/mutant-toad/Spritesheets/mutant-toad-idle.png`);
    this.load('toad_jump', `${CHAR_BASE}/mutant-toad/Spritesheets/mutant-toad-jump.png`);
    this.load('toad_atk', `${CHAR_BASE}/mutant-toad/Spritesheets/mutant-toad-attack.png`);

    this.load('nm_idle', `${CHAR_BASE}/Nightmare-Files/Spritesheets/idle.png`);
    this.load('nm_run', `${CHAR_BASE}/Nightmare-Files/Spritesheets/run.png`);

    this.load('dancer_idle', `${CHAR_BASE}/Dancing Girl Files/spritesheets/hips.png`);
    this.load('dancer_run', `${CHAR_BASE}/Dancing Girl Files/spritesheets/skip.png`);
    this.load('dancer_atk', `${CHAR_BASE}/Dancing Girl Files/spritesheets/snap.png`);
  }

  private load(key: string, src: string): void {
    if (typeof Image === 'undefined') return;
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

  onReady(fn: Listener): void {
    this.listeners.push(fn);
  }
}

export const extraHeroAssets = new ExtraHeroAssets();

export const EXTRA_HERO_IDS: HeroId[] = ['reaper', 'toad', 'nightmare', 'dancer', 'sorcerer', 'witch'];

interface SheetSpec {
  key: string;
  frameW: number;
  frameH: number;
  frames: number;
  speed: number;
  isAttack: boolean;
}

function pickSheet(heroId: HeroId, opts: CharacterDrawOpts): { spec: SheetSpec; drawScale: number; flip: boolean; xNudge: number } | null {
  const attacking = opts.attackAnim > 0.05;
  const walking = opts.isWalking;
  switch (heroId) {
    case 'reaper':
      return {
        spec: attacking
          ? { key: 'reaper_lamp', frameW: 32, frameH: 48, frames: 6, speed: 0, isAttack: true }
          : walking
            ? { key: 'reaper_walk', frameW: 32, frameH: 48, frames: 6, speed: 1.4, isAttack: false }
            : { key: 'reaper_lamp', frameW: 32, frameH: 48, frames: 6, speed: 0.8, isAttack: false },
        drawScale: 2.05,
        flip: false,
        xNudge: 0,
      };
    case 'toad':
      return {
        spec: attacking
          ? { key: 'toad_atk', frameW: 80, frameH: 64, frames: 3, speed: 0, isAttack: true }
          : walking
            ? { key: 'toad_jump', frameW: 80, frameH: 64, frames: 4, speed: 1.3, isAttack: false }
            : { key: 'toad_idle', frameW: 80, frameH: 64, frames: 4, speed: 1.0, isAttack: false },
        drawScale: 1.32,
        flip: false,
        xNudge: -6,
      };
    case 'nightmare':
      // Sprite sheet faces left: flip so the steed charges toward enemies on the right.
      return {
        spec: attacking
          ? { key: 'nm_run', frameW: 160, frameH: 96, frames: 3, speed: 0, isAttack: true }
          : walking
            ? { key: 'nm_run', frameW: 160, frameH: 96, frames: 3, speed: 1.5, isAttack: false }
            : { key: 'nm_idle', frameW: 160, frameH: 96, frames: 4, speed: 1.0, isAttack: false },
        drawScale: 0.92,
        flip: true,
        xNudge: 0,
      };
    case 'dancer':
      return {
        spec: attacking
          ? { key: 'dancer_atk', frameW: 39, frameH: 53, frames: 8, speed: 0, isAttack: true }
          : walking
            ? { key: 'dancer_run', frameW: 39, frameH: 53, frames: 8, speed: 1.5, isAttack: false }
            : { key: 'dancer_idle', frameW: 39, frameH: 53, frames: 8, speed: 1.0, isAttack: false },
        drawScale: 1.82,
        // The skip (run) sheet faces left — mirror it so she dances toward the enemies.
        flip: walking && !attacking,
        xNudge: 0,
      };
    default:
      return null;
  }
}

/** Returns false for heroes it does not own or while sheets are still loading. */
export function drawExtraHero(
  ctx: CanvasRenderingContext2D,
  heroId: HeroId,
  x: number,
  y: number,
  opts: CharacterDrawOpts,
): boolean {
  // TinyRPG battle-sprite heroes (mirrored to face the enemies)
  if (heroId === 'sorcerer' || heroId === 'witch') {
    const art = heroId === 'sorcerer' ? 'sorcerer' : 'witch';
    const s = (opts.scale ?? 1) * (74 / monsterArtHeight(art));
    if (opts.attackAnim > 0.05) {
      const glow = ctx.createRadialGradient(x + 14 * s, y - 40 * s, 2, x + 14 * s, y - 40 * s, 34 * s);
      glow.addColorStop(0, heroId === 'sorcerer' ? 'rgba(253, 224, 71, 0.6)' : 'rgba(251, 146, 60, 0.6)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x + 14 * s, y - 40 * s, 34 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return drawMonsterArt(ctx, art, x, y, { ...opts, scale: s, eliteAura: false }, true);
  }
  const pick = pickSheet(heroId, opts);
  if (!pick) return false;
  const { spec } = pick;
  const sheet = extraHeroAssets.get(spec.key);
  if (!sheet) return false;

  const scale = opts.scale ?? 1;
  const drawScale = pick.drawScale * scale;
  const dw = spec.frameW * drawScale;
  const dh = spec.frameH * drawScale;

  let frameIdx: number;
  if (spec.isAttack) {
    frameIdx = Math.min(spec.frames - 1, Math.floor((1 - opts.attackAnim) * spec.frames));
  } else {
    frameIdx = Math.floor(Math.abs(opts.walkPhase) * spec.speed) % spec.frames;
  }

  const lunge = opts.attackAnim > 0.05 ? Math.sin(opts.attackAnim * Math.PI) * 10 * scale : 0;

  ctx.save();
  ctx.translate(x + lunge, y);

  ctx.fillStyle = 'rgba(10, 14, 22, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * scale, (heroId === 'nightmare' ? 34 : 22) * scale, 6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Signature glow while casting (reaper lantern, dancer wind snap)
  if (opts.attackAnim > 0.05 && (heroId === 'reaper' || heroId === 'dancer')) {
    const glowColor = heroId === 'reaper' ? 'rgba(251, 146, 60, 0.55)' : 'rgba(125, 211, 252, 0.5)';
    const g = ctx.createRadialGradient(0, -dh * 0.5, 2, 0, -dh * 0.5, dw * 0.9);
    g.addColorStop(0, glowColor);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -dh * 0.5, dw * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.imageSmoothingEnabled = false;
  if (opts.hitFlash > 0.15) ctx.filter = 'brightness(2.2)';
  if (pick.flip) ctx.scale(-1, 1);
  drawBaked(ctx, sheet, frameIdx * spec.frameW, 0, spec.frameW, spec.frameH, -dw / 2 + pick.xNudge * scale, -dh + 2 * scale, dw, dh);
  ctx.restore();
  return true;
}
