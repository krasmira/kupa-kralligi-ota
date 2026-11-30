/** Baby Ice Dragon pet: a hand-made chunky pixel sprite so it matches the game's pixel art. */
const BODY = [
  '..............H...H.....',
  '.............KHK.KHK....',
  '.............KBBKBBK....',
  '............KBBBBBBBK...',
  '...........KBBLLBBYYK...',
  '...........KBLLBBBYPK...',
  '..........KBBBBBBBBBBBBK',
  'C.......C.KBBBBBBBDDDKK.',
  'KC....C.KKBBBBBKKKKKK...',
  '.KBK.C.KBBWWWBBK........',
  '..KBKKBBBWWWWBBBK.......',
  '...KBBBBBWWWWBBBK.......',
  '....KBBBBWWWWBBK........',
  '.....KKBBBWWBBDK........',
  '......KDBKKKKDBK........',
  '......KDDK..KDDK........',
  '......KKKK..KKKK........',
];
const WING_UP = [
  '........................',
  '....KK..................',
  '...KIIK.................',
  '..KIIIIK................',
  '..KIIDIIK...............',
  '...KIIDIIK..............',
  '....KIIIIIK.............',
  '.....KKIIIK.............',
  '.......KKKK.............',
];
const WING_DOWN = [
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '..KKKK..................',
  '.KIIIIKKK...............',
  'KIIDIIDIIK..............',
  '.KKIIKIIKK..............',
  '...KK.KK................',
];
const PAL: Record<string, string> = {
  K: '#1b2547', B: '#6cb6ee', L: '#b4e2ff', D: '#3a78c2', W: '#e9f7ff',
  Y: '#ffffff', P: '#0f1b36', H: '#e2ecf7', C: '#8ff3ff', I: '#4f8fd8',
};
const W = 24, Hh = 17;
const cache: HTMLCanvasElement[] = [];
function frame(i: number): HTMLCanvasElement {
  if (cache[i]) return cache[i];
  const c = document.createElement('canvas');
  c.width = W; c.height = Hh;
  const g = c.getContext('2d')!;
  const paint = (rows: string[]) => rows.forEach((r, y) => [...r].forEach((ch, x) => {
    const col = PAL[ch]; if (!col) return; g.fillStyle = col; g.fillRect(x, y, 1, 1);
  }));
  paint(i === 0 ? WING_UP : WING_DOWN);
  paint(BODY);
  cache[i] = c;
  return c;
}
/** Draws the baby dragon facing right; (x, y) = bottom centre; px = size of one sprite pixel. */
export function drawBabyDragon(ctx: CanvasRenderingContext2D, x: number, y: number, px: number, time: number): void {
  const f = frame(Math.sin(time * 9) > 0 ? 0 : 1);
  const p = Math.max(1, px);
  ctx.save();
  // soft frost glow
  const gr = ctx.createRadialGradient(x, y - Hh * p * 0.5, 1, x, y - Hh * p * 0.5, W * p * 0.7);
  gr.addColorStop(0, 'rgba(160,225,255,0.35)'); gr.addColorStop(1, 'rgba(160,225,255,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(x - W * p, y - Hh * p * 1.5, W * p * 2, Hh * p * 2);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(f, Math.round(x - (W * p) / 2), Math.round(y - Hh * p), W * p, Hh * p);
  ctx.restore();
}
