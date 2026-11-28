import type { EnemyKind, HeroId } from './types';

export interface SpriteEntry {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}

type RecolorMode = 'none' | 'shadow_rogue' | 'frost_mage';

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = l - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (hn < 60) [r1, g1, b1] = [c, x, 0];
  else if (hn < 120) [r1, g1, b1] = [x, c, 0];
  else if (hn < 180) [r1, g1, b1] = [0, c, x];
  else if (hn < 240) [r1, g1, b1] = [0, x, c];
  else if (hn < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return [Math.round((r1 + m) * 255), Math.round((g1 + m) * 255), Math.round((b1 + m) * 255)];
}

class SpriteBank {
  private sprites = new Map<string, SpriteEntry>();
  private backgrounds = new Map<string, HTMLImageElement>();
  private listeners: Array<() => void> = [];

  onSpriteReady(cb: () => void): void {
    this.listeners.push(cb);
  }

  constructor() {
    this.loadBackground('forest', './assets/stage-forest.jpg');
    this.loadChromaSprite('woodie', './assets/sprite-woodie.jpg', 'none');
    this.loadChromaSprite('barbarian', './assets/sprite-barbarian.jpg', 'none');
    this.loadChromaSprite('knight', './assets/sprite-knight.jpg', 'none');
    // Selective clothing/armor-only 3D studio recolors (keeps natural warm skin tones untouched!)
    this.loadChromaSprite('rogue', './assets/sprite-woodie.jpg', 'shadow_rogue');
    this.loadChromaSprite('mage', './assets/sprite-knight.jpg', 'frost_mage');

    this.loadChromaSprite('goblin', './assets/sprite-goblin.jpg', 'none');
    this.loadChromaSprite('skeleton', './assets/sprite-skeleton.jpg', 'none');
    this.loadChromaSprite('orc', './assets/sprite-orc.jpg', 'none');
  }

  private loadBackground(key: string, src: string): void {
    const img = new Image();
    img.src = src;
    this.backgrounds.set(key, img);
  }

  /**
   * Removes solid #FF00FF magenta background with smooth anti-aliased edge feathering,
   * optionally applies selective clothing-only 3D palette recoloring (preserving skin tones!),
   * and crops tightly to the character's feet & silhouette!
   */
  private loadChromaSprite(key: string, src: string, recolor: RecolorMode): void {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const off = document.createElement('canvas');
      off.width = w;
      off.height = h;
      const ctx = off.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, w, h);
      const d = imageData.data;

      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          let r = d[i];
          let g = d[i + 1];
          let b = d[i + 2];

          const minRB = Math.min(r, b);
          const magentaExcess = minRB - g;

          if (magentaExcess > 70 && r > 135 && b > 135) {
            d[i + 3] = 0;
            continue;
          } else if (magentaExcess > 22 && r > 100 && b > 100) {
            const t = (magentaExcess - 22) / 48;
            d[i + 3] = Math.max(0, Math.min(255, Math.round(255 * (1 - t))));
            r = Math.min(r, Math.round(g + (r - g) * 0.35));
            b = Math.min(b, Math.round(g + (b - g) * 0.35));
          }

          // Selective clothing/armor recoloring (preserves natural peach skin tones!)
          if (recolor === 'shadow_rogue') {
            const [hue, sat, lum] = rgbToHsl(r, g, b);
            // Green hood & tunic -> Sleek Dark Shadow Purple!
            if (hue >= 68 && hue <= 165 && sat > 0.22) {
              [r, g, b] = hslToRgb(272, Math.min(0.72, sat * 0.95), lum * 0.74);
            } else if ((hue <= 14 || hue >= 342) && sat > 0.42 && lum < 0.62) {
              // Red feather -> Vibrant Violet-Cyan glow
              [r, g, b] = hslToRgb(295, 0.82, Math.min(0.68, lum * 1.15));
            }
          } else if (recolor === 'frost_mage') {
            const [hue, sat, lum] = rgbToHsl(r, g, b);
            // Red helmet crest plume -> Radiant Ice Cyan!
            if ((hue <= 16 || hue >= 340) && sat > 0.36 && lum < 0.66) {
              [r, g, b] = hslToRgb(192, 0.88, Math.min(0.76, lum * 1.28));
            } else if (hue >= 195 && hue <= 255 && sat > 0.25) {
              // Royal blue tabard & shield -> Glacial Sapphire Frost!
              [r, g, b] = hslToRgb(196, Math.min(0.9, sat * 1.15), Math.min(0.74, lum * 1.18));
            } else if (sat < 0.14 && lum > 0.35 && lum < 0.9) {
              // Silver armor -> Cool Frost-Tinted Ice Steel!
              [r, g, b] = hslToRgb(202, 0.28, Math.min(0.92, lum * 1.04));
            }
          }

          d[i] = r;
          d[i + 1] = g;
          d[i + 2] = b;

          if (d[i + 3] > 20) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);

      if (maxX > minX && maxY > minY) {
        const cw = maxX - minX + 1;
        const ch = maxY - minY + 1;
        const cropped = document.createElement('canvas');
        cropped.width = cw;
        cropped.height = ch;
        const cctx = cropped.getContext('2d');
        if (cctx) {
          cctx.drawImage(off, minX, minY, cw, ch, 0, 0, cw, ch);
          this.sprites.set(key, { canvas: cropped, width: cw, height: ch });
          for (const cb of this.listeners) cb();
        }
      }
    };
    img.src = src;
  }

  getBackground(key: string): HTMLImageElement | null {
    const img = this.backgrounds.get(key);
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  getHeroSprite(heroId: HeroId): SpriteEntry | null {
    return this.sprites.get(heroId) ?? null;
  }

  getEnemySprite(kind: EnemyKind): SpriteEntry | null {
    if (kind === 'goblin' || kind === 'imp') return this.sprites.get('goblin') ?? null;
    if (kind === 'skeleton') return this.sprites.get('skeleton') ?? null;
    return this.sprites.get('orc') ?? null;
  }
}

export const spriteBank = new SpriteBank();
