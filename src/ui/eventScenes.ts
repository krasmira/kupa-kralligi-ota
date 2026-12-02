/**
 * Little animated pixel scenes for wave events (rockfall, swamp, altar, ice crack).
 * Same 186×138 stage as the bridge trap, with the player's own hero acting it out.
 * state: 'closed' = waiting for the choice · 'success' / 'fail' = outcome, p = 0..1 progress.
 */
import { drawFullBodyHero } from '../game/characters';
import type { HeroId } from '../game/types';
import { GROUND_Y } from '../game/types';
import { drawLegacyForestMap } from '../game/legacyAssets';
import { drawBiomeGround } from '../game/ground';
import { getSeasonBiome } from '../game/data';

let sceneChapter = 1;
/** Scenes are painted on the real biome of the chapter being played. */
export function setSceneChapter(ch: number): void {
  sceneChapter = Math.max(1, Math.floor(ch) || 1);
}
function biomeBackdrop(ctx: CanvasRenderingContext2D, groundPx: number, time: number): boolean {
  const s = 0.62;
  ctx.save();
  ctx.translate(93 - 220 * s, groundPx - GROUND_Y * s);
  ctx.scale(s, s);
  let ok = false;
  try {
    ok = drawLegacyForestMap(ctx, 440, 374, 0, sceneChapter, time);
    if (ok) drawBiomeGround(ctx, getSeasonBiome(sceneChapter).season, -320, 760, GROUND_Y - 8, GROUND_Y + 420, 0);
  } catch {
    ok = false;
  }
  ctx.restore();
  ctx.imageSmoothingEnabled = false;
  return ok;
}

export type SceneKind = 'rocks' | 'swamp' | 'altar' | 'cave' | 'bridge';
export type SceneState = 'closed' | 'success' | 'fail' | 'skip';

const W = 186;
const H = 138;
const U = 3;

function setup(cv: HTMLCanvasElement): CanvasRenderingContext2D | null {
  const ctx = cv.getContext('2d');
  if (!ctx) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (cv.width !== W * dpr) {
    cv.width = W * dpr;
    cv.height = H * dpr;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

function rnd(seed: number): () => number {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function drawEventScene(cv: HTMLCanvasElement, kind: SceneKind, state: SceneState, heroId: HeroId, p: number, time = performance.now() / 1000): void {
  const ctx = setup(cv);
  if (!ctx) return;
  const P = (x: number, y: number, w: number, h: number, c: string): void => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x * U), Math.round(y * U), Math.max(1, Math.round(w * U)), Math.max(1, Math.round(h * U)));
  };
  const hero = (x: number, footY: number, rot = 0, sc = 0.7, flash = 0, walking = false, attack = 0): void => {
    ctx.save();
    ctx.translate(x, footY);
    ctx.rotate(rot);
    drawFullBodyHero(ctx, heroId, 0, 0, { walkPhase: time * 9, isWalking: walking, attackAnim: attack, hitFlash: flash, scale: sc });
    ctx.restore();
  };
  const groundY = 36; // art rows
  const stars = (cx: number, cy: number): void => {
    for (let k = 0; k < 3; k++) {
      const a = time * 3.2 + (k * Math.PI * 2) / 3;
      P(cx + Math.cos(a) * 4 - 0.5, cy + Math.sin(a) * 1.4, 1, 1, '#fde047');
    }
  };

  if (kind === 'bridge') {
    // dusk sky, far mountains, two cliffs, rope bridge over a spike pit
    const hasBg = biomeBackdrop(ctx, groundY * U, time);
    if (!hasBg) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#3b2a5c');
      g.addColorStop(1, '#c2677a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      for (let x = 0; x < 62; x++) {
        const m = 18 + Math.round(Math.abs(((x * 0.21) % 2) - 1) * 7 + Math.sin(x * 0.5) * 1.2);
        P(x, m, 1, groundY - m, '#5b3f6e');
      }
    }
    const L = 17, R = 45, mid = (L + R) / 2;
    // chasm cut into the ground
    P(L, groundY - 0.5, R - L, 11, '#1c1424');
    P(L, groundY + 4, R - L, 7, '#120c18');
    P(L, groundY - 0.5, 0.8, 11, '#0a0610');
    P(R - 0.8, groundY - 0.5, 0.8, 11, '#0a0610');
    for (let x = L + 1; x < R - 1; x += 3) { P(x, groundY + 7, 1.6, 3, '#d4d4d8'); P(x + 0.4, groundY + 6, 0.8, 1, '#ffffff'); }
    // cliffs (only when the biome art is missing)
    for (const [x0, x1] of hasBg ? [] : [[0, L], [R, 62]]) {
      P(x0, groundY, x1 - x0, 10, '#78716c');
      P(x0, groundY, x1 - x0, 1.4, '#65a30d');
      P(x0, groundY + 1.4, x1 - x0, 0.6, '#3f6212');
      const r = rnd(x0 + 3);
      for (let i = 0; i < 5; i++) P(x0 + 1 + r() * (x1 - x0 - 3), groundY + 3 + r() * 6, 1, 1.6, '#57534e');
    }
    // posts
    for (const px of [L - 1, R]) { P(px, groundY - 7, 1.4, 7, '#5c3b1e'); P(px, groundY - 7, 1.4, 0.6, '#a16207'); }
    // where the hero stands decides the extra sag
    let heroX = 8, heroY = groundY, onBridge = false, broken = 0, fallQ = 0;
    if (state === 'success') heroX = 8 + (54 - 8) * p;
    else if (state === 'fail') { heroX = 8 + (mid - 8) * Math.min(1, p / 0.45); broken = p > 0.45 ? Math.min(1, (p - 0.45) / 0.2) : 0; fallQ = p > 0.5 ? Math.min(1, (p - 0.5) / 0.4) : 0; }
    onBridge = heroX > L && heroX < R;
    const sagAt = (x: number): number => {
      const t = (x - L) / (R - L);
      let s0 = Math.sin(t * Math.PI) * 2.2;
      if (onBridge) s0 += Math.max(0, 1 - Math.abs(x - heroX) / 9) * 2.2 * Math.sin(((heroX - L) / (R - L)) * Math.PI);
      return s0 + Math.sin(time * 3 + x * 0.4) * 0.25;
    };
    // ropes
    for (let x = L; x < R; x += 0.5) {
      if (broken > 0 && Math.abs(x - mid) < 4) continue;
      P(x, groundY - 4 + sagAt(x) * 0.8, 0.6, 0.5, '#d6a76b');
    }
    // planks
    for (let x = L; x < R - 1; x += 2.6) {
      const c = x + 1;
      let y = groundY - 0.6 + sagAt(c);
      if (broken > 0 && Math.abs(c - mid) < 4) {
        if (state !== 'fail') continue;
        y += fallQ * 14 + broken * 2; // planks drop into the pit
        if (y > groundY + 6) continue;
      }
      P(x, y, 2, 1.2, '#92400e');
      P(x, y, 2, 0.4, '#d97706');
    }
    if (state === 'closed' || state === 'skip') {
      hero(8 * U, groundY * U, 0, 0.7);
      if (Math.sin(time * 5) > 0.7) P(mid, groundY - 2, 1, 1, '#fde047');
      return;
    }
    if (state === 'success') {
      heroY = groundY + (onBridge ? sagAt(heroX) : 0);
      hero(heroX * U, heroY * U, 0, 0.7, 0, p < 1);
      if (p >= 1) for (let k = 0; k < 4; k++) P(49 + k * 3, 18 + (k % 2) * 3, 1, 1, '#fde047');
      return;
    }
    // fail: walks out, the middle planks snap, hero drops into the pit
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, (groundY + 9) * U);
    ctx.clip();
    heroY = groundY + sagAt(heroX) + fallQ * fallQ * 12;
    hero(heroX * U, heroY * U, fallQ * 0.5, 0.7, fallQ > 0.6 ? 0.7 : 0, p < 0.45);
    ctx.restore();
    if (broken > 0 && broken < 1) for (let k = 0; k < 5; k++) P(mid - 4 + k * 2, groundY - 2 - broken * 4 - (k % 2), 0.8, 0.8, '#d97706');
    if (fallQ >= 1) stars(heroX, groundY + 1);
    return;
  }

  if (kind === 'rocks') {
    // dusk sky + a cliff on the right
    const hasBg = biomeBackdrop(ctx, groundY * U, time);
    if (!hasBg) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#7c5c4a');
      g.addColorStop(1, '#d6a77a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    for (let x = 34; x < 62; x++) {
      const top = 4 + Math.round((62 - x) * 0.55 + Math.sin(x * 0.9) * 1.5);
      P(x, top, 1, groundY - top, x % 3 ? '#5b4636' : '#4a3a2d');
      P(x, top, 1, 1, '#8a6d55');
    }
    if (!hasBg) {
      P(0, groundY, 62, 10, '#6b4f3a');
      P(0, groundY, 62, 1, '#a07a58');
      const r = rnd(7);
      for (let i = 0; i < 9; i++) P(r() * 60, groundY + 2 + r() * 7, 1, 1, '#4a3626');
    }
    // falling rocks (loop while waiting, rain during the outcome)
    const n = state === 'closed' ? 3 : 6;
    for (let i = 0; i < n; i++) {
      const t = (((time * 0.9 + i / n) % 1) + 1) % 1;
      const rx = 40 - t * 26 + i * 3;
      const ry = 4 + t * (groundY - 6);
      const s = 2 + (i % 2);
      P(rx, ry, s, s, '#57534e');
      P(rx, ry, s, 0.7, '#a8a29e');
      P(rx + s - 0.7, ry + 0.7, 0.7, s - 0.7, '#292524');
    }
    if (state === 'closed') {
      hero(8 * U, groundY * U, 0, 0.7);
      return;
    }
    if (state === 'success') {
      const x = 8 * U + (54 - 8) * U * p;
      const hop = Math.abs(Math.sin(p * Math.PI * 4)) * 4;
      hero(x, groundY * U - hop, 0, 0.7, 0, p < 1);
      if (p >= 1) for (let k = 0; k < 4; k++) P(49 + k * 3, 18 + (k % 2) * 3, 1, 1, '#fde047');
      return;
    }
    if (state === 'skip') {
      hero(8 * U, groundY * U, 0, 0.7);
      return;
    }
    // fail: runs, a big rock lands on the hero
    const q = Math.min(1, p / 0.5);
    const hx = 8 * U + 18 * U * q;
    const hit = p > 0.5;
    hero(hx, groundY * U, hit ? 0.25 : 0, 0.7, hit && p < 0.75 ? 0.8 : 0, !hit);
    const by = hit ? groundY - 13 : Math.min(groundY - 13, -6 + p * 2 * (groundY - 7));
    P(hx / U - 5, by, 10, 7, '#57534e');
    P(hx / U - 5, by, 10, 1.4, '#a8a29e');
    P(hx / U + 3, by + 1, 2, 6, '#292524');
    if (hit) stars(hx / U, groundY - 15);
    return;
  }

  if (kind === 'swamp') {
    if (!biomeBackdrop(ctx, groundY * U, time)) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#1e3a2a');
      g.addColorStop(1, '#3f6212');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      P(0, groundY, 62, 10, '#365314');
    }
    // poisonous haze over the whole scene
    ctx.fillStyle = 'rgba(40, 90, 20, 0.22)';
    ctx.fillRect(0, 0, W, H);
    const X0 = 13, X1 = 49;
    // muddy banks
    P(X0 - 2, groundY - 0.5, 3, 2, '#3b2a14');
    P(X1 - 1, groundY - 0.5, 3, 2, '#3b2a14');
    // the bog pool (rounded bottom, darker with depth)
    const deep = ['#65a30d', '#4d7c0f', '#3f6212', '#365314', '#2b4310', '#22360c', '#1a2e05', '#142405', '#101d04'];
    for (let r = 0; r < deep.length; r++) {
      const y = groundY + r;
      const e = Math.max(0, r - 4) * 1.6;
      P(X0 + e, y, X1 - X0 - e * 2, 1, deep[r]);
    }
    // glossy surface with drifting ripples
    P(X0, groundY - 0.4, X1 - X0, 0.8, '#84cc16');
    for (let k = 0; k < 6; k++) {
      const rx = X0 + 2 + (((time * 3 + k * 6.3) % (X1 - X0 - 6)) + (X1 - X0 - 6)) % (X1 - X0 - 6);
      P(rx, groundY + 1 + (k % 3), 3, 0.6, 'rgba(190, 242, 100, 0.55)');
    }
    // lily pads
    for (const lx of [19, 37]) {
      P(lx, groundY + 0.3, 4, 1, '#166534');
      P(lx + 0.5, groundY + 0.3, 3, 0.5, '#22c55e');
      P(lx + 2, groundY + 0.3, 0.6, 1, deep[1]);
    }
    // reeds & cattails on the banks
    for (const [rx, hgt] of [[10.5, 8], [12, 6], [49.5, 7], [51, 9], [52.5, 5]] as const) {
      const sway = Math.sin(time * 2 + rx) * 0.5;
      P(rx + sway * 0.5, groundY - hgt, 0.7, hgt, '#4d7c0f');
      P(rx + sway, groundY - hgt - 1.6, 1, 2, '#7c2d12');
    }
    // bubbles that rise and pop into a ring
    for (let i = 0; i < 6; i++) {
      const t = (((time * 0.65 + i / 6) % 1) + 1) % 1;
      const bx = X0 + 4 + i * 5.3;
      if (t < 0.75) {
        const by = groundY + 3 - t * 5;
        P(bx, by, 1.2, 1.2, `rgba(190, 242, 100, ${0.9 - t})`);
        P(bx + 0.3, by + 0.2, 0.5, 0.5, 'rgba(255,255,255,0.7)');
      } else {
        const q = (t - 0.75) / 0.25;
        ctx.strokeStyle = `rgba(190, 242, 100, ${1 - q})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse((bx + 0.6) * U, (groundY - 0.2) * U, 2 + q * 6, 1 + q * 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // toxic mist wisps
    for (let i = 0; i < 4; i++) {
      const mx = ((time * 4 + i * 17) % 70) - 6;
      ctx.fillStyle = 'rgba(163, 230, 53, 0.16)';
      ctx.beginPath();
      ctx.ellipse(mx * U, (groundY - 3 - (i % 2) * 2) * U, 22, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const bogClip = (draw: () => void): void => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, (groundY + 0.5) * U);
      ctx.clip();
      draw();
      ctx.restore();
    };
    if (state === 'closed' || state === 'skip') {
      hero(6 * U, groundY * U, 0, 0.7);
      return;
    }
    if (state === 'success') {
      const x = 6 * U + (56 - 6) * U * p;
      const inBog = x > X0 * U && x < X1 * U;
      const sink = inBog ? Math.sin(((x / U - X0) / (X1 - X0)) * Math.PI) * 9 : 0;
      bogClip(() => hero(x, groundY * U + sink, 0, 0.7, 0, p < 1));
      if (inBog) for (let k = 0; k < 3; k++) P(x / U - 3 + k * 3, groundY - 1 - ((time * 8 + k) % 2), 1, 1, '#bef264');
      if (p >= 1) for (let k = 0; k < 4; k++) P(49 + k * 3, 18 + (k % 2) * 3, 1, 1, '#fde047');
      return;
    }
    // fail: sinks to the waist, green poison flashes
    const q = Math.min(1, p / 0.45);
    const x = 6 * U + (30 - 6) * U * q;
    const sink = p > 0.45 ? Math.min(14, (p - 0.45) * 30) : Math.max(0, x / U - X0) * 0.3;
    bogClip(() => hero(x, groundY * U + sink, 0, 0.7, p > 0.5 ? 0.35 + 0.35 * Math.sin(time * 14) : 0, p < 0.45));
    if (p > 0.5) for (let k = 0; k < 4; k++) P(x / U - 4 + k * 3, groundY - 14 - ((time * 6 + k) % 4), 1, 1, '#a3e635');
    return;
  }

  if (kind === 'altar') {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#120b24');
    g.addColorStop(1, '#2e1065');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    P(0, groundY, 62, 10, '#1e1b4b');
    P(0, groundY, 62, 1, '#4c1d95');
    // altar
    P(38, 24, 14, 12, '#3f3f46');
    P(36, 22, 18, 3, '#52525b');
    P(38, 28, 14, 1, '#27272a');
    for (let i = 0; i < 3; i++) {
      const f = Math.sin(time * 9 + i * 2) * 0.6;
      P(40 + i * 5, 18 + f, 2, 4 - f, '#a855f7');
      P(40.5 + i * 5, 19.5 + f, 1, 2, '#e9d5ff');
    }
    if (state === 'closed' || state === 'skip') {
      hero(14 * U, groundY * U, 0, 0.7);
      return;
    }
    const x = 14 * U + 12 * U * Math.min(1, p / 0.35);
    if (state === 'success') {
      hero(x, groundY * U, 0, 0.7, 0, p < 0.35);
      if (p > 0.35) {
        ctx.globalAlpha = Math.min(1, (p - 0.35) * 3) * (0.6 + 0.25 * Math.sin(time * 8));
        P(x / U - 5, 0, 10, groundY, '#fde68a');
        ctx.globalAlpha = 1;
        for (let k = 0; k < 6; k++) {
          const a = time * 2 + k;
          P(x / U + Math.cos(a) * 7, groundY - 10 + Math.sin(a * 1.3) * 8, 1, 1, '#fef08a');
        }
      }
      return;
    }
    hero(x, groundY * U, p > 0.45 ? -0.2 : 0, 0.7, p > 0.45 && p < 0.8 ? 0.9 : 0, p < 0.35);
    if (p > 0.4 && p < 0.7) {
      // purple lightning from the altar to the hero
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      let lx = 40 * U;
      let ly = 20 * U;
      ctx.moveTo(lx, ly);
      for (let k = 1; k <= 5; k++) {
        lx += (x - 40 * U) / 5;
        ly += (Math.random() - 0.5) * 18 + 2;
        ctx.lineTo(lx, ly);
      }
      ctx.stroke();
    }
    if (p > 0.7) stars(x / U, groundY - 15);
    return;
  }

  // cave: a crack in the ice
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#9bd3f0');
  g.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let x = 0; x < 62; x += 6) P(x, 26 + ((x * 7) % 4), 6, groundY - 26, x % 12 ? '#cbd5e1' : '#bfdbfe');
  P(0, groundY, 62, 10, '#e0f2fe');
  P(0, groundY, 62, 1, '#ffffff');
  const open = state === 'success' ? Math.min(1, p * 2.2) : 0;
  // the crack / hole
  const cx = 31;
  const half = 1 + open * 7;
  P(cx - half, groundY, half * 2, 10, open > 0 ? '#0c4a6e' : '#93c5fd');
  if (open > 0) {
    P(cx - half + 1, groundY + 2, half * 2 - 2, 8, '#082f49');
    ctx.globalAlpha = 0.6 + 0.3 * Math.sin(time * 5);
    P(cx - half + 2, groundY + 6, half * 2 - 4, 3, '#38bdf8');
    ctx.globalAlpha = 1;
  }
  // zig-zag crack lines
  for (let k = 0; k < 8; k++) {
    const t = Math.sin(time * 6 + k) * 0.5 + 0.5;
    P(cx - 10 + k * 2.6, groundY + (k % 2), 1.2, 1, t > 0.5 ? '#60a5fa' : '#1d4ed8');
  }
  if (state === 'closed') {
    // hero peeks at the crack, ice shards jitter
    hero(16 * U, groundY * U, 0, 0.7);
    if (Math.sin(time * 7) > 0.6) P(cx - 2, groundY - 2, 1, 1, '#ffffff');
    return;
  }
  if (state === 'skip') {
    hero(16 * U + 30 * U * p, groundY * U, 0, 0.7, 0, p < 1);
    return;
  }
  // success = goes down: walks to the crack, it opens, hero drops in
  if (p < 0.4) {
    hero(16 * U + (cx - 16) * U * (p / 0.4), groundY * U, 0, 0.7, 0, true);
    return;
  }
  const q = Math.min(1, (p - 0.4) / 0.6);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, groundY * U + 1 + q * 40);
  ctx.rect((cx - half) * U, groundY * U, half * 2 * U, 60);
  ctx.clip();
  hero(cx * U, groundY * U + q * q * 26 * U, 0.6 * q, 0.7 - 0.2 * q);
  ctx.restore();
  for (let k = 0; k < 5; k++) P(cx - 6 + k * 3, groundY - 4 - q * 10 - (k % 2) * 3, 1, 1, '#e0f2fe');
}

/** Play an outcome; keeps idling (dizzy stars / bubbles) a few seconds after. */
export function animateEventScene(cv: HTMLCanvasElement, kind: SceneKind, state: SceneState, heroId: HeroId, durMs = 1100): void {
  const t0 = performance.now();
  const tick = (now: number): void => {
    if (!cv.isConnected) return;
    const p = Math.min(1, (now - t0) / durMs);
    drawEventScene(cv, kind, state, heroId, p);
    if (now - t0 < 7000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** Idle loop while the player decides (falling rocks, bubbles, flicker). */
export function idleEventScene(cv: HTMLCanvasElement, kind: SceneKind, heroId: HeroId): void {
  const tick = (): void => {
    if (!cv.isConnected || cv.dataset.playing === '1') return;
    drawEventScene(cv, kind, 'closed', heroId, 0);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
