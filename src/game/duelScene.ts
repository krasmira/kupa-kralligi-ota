/**
 * Clan duel battlefield — drawn with the very same pieces as a real battle
 * (parallax biome map, biome ground, full-body heroes, overhead HP bars,
 * outlined floating numbers) so a duel feels like the actual game.
 */
import { drawFullBodyHero } from './characters';
import { getSeasonBiome } from './data';
import { drawBiomeGround } from './ground';
import { drawLegacyForestMap } from './legacyAssets';
import { GROUND_Y, STAGE_W, SURFACE_BOTTOM_Y, type HeroId } from './types';

const CHAR_SCALE = 0.68;
const ZOOM = 1.85;
const FONT = '"Titan One", "Baloo 2", "Fredoka", system-ui, sans-serif';
const INK = '#141218';
export const DUEL_ME_X = 164;
export const DUEL_OPP_X = 280;

export interface DuelFighterView {
  heroId: HeroId;
  hp: number;
  maxHp: number;
  armorPct: number;
  energy: number;
  guarding: boolean;
  /** 0..1 forward lunge */
  lunge: number;
  attackAnim: number;
  hitFlash: number;
}

export interface DuelFloat {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function outlined(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill: string, lw = 3.5): void {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = lw;
  ctx.strokeStyle = INK;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function overheadBar(ctx: CanvasRenderingContext2D, f: DuelFighterView, x: number, y: number, enemy: boolean): void {
  const bw = 62;
  const bh = 8;
  const ratio = Math.max(0, Math.min(1, f.hp / Math.max(1, f.maxHp)));
  ctx.fillStyle = '#262328';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  roundRect(ctx, x - bw / 2 + 5, y, bw, bh, 3);
  ctx.fill();
  ctx.stroke();
  if (ratio > 0) {
    ctx.fillStyle = enemy ? '#EF4444' : '#7CD828';
    roundRect(ctx, x - bw / 2 + 6, y + 1, Math.max(4, (bw - 2) * ratio), bh - 2, 2);
    ctx.fill();
  }
  // energy strip
  ctx.fillStyle = '#1f1a2e';
  roundRect(ctx, x - bw / 2 + 6, y + bh + 2, bw - 2, 3.5, 1.5);
  ctx.fill();
  if (f.energy > 0) {
    ctx.fillStyle = f.energy >= 100 ? '#FDE047' : '#F59E0B';
    roundRect(ctx, x - bw / 2 + 6, y + bh + 2, Math.max(2, (bw - 2) * (f.energy / 100)), 3.5, 1.5);
    ctx.fill();
  }
  // shield badge
  ctx.save();
  ctx.translate(x - bw / 2 - 4, y + 3);
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(9, -6);
  ctx.lineTo(8, 3);
  ctx.lineTo(0, 10);
  ctx.lineTo(-8, 3);
  ctx.lineTo(-9, -6);
  ctx.closePath();
  ctx.fillStyle = f.guarding ? '#FACC15' : '#60A5FA';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  outlined(ctx, String(Math.max(1, Math.round(f.armorPct * 100))), 0, 0, 10, '#fff', 2.5);
  ctx.restore();
  outlined(ctx, String(Math.max(0, Math.ceil(f.hp))), x + 5, y - 3, 13, '#fff');
}

/** Render the whole duel stage into a canvas sized to the screen. */
export function drawDuelScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  chapter: number,
  time: number,
  me: DuelFighterView,
  opp: DuelFighterView,
  floats: DuelFloat[],
): void {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  const s = (w / STAGE_W) * ZOOM;
  const groundScreenY = h * 0.64;
  // Sky fill behind (the map only covers the stage height)
  const sky = ctx.createLinearGradient(0, 0, 0, groundScreenY);
  sky.addColorStop(0, '#7fb6c9');
  sky.addColorStop(1, '#b9dbe0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.translate(w / 2, groundScreenY);
  ctx.scale(s, s);
  ctx.translate(-STAGE_W / 2, -GROUND_Y);
  // Stretch the map upward so the sky reaches the top of the screen
  const topY = GROUND_Y - groundScreenY / s;
  ctx.save();
  if (topY < 0) {
    const k = (SURFACE_BOTTOM_Y - topY) / SURFACE_BOTTOM_Y;
    ctx.translate(0, SURFACE_BOTTOM_Y);
    ctx.scale(1, k);
    ctx.translate(0, -SURFACE_BOTTOM_Y);
  }
  drawLegacyForestMap(ctx, STAGE_W, SURFACE_BOTTOM_Y, 0, chapter, time);
  ctx.restore();
  drawBiomeGround(ctx, getSeasonBiome(chapter).season, -320, STAGE_W + 320, GROUND_Y - 8, GROUND_Y + 520, 0);

  const meX = DUEL_ME_X + me.lunge * 36;
  const oppX = DUEL_OPP_X - opp.lunge * 36;
  const draw = (f: DuelFighterView, x: number, mirror: boolean) => {
    ctx.save();
    ctx.translate(x, GROUND_Y);
    if (mirror) ctx.scale(-1, 1);
    drawFullBodyHero(ctx, f.heroId, 0, 0, {
      walkPhase: time * 6,
      isWalking: false,
      attackAnim: f.attackAnim,
      hitFlash: f.hitFlash,
      scale: CHAR_SCALE,
    });
    ctx.restore();
    if (f.guarding) {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.15 * Math.sin(time * 6);
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, GROUND_Y - 26, 30, 40, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  };
  draw(me, meX, false);
  draw(opp, oppX, true);
  overheadBar(ctx, me, meX, GROUND_Y - Math.round(82 * CHAR_SCALE), false);
  overheadBar(ctx, opp, oppX, GROUND_Y - Math.round(82 * CHAR_SCALE), true);

  for (const ft of floats) {
    const a = Math.min(1, (ft.life / ft.maxLife) * 1.8);
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.translate(ft.x, ft.y);
    ctx.scale(ft.scale, ft.scale);
    outlined(ctx, ft.text, 0, 0, 22, ft.color, 5);
    ctx.restore();
  }
  ctx.restore();
}
