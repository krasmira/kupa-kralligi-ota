/**
 * Performance: CSS canvas filters (ctx.filter) are re-evaluated on every
 * drawImage call, which is very slow on Android WebView. Colour filters like
 * hue-rotate / brightness / saturate / sepia / contrast are per-pixel, so we
 * bake them once into an offscreen canvas and reuse that bitmap every frame.
 */
type Src = HTMLImageElement | HTMLCanvasElement;

const cache = new WeakMap<Src, Map<string, HTMLCanvasElement>>();
let supported: boolean | null = null;

function filterSupported(): boolean {
  if (supported !== null) return supported;
  try {
    const c = document.createElement('canvas').getContext('2d');
    supported = !!c && 'filter' in c;
  } catch {
    supported = false;
  }
  return supported;
}

export function filtered<T extends Src>(img: T, filter: string | undefined | null): T | HTMLCanvasElement {
  if (!filter || filter === 'none' || !filterSupported()) return img;
  const w = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
  const h = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
  if (!w || !h) return img;
  let byFilter = cache.get(img);
  if (!byFilter) {
    byFilter = new Map();
    cache.set(img, byFilter);
  }
  const hit = byFilter.get(filter);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const cx = c.getContext('2d');
  if (!cx) return img;
  cx.filter = filter;
  cx.drawImage(img, 0, 0);
  byFilter.set(filter, c);
  return c;
}

/**
 * Drop-in replacement for ctx.drawImage: if a ctx.filter is active, draws a
 * pre-baked filtered copy of the image instead (filter switched off during the
 * blit) so the expensive filter pass only ever runs once per image+filter.
 */
// Baking a big layer can take 50–300 ms on a phone. Doing several in the same
// frame (first frame of a new map) froze the screen, so cache misses are
// queued and baked one at a time in idle time; until then we draw with the
// live filter (slower, but no stall).
const pending = new Set<string>();
const queue: Array<() => void> = [];
let pumping = false;
const ric: (cb: () => void) => void =
  typeof window !== 'undefined' && 'requestIdleCallback' in window
    ? (cb) => (window as unknown as { requestIdleCallback: (c: () => void, o?: { timeout: number }) => void }).requestIdleCallback(cb, { timeout: 400 })
    : (cb) => setTimeout(cb, 60);

function pump(): void {
  if (pumping) return;
  pumping = true;
  ric(() => {
    pumping = false;
    const job = queue.shift();
    if (job) job();
    if (queue.length > 0) pump();
  });
}

let pendingIds = 0;
const srcIds = new WeakMap<object, number>();
function srcId(o: object): number {
  let id = srcIds.get(o);
  if (id === undefined) {
    id = ++pendingIds;
    srcIds.set(o, id);
  }
  return id;
}

function getBakedOrSchedule(img: HTMLImageElement | HTMLCanvasElement, f: string): HTMLCanvasElement | null {
  const hit = cache.get(img)?.get(f);
  if (hit) return hit;
  const key = `${srcId(img)}|${f}`;
  if (!pending.has(key)) {
    pending.add(key);
    queue.push(() => {
      filtered(img, f);
      pending.delete(key);
    });
    pump();
  }
  return null;
}

let extraTint = '';
/** Colour tint applied on top of every drawBaked call until cleared (enemy species variants). */
export function setExtraTint(t: string | null | undefined): void {
  extraTint = t ?? '';
}

export function drawBaked(ctx: CanvasRenderingContext2D, img: CanvasImageSource, ...a: number[]): void {
  const own = ctx.filter;
  const f = extraTint ? (own && own !== 'none' ? `${extraTint} ${own}` : extraTint) : own;
  if (
    f &&
    f !== 'none' &&
    (img instanceof HTMLImageElement || img instanceof HTMLCanvasElement) &&
    filterSupported()
  ) {
    const baked = getBakedOrSchedule(img, f);
    if (baked) {
      ctx.filter = 'none';
      (ctx.drawImage as (...args: unknown[]) => void).apply(ctx, [baked, ...a]);
      ctx.filter = own;
      return;
    }
  }
  if (f !== own) {
    ctx.filter = f;
    (ctx.drawImage as (...args: unknown[]) => void).apply(ctx, [img, ...a]);
    ctx.filter = own;
    return;
  }
  (ctx.drawImage as (...args: unknown[]) => void).apply(ctx, [img, ...a]);
}
