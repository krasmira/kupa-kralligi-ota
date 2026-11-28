/**
 * PixelFX (patch-gg/pixelfx) Real Sprite-Sheet VFX Manager & Renderer
 * Plays exported 30fps pixel-art combat VFX (slashes, hit sparks, crits, frost novas,
 * explosions, heals, death poofs) and looping biome map props (campfire, ice crystal,
 * roaring fire brazier, spirit flame) with zero runtime CPU simulation cost!
 */

export type PixelFxId =
  | 'sword-slash'
  | 'claw-swipe'
  | 'hit-spark'
  | 'crit-hit'
  | 'frost-nova'
  | 'small-explosion'
  | 'heal'
  | 'poof'
  | 'brazier'
  | 'spirit-flame'
  | 'campfire'
  | 'ice-crystal';

interface FxSheetMeta {
  fw: number;
  fh: number;
  frames: number;
  cols: number;
  fps: number;
  loop: boolean;
  px: number;
  py: number;
}

const FX_META: Record<PixelFxId, FxSheetMeta> = {
  brazier: { fw: 112, fh: 148, frames: 90, cols: 11, fps: 30, loop: true, px: 56, py: 136 },
  campfire: { fw: 128, fh: 128, frames: 90, cols: 10, fps: 30, loop: true, px: 64, py: 112 },
  'claw-swipe': { fw: 128, fh: 96, frames: 28, cols: 5, fps: 30, loop: false, px: 36, py: 84 },
  'crit-hit': { fw: 216, fh: 136, frames: 28, cols: 5, fps: 30, loop: false, px: 84, py: 106 },
  'frost-nova': { fw: 288, fh: 192, frames: 103, cols: 9, fps: 30, loop: false, px: 144, py: 150 },
  heal: { fw: 80, fh: 104, frames: 58, cols: 9, fps: 30, loop: false, px: 40, py: 92 },
  'hit-spark': { fw: 136, fh: 80, frames: 16, cols: 4, fps: 30, loop: false, px: 44, py: 64 },
  'ice-crystal': { fw: 96, fh: 100, frames: 90, cols: 10, fps: 30, loop: true, px: 48, py: 92 },
  poof: { fw: 112, fh: 92, frames: 49, cols: 7, fps: 30, loop: false, px: 56, py: 80 },
  'small-explosion': { fw: 300, fh: 240, frames: 163, cols: 12, fps: 30, loop: false, px: 150, py: 196 },
  'spirit-flame': { fw: 80, fh: 124, frames: 90, cols: 12, fps: 30, loop: true, px: 40, py: 94 },
  'sword-slash': { fw: 136, fh: 104, frames: 24, cols: 5, fps: 30, loop: false, px: 44, py: 92 },
};

interface ActivePixelFx {
  id: PixelFxId;
  x: number;
  y: number;
  age: number;
  scale: number;
  flipX: boolean;
  speed: number;
}

class PixelFxManager {
  private images = new Map<PixelFxId, HTMLImageElement>();
  private active: ActivePixelFx[] = [];

  constructor() {
    for (const id of Object.keys(FX_META) as PixelFxId[]) {
      const img = new Image();
      img.src = `./assets/pixelfx/${id}.png`;
      img.onload = () => {
        this.images.set(id, img);
      };
    }
  }

  private get(id: PixelFxId): HTMLImageElement | null {
    const img = this.images.get(id);
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  /** Spawn a one-shot PixelFX combat animation at arena coordinates (x, y) */
  spawn(
    id: PixelFxId,
    x: number,
    y: number,
    opts?: { scale?: number; flipX?: boolean; speed?: number },
  ): void {
    if (this.active.length > 28) {
      this.active.shift();
    }
    this.active.push({
      id,
      x,
      y,
      age: 0,
      scale: opts?.scale ?? 1,
      flipX: opts?.flipX ?? false,
      speed: opts?.speed ?? 1.15,
    });
  }

  clear(): void {
    this.active = [];
  }

  update(dt: number): void {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const fx = this.active[i];
      const meta = FX_META[fx.id];
      fx.age += dt * fx.speed;
      if (fx.age * meta.fps >= meta.frames) {
        this.active.splice(i, 1);
      }
    }
  }

  private drawFrame(
    ctx: CanvasRenderingContext2D,
    id: PixelFxId,
    frameIdx: number,
    x: number,
    y: number,
    scale: number,
    flipX: boolean,
  ): boolean {
    const img = this.get(id);
    if (!img) return false;
    const m = FX_META[id];
    const idx = Math.max(0, Math.min(m.frames - 1, frameIdx));
    const col = idx % m.cols;
    const row = Math.floor(idx / m.cols);
    const sx = col * m.fw;
    const sy = row * m.fh;

    ctx.save();
    ctx.translate(x, y);
    if (flipX) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      img,
      sx,
      sy,
      m.fw,
      m.fh,
      -m.px * scale,
      -m.py * scale,
      m.fw * scale,
      m.fh * scale,
    );
    ctx.restore();
    return true;
  }

  /** Render all active one-shot combat PixelFX animations */
  drawActive(ctx: CanvasRenderingContext2D): void {
    for (const fx of this.active) {
      const m = FX_META[fx.id];
      const frameIdx = Math.floor(fx.age * m.fps);
      this.drawFrame(ctx, fx.id, frameIdx, fx.x, fx.y, fx.scale, fx.flipX);
    }
  }

  /** Render a looping environmental PixelFX prop (campfire, brazier, spirit-flame, ice-crystal) */
  drawLoop(
    ctx: CanvasRenderingContext2D,
    id: PixelFxId,
    x: number,
    y: number,
    timeSec: number,
    scale = 0.65,
    phaseOffset = 0,
  ): boolean {
    const m = FX_META[id];
    const frameIdx = Math.floor(((timeSec + phaseOffset) * m.fps) % m.frames + m.frames) % m.frames;
    return this.drawFrame(ctx, id, frameIdx, x, y, scale, false);
  }
}

export const pixelFx = new PixelFxManager();
