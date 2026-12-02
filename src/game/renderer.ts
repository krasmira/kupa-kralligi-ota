import { drawIceDragon } from './iceDragon';
import { ascensionAuraRgb } from './progression';
/** Playtest: characters looked too big on the battle road — scale everyone down. */
const CHAR_SCALE = 0.68;
import { BEHAVIOUR_INFO } from './modifiers';
import { getSpecies } from './species';
import { drawBiomeGround, preloadGroundArt } from './ground';
preloadGroundArt();
import { getSeasonBiome } from './data';
import { isMonsterArt, monsterArtHeight, preloadMonsterArt } from './monsters';
preloadMonsterArt();
import { drawPet } from './pets';
import type { ArcheryGame } from './archery';
import { drawPourBackdrop, drawPourBall, drawPourCup, drawPourGate, drawPourPortal } from './pourArt';
import { drawFullBodyEnemy, drawFullBodyHero } from './characters';
import { pixelFx } from './pixelFx';
import { drawLegacyForestMap } from './legacyAssets';
import { drawPixelPrincess } from './pixelSprites';
import { drawShadowBoss, drawShadowPrincess } from './shadowAssets';
import {
  GROUND_Y,
  STAGE_H,
  STAGE_W,
  STAGES_PER_CHAPTER,
  SURFACE_BOTTOM_Y,
  type BoardRamp,
  type CombatEnemy,
  type CupInsideBall,
  type DroppedBall,
  type FloatingText,
  type GamePhase,
  type HeroId,
  type MultiplierGate,
  type Particle,
  type PlinkoPeg,
  type PlinkoSpinner,
  type PourBall,
  type PourTreasure,
  type Projectile,
  type CannonShot,
  type SlashPoint,
  type SlashTarget,
  type SlashTargetKind,
  type SlicedHalf,
  type TowerBlock,
} from './types';

export interface OriginalCupRenderState {
  phase: GamePhase;
  /** Enemy hit incoming: 1 far … 0 landing (null = nothing to parry) */
  parryCue?: number | null;
  parryArmed?: boolean;
  parryFromX?: number | null;
  parryFromY?: number | null;
  introBeat: number;
  princessX: number;
  bossCutsceneX: number;
  chapter: number;
  stage: number;
  scrollX: number;
  signpostX: number | null;
  signpostLabel: string;
  walkElapsed: number;
  heroId: HeroId;
  /** Ascension tier of the active hero (0..2) — draws an aura */
  heroAscension?: number;
  petLevel?: number;
  /** Pet attack animation in progress */
  petAnim?: { t: number; dur: number; style: string; tx: number; ty: number; color: string; ult: boolean; targets: Array<{ x: number; y: number }>; shot?: string } | null;
  /** Swooping flyer: 0..1 dive progress, and the outcome once resolved */
  qteDive?: { t: number; result: 'none' | 'dodged' | 'hit'; since: number } | null;
  /** Hero jump height (px) */
  heroJumpY?: number;
  /** Enemy attack effects (claw marks, rock spikes) */
  attackFx?: Array<{ kind: 'claw' | 'rocks'; x: number; y: number; life: number }>;
  /** Inside the secret Frozen Cave */
  cave?: boolean;
  heroX: number;
  heroHp: number;
  heroMaxHp: number;
  heroArmorPct: number;
  heroWalkPhase: number;
  heroIsWalking: boolean;
  heroAttackAnim: number;
  heroHitFlash: number;
  heroSlashArc: number;
  cupBalls: number;
  cupPulse: number;
  cupInsideBalls: CupInsideBall[];
  enemies: CombatEnemy[];
  projectiles: Projectile[];
  droppedBalls: DroppedBall[];
  cupAimX: number;
  cupTilt: number;
  pourStarted: boolean;
  archery?: ArcheryGame | null;
  petId?: string | null;
  pourRemaining: number;
  pourCollected: number;
  pourGoldCollected: number;
  pourGemsCollected: number;
  pourLayoutLabel: string;
  pegs: PlinkoPeg[];
  ramps: BoardRamp[];
  spinners: PlinkoSpinner[];
  gates: MultiplierGate[];
  pourBalls: PourBall[];
  pourTreasures: PourTreasure[];
  collectorX: number;
  pourCombo: number;
  pulseReady: boolean;
  pulseWaveAnim: number;
  slashTargets: SlashTarget[];
  slicedHalves: SlicedHalf[];
  slashTrail: SlashPoint[];
  slashTimeLeft: number;
  slashDuration: number;
  slashBombFlash: number;
  towerBlocks: TowerBlock[];
  cannonShots: CannonShot[];
  cannonBallsLeft: number;
  cannonAimX: number;
  cannonAimY: number;
  cannonRecoil: number;
  cannonImpactRing: number;
  cannonImpactX: number;
  cannonImpactY: number;
  particles: Particle[];
  floatingTexts: FloatingText[];
  shakeX: number;
  shakeY: number;
  time: number;
  /** 0..1 full-screen impact flash (already rate-limited / reduced by the engine) */
  screenFlash?: number;
  waveKind?: 'normal' | 'mini' | 'boss';
  gameMode?: import('./types').GameMode;
  screenFlashColor?: string;
}

function easeOutBack(k: number): number {
  const c1 = 1.70158, c3 = c1 + 1, m = k - 1;
  return 1 + c3 * m * m * m + c1 * m * m;
}

/** Frozen Cave ceiling height above the ground (world px) */
const CAVE_CEIL = 205;
const FONT = '"TitanI", "Titan One", "Baloo 2", "Fredoka", system-ui, sans-serif';
const INK = '#141218';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

/** Crisp Cup Heroes White Ball with solid black outline (exact match to screenshots 4 & 9!) */
export const BALL_SKINS: Array<{ id: string; tr: string; en: string; base: string; rim: string; gems: number }> = [
  { id: 'classic', tr: 'Klasik', en: 'Classic', base: '#FFFFFF', rim: '#DCE2EA', gems: 0 },
  { id: 'ember', tr: 'Kor', en: 'Ember', base: '#FDBA74', rim: '#EA580C', gems: 150 },
  { id: 'frost', tr: 'Ayaz', en: 'Frost', base: '#BAE6FD', rim: '#0284C7', gems: 150 },
  { id: 'toxic', tr: 'Zehir', en: 'Toxic', base: '#D9F99D', rim: '#4D7C0F', gems: 200 },
  { id: 'rose', tr: 'Gül', en: 'Rose', base: '#FBCFE8', rim: '#BE185D', gems: 250 },
  { id: 'void', tr: 'Boşluk', en: 'Void', base: '#C4B5FD', rim: '#5B21B6', gems: 300 },
];
let skinBase = '#FFFFFF';
let skinRim = '#DCE2EA';
export function setBallSkin(id: string | undefined): void {
  const sk = BALL_SKINS.find((b) => b.id === id) ?? BALL_SKINS[0];
  skinBase = sk.base;
  skinRim = sk.rim;
}

function drawCupBall(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, type: 'white' | 'gold' | 'gem'): void {
  if (type === 'gold') {
    // spinning gold coin with a stamped star
    const t = performance.now() / 160 + x * 0.05;
    const sx = Math.max(0.25, Math.abs(Math.cos(t)));
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, 1);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0, 0, r + 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FBBF24';
    ctx.beginPath();
    ctx.arc(-0.6, -0.6, r * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.22 : r * 0.5;
      ctx.lineTo(Math.cos(a) * rr - 0.6, Math.sin(a) * rr - 0.6);
    }
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(-r * 0.55, -r * 0.6, r * 0.25, r * 0.5);
    ctx.restore();
    return;
  }
  if (type === 'gem') {
    // faceted purple gem
    ctx.save();
    ctx.translate(x, y);
    const g = r * 1.15;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(0, -g - 1.5); ctx.lineTo(g + 1.5, -g * 0.2); ctx.lineTo(0, g + 1.5); ctx.lineTo(-g - 1.5, -g * 0.2); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7E22CE';
    ctx.beginPath();
    ctx.moveTo(0, -g); ctx.lineTo(g, -g * 0.2); ctx.lineTo(0, g); ctx.lineTo(-g, -g * 0.2); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#C084FC';
    ctx.beginPath();
    ctx.moveTo(0, -g); ctx.lineTo(g, -g * 0.2); ctx.lineTo(0, g * 0.1); ctx.lineTo(-g, -g * 0.2); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F5D0FE';
    ctx.beginPath();
    ctx.moveTo(-g * 0.2, -g * 0.75); ctx.lineTo(g * 0.25, -g * 0.4); ctx.lineTo(-g * 0.35, -g * 0.3); ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = skinBase;
  ctx.fill();

  // Subtle shaded lower rim crescent
  ctx.fillStyle = skinRim;
  ctx.beginPath();
  ctx.arc(0.8, 1.2, r * 0.78, 0.25, Math.PI - 0.1);
  ctx.fill();

  // Crisp glossy dot highlight
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.3, r * 0.24, 0, Math.PI * 2);
  ctx.fill();

  // Bold cartoon ink border
  ctx.lineWidth = 1.9;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Draw Clean Dark Midnight-Slate Subterranean Stone Backdrop (cohesive with Legacy-Fantasy pixel art!) */
function drawUndergroundCavern(ctx: CanvasRenderingContext2D, topY: number, height: number, fullScreen: boolean): void {
  if (height <= 0) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, topY, STAGE_W, height);
  ctx.clip();

  // Deep pine-teal UI Kit backdrop gradient (matches user UI Kit!)
  const bg = ctx.createLinearGradient(0, topY, 0, topY + height);
  bg.addColorStop(0, fullScreen ? '#1A2D2C' : '#192C2B');
  bg.addColorStop(0.5, '#132222');
  bg.addColorStop(1, fullScreen ? '#101E1F' : '#0D1819');
  ctx.fillStyle = bg;
  ctx.fillRect(0, topY, STAGE_W, height);

  // Subtle carved stone masonry courses (clean, low-contrast architectural texture)
  const rowH = 38;
  const colW = 74;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.024)';
  ctx.strokeStyle = 'rgba(6, 10, 16, 0.34)';
  ctx.lineWidth = 1.5;
  const rows = Math.ceil(height / rowH) + 1;
  for (let r = 0; r < rows; r++) {
    const ry = topY + r * rowH;
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= Math.ceil(STAGE_W / colW) + 1; c++) {
      const rx = c * colW - offset;
      if ((r * 7 + c * 13) % 5 === 0) {
        ctx.fillRect(rx + 2, ry + 2, colW - 4, rowH - 4);
      }
      ctx.strokeRect(rx, ry, colW, rowH);
    }
  }

  // Soft central atmospheric teal-indigo lantern glow
  const cx = STAGE_W * 0.5;
  const cy = topY + height * (fullScreen ? 0.44 : 0.35);
  const glow = ctx.createRadialGradient(cx, cy, 18, cx, cy, STAGE_W * 0.72);
  glow.addColorStop(0, fullScreen ? 'rgba(56, 189, 248, 0.11)' : 'rgba(52, 211, 153, 0.07)');
  glow.addColorStop(0.6, 'rgba(15, 23, 42, 0.04)');
  glow.addColorStop(1, 'rgba(5, 8, 14, 0.46)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, topY, STAGE_W, height);

  // Soft edge vignette on left & right walls for framing
  const leftVig = ctx.createLinearGradient(0, 0, 56, 0);
  leftVig.addColorStop(0, 'rgba(6, 10, 16, 0.52)');
  leftVig.addColorStop(1, 'rgba(6, 10, 16, 0)');
  ctx.fillStyle = leftVig;
  ctx.fillRect(0, topY, 56, height);

  const rightVig = ctx.createLinearGradient(STAGE_W - 56, 0, STAGE_W, 0);
  rightVig.addColorStop(0, 'rgba(6, 10, 16, 0)');
  rightVig.addColorStop(1, 'rgba(6, 10, 16, 0.52)');
  ctx.fillStyle = rightVig;
  ctx.fillRect(STAGE_W - 56, topY, 56, height);

  // Gentle ambient crystal/firefly motes
  ctx.fillStyle = fullScreen ? 'rgba(186, 230, 253, 0.18)' : 'rgba(167, 243, 208, 0.14)';
  const moteCount = fullScreen ? 14 : 8;
  for (let i = 0; i < moteCount; i++) {
    const mx = (i * 89 + 34) % STAGE_W;
    const my = topY + 26 + ((i * 53) % Math.max(40, height - 44));
    ctx.beginPath();
    ctx.arc(mx, my, 1.4 + (i % 3) * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * 1:1 Studio Cartoon Hand Holding a Crisp White Cup
 * Softly fading forearm, natural sculpted palm/thumb grip, and stacked curling fingertips
 * (Exact match to Cup Heroes screenshots 3, 4, and 9!)
 */
export function drawHandHoldingCup(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  countText: string,
  opts: { tilted?: boolean; isBottom?: boolean; pulse?: number },
): void {
  const pulse = opts.pulse ?? 0;
  const sc = 1 + pulse * 0.08;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);

  if (opts.tilted) {
    // Top pouring arm coming down from top edge (smooth fade-out at top, exact screenshots 4 & 9!)
    const armFade = ctx.createLinearGradient(0, -106, 0, -48);
    armFade.addColorStop(0, 'rgba(235, 174, 136, 0)');
    armFade.addColorStop(0.55, 'rgba(244, 192, 156, 0.92)');
    armFade.addColorStop(1, '#F6C6A3');

    ctx.fillStyle = armFade;
    ctx.beginPath();
    ctx.moveTo(-20, -108);
    ctx.lineTo(18, -108);
    ctx.quadraticCurveTo(16, -54, 21, -24);
    ctx.lineTo(-24, -24);
    ctx.quadraticCurveTo(-18, -54, -20, -108);
    ctx.closePath();
    ctx.fill();

    // Subtle arm highlight & shaded side edges (fading out toward top)
    const edgeFade = ctx.createLinearGradient(0, -106, 0, -44);
    edgeFade.addColorStop(0, 'rgba(20, 18, 24, 0)');
    edgeFade.addColorStop(0.65, 'rgba(20, 18, 24, 0.85)');
    edgeFade.addColorStop(1, INK);
    ctx.strokeStyle = edgeFade;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-19, -104);
    ctx.quadraticCurveTo(-17, -56, -22, -26);
    ctx.moveTo(17, -104);
    ctx.quadraticCurveTo(15, -56, 20, -26);
    ctx.stroke();

    // Back of palm behind tilted cup
    ctx.fillStyle = '#E8A57E';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(-2, -16, 28, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 3 sculpted fingers cradling underside of tilted white cup
    ctx.fillStyle = '#F3BA94';
    for (let f = 0; f < 3; f++) {
      ctx.beginPath();
      ctx.ellipse(-15 + f * 14, 24, 8, 6.2, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Sideways tilted white cup (mouth facing RIGHT — exact match to screenshots 4 & 9!)
    ctx.save();
    ctx.rotate(Math.PI / 2);
    drawWhiteCupBody(ctx, 40, 58, countText, true);
    ctx.restore();
  } else {
    // Upright white cup gripped naturally from the left side (Exact match to screenshots 3, 4, 9!)
    const cupW = opts.isBottom ? 44 : 38;
    const cupH = opts.isBottom ? 68 : 56;

    // 1. Stacked fingertips curling neatly around the right edge of the cup
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK;
    const fingerSpecs = [
      { dy: -8, rx: 8.5, ry: 5.5, fill: '#F7C9A6' },
      { dy: 3, rx: 9.2, ry: 5.8, fill: '#F0B68E' },
      { dy: 14, rx: 8.4, ry: 5.4, fill: '#E39F76' },
      { dy: 24, rx: 7.2, ry: 4.8, fill: '#D58C64' },
    ];
    for (const fg of fingerSpecs) {
      ctx.fillStyle = fg.fill;
      ctx.beginPath();
      ctx.ellipse(cupW * 0.8 + (opts.isBottom ? 1 : 0), fg.dy, fg.rx, fg.ry, 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 2. Smooth tapering forearm extending from left with soft alpha fade-out (NO hard cut-off box!)
    const armX0 = -152;
    const wristX = -cupW * 0.85;
    const armGrad = ctx.createLinearGradient(armX0, 0, wristX + 16, 0);
    armGrad.addColorStop(0, 'rgba(232, 168, 130, 0)');
    armGrad.addColorStop(0.28, 'rgba(244, 191, 155, 0.82)');
    armGrad.addColorStop(0.65, '#F8CAA5');
    armGrad.addColorStop(1, '#F2B892');

    ctx.fillStyle = armGrad;
    ctx.beginPath();
    ctx.moveTo(armX0, -13);
    ctx.quadraticCurveTo(wristX - 24, -13, wristX, -15);
    ctx.lineTo(wristX + 26, -12);
    ctx.lineTo(wristX + 26, 26);
    ctx.quadraticCurveTo(wristX - 18, 25, armX0, 23);
    ctx.closePath();
    ctx.fill();

    // Warm lower forearm shading (adds 3D roundness to the wrist/arm!)
    const armShade = ctx.createLinearGradient(armX0, 8, wristX + 16, 25);
    armShade.addColorStop(0, 'rgba(196, 122, 86, 0)');
    armShade.addColorStop(0.4, 'rgba(196, 122, 86, 0.32)');
    armShade.addColorStop(1, 'rgba(186, 108, 74, 0.48)');
    ctx.fillStyle = armShade;
    ctx.beginPath();
    ctx.moveTo(armX0, 12);
    ctx.lineTo(wristX + 12, 10);
    ctx.lineTo(wristX + 16, 25);
    ctx.lineTo(armX0, 23);
    ctx.closePath();
    ctx.fill();

    // Fading top & bottom forearm contour ink lines
    const inkFade = ctx.createLinearGradient(armX0, 0, wristX - 8, 0);
    inkFade.addColorStop(0, 'rgba(20, 18, 24, 0)');
    inkFade.addColorStop(0.35, 'rgba(20, 18, 24, 0.65)');
    inkFade.addColorStop(1, INK);
    ctx.strokeStyle = inkFade;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(armX0 + 8, -13);
    ctx.quadraticCurveTo(wristX - 24, -13, wristX + 2, -15);
    ctx.moveTo(armX0 + 8, 23);
    ctx.quadraticCurveTo(wristX - 18, 25, wristX + 6, 25);
    ctx.stroke();

    // 3. White paper cup body (text drawn cleanly AFTER thumb so 3-digit counts never clip!)
    drawWhiteCupBody(ctx, cupW, cupH, '', false);

    // 4. Sculpted Natural Hand & Thumb gripping the left wall of the cup (NO overlap on cup number!)
    const palmX = -cupW * 0.94;
    ctx.save();
    ctx.beginPath();
    // Start at top of wrist -> smooth upward curve into thumb tip wrapping onto the cup!
    ctx.moveTo(palmX - 8, -14);
    ctx.bezierCurveTo(palmX + 4, -22, palmX + 20, -17, palmX + 22, -4);
    // Thumb tip curls gently down along cup wall
    ctx.bezierCurveTo(palmX + 23, 3, palmX + 16, 6, palmX + 9, 4);
    // Soft webbing & rounded fleshy heel of palm hugging lower-left cup contour
    ctx.bezierCurveTo(palmX + 14, 10, palmX + 17, 21, palmX + 12, 28);
    ctx.bezierCurveTo(palmX + 5, 32, palmX - 4, 29, palmX - 10, 24);
    ctx.closePath();

    const handGrad = ctx.createLinearGradient(palmX - 8, -18, palmX + 14, 30);
    handGrad.addColorStop(0, '#FBD1B0');
    handGrad.addColorStop(0.55, '#F4BD97');
    handGrad.addColorStop(1, '#DC936D');
    ctx.fillStyle = handGrad;
    ctx.fill();

    // Soft thumb highlight
    ctx.fillStyle = 'rgba(255, 240, 224, 0.55)';
    ctx.beginPath();
    ctx.ellipse(palmX + 9, -9, 6, 3, 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Clean cartoon outer outline (open on the wrist side so it merges seamlessly into the forearm!)
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(palmX - 6, -15);
    ctx.bezierCurveTo(palmX + 4, -22, palmX + 20, -17, palmX + 22, -4);
    ctx.bezierCurveTo(palmX + 23, 3, palmX + 16, 6, palmX + 7, 3);
    ctx.stroke();

    // Lower palm heel outline
    ctx.beginPath();
    ctx.moveTo(palmX + 9, 5);
    ctx.bezierCurveTo(palmX + 15, 11, palmX + 17, 21, palmX + 12, 28);
    ctx.bezierCurveTo(palmX + 5, 32, palmX - 3, 29, palmX - 9, 24);
    ctx.stroke();

    // Subtle natural thumb-pad crease line
    ctx.strokeStyle = '#BA724E';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(palmX + 1, 1);
    ctx.quadraticCurveTo(palmX + 4, 11, palmX, 18);
    ctx.stroke();
    ctx.restore();

    // 5. Crisp bold outlined counter ALWAYS centered & unobstructed on top of the white cup!
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${countText.length > 3 ? 23 : 29}px ${FONT}`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6.5;
    ctx.strokeStyle = INK;
    ctx.strokeText(countText, 4, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(countText, 4, 8);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * 1:1 Authentic Cup Heroes Grey Cartoon Pointing Hand Cursor (Exact match to Screenshot 3!)
 */
export function drawPointingHandCursor(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  const pulse = Math.sin(time * 5.2);
  const bob = pulse * 4.5;
  const tapScale = 1 - Math.max(0, pulse) * 0.06;

  ctx.save();
  ctx.translate(x, y + bob);

  // Subtle animated tap ripple ring near fingertip
  const ringT = (time * 1.15) % 1;
  ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - ringT) * 0.45})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(-14, -24, 6 + ringT * 16, 0, Math.PI * 2);
  ctx.stroke();

  ctx.scale(tapScale, tapScale);
  ctx.rotate(-0.22);

  // Cartoon gloved/silver-grey pointing hand silhouette (Index finger + 3 curled fingers + thumb)
  const handGrad = ctx.createLinearGradient(-16, -30, 18, 24);
  handGrad.addColorStop(0, '#D4D8DF');
  handGrad.addColorStop(0.55, '#B7BDC7');
  handGrad.addColorStop(1, '#8F96A2');

  ctx.fillStyle = handGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.beginPath();
  // Start at base of wrist left
  ctx.moveTo(-12, 20);
  // Thumb jutting out on left
  ctx.bezierCurveTo(-24, 18, -26, 4, -15, 2);
  ctx.lineTo(-10, 4);
  // Extended pointing index finger going straight up-left
  ctx.lineTo(-13, -24);
  ctx.bezierCurveTo(-13, -32, -2, -32, -1, -24);
  ctx.lineTo(1, -6);
  // Curled middle finger bump
  ctx.bezierCurveTo(3, -13, 11, -12, 11, -4);
  // Curled ring finger bump
  ctx.bezierCurveTo(13, -10, 20, -8, 19, 0);
  // Curled pinky bump
  ctx.bezierCurveTo(22, -3, 26, 2, 22, 10);
  // Rounded right palm & bottom wrist
  ctx.bezierCurveTo(20, 20, 11, 24, 0, 24);
  ctx.bezierCurveTo(-6, 24, -10, 22, -12, 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle finger crease lines between curled knuckles
  ctx.strokeStyle = '#525864';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(1, -5);
  ctx.lineTo(2, 2);
  ctx.moveTo(10, -3);
  ctx.lineTo(10, 4);
  ctx.moveTo(17, 1);
  ctx.lineTo(16, 7);
  ctx.stroke();

  // Crisp light catchlight on pointing finger
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-9, -22);
  ctx.lineTo(-8, -10);
  ctx.stroke();

  ctx.restore();
}

function drawWhiteCupBody(
  ctx: CanvasRenderingContext2D,
  halfTopW: number,
  halfH: number,
  countText: string,
  keepTextUpright: boolean,
): void {
  const halfBotW = halfTopW * 0.72;

  // Tapered cup body
  ctx.beginPath();
  ctx.moveTo(-halfTopW, -halfH * 0.76);
  ctx.lineTo(halfTopW, -halfH * 0.76);
  ctx.lineTo(halfBotW, halfH * 0.85);
  ctx.quadraticCurveTo(0, halfH * 0.98, -halfBotW, halfH * 0.85);
  ctx.closePath();

  const bodyGrad = ctx.createLinearGradient(-halfTopW, 0, halfTopW, 0);
  bodyGrad.addColorStop(0, '#E2E6EC');
  bodyGrad.addColorStop(0.28, '#FFFFFF');
  bodyGrad.addColorStop(0.74, '#F1F4F8');
  bodyGrad.addColorStop(1, '#C5CCD6');
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = INK;
  ctx.stroke();

  // Vertical subtle highlight band on cup
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.moveTo(-halfTopW * 0.48, -halfH * 0.62);
  ctx.lineTo(-halfTopW * 0.2, -halfH * 0.62);
  ctx.lineTo(-halfBotW * 0.25, halfH * 0.74);
  ctx.lineTo(-halfBotW * 0.52, halfH * 0.74);
  ctx.closePath();
  ctx.fill();

  // Rolled top white cup rim
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, -halfH * 0.78, halfTopW + 5, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Dark inner cup opening
  ctx.fillStyle = '#313236';
  ctx.beginPath();
  ctx.ellipse(0, -halfH * 0.78, halfTopW - 3, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp big bold white outlined counter
  ctx.save();
  if (keepTextUpright) {
    ctx.rotate(-Math.PI / 2);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${countText.length > 3 ? 24 : 30}px ${FONT}`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 6.5;
  ctx.strokeStyle = INK;
  ctx.strokeText(countText, 0, keepTextUpright ? 2 : 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(countText, 0, keepTextUpright ? 2 : 8);
  ctx.restore();
}

export class OriginalCupRenderer {
  private ctx: CanvasRenderingContext2D;
  private camZoom = 1.42;
  private camFocusX = 216;
  private camGroundY = 430;

  constructor(canvas: HTMLCanvasElement) {
    // Opaque canvas: every frame paints a full background, so skip alpha compositing.
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;
  }

  private updateCamera(
    phase: GamePhase,
    state?: OriginalCupRenderState,
  ): { zoom: number; focusX: number; groundY: number; surfaceBottomScreenY: number } {
    // Closer, roomier battle view: bigger fighters standing on a wide path
    let targetZoom = 1.28;
    let targetFocusX = 208;
    let targetGroundY = 470;
    // Keep every living enemy on screen: zoom out / pan when a wave is wide
    if (state && phase === 'combat') {
      const alive = state.enemies.filter((e) => !e.dead);
      if (alive.length) {
        const minX = Math.min(state.heroX, ...alive.map((e) => e.x)) - 60;
        const maxX = Math.max(...alive.map((e) => e.x + (e.isBoss ? 70 : 40) * e.scale));
        const visHalf = STAGE_W / 2 / targetZoom;
        if (maxX > targetFocusX + visHalf || minX < targetFocusX - visHalf) {
          targetZoom = Math.max(1.0, Math.min(1.28, STAGE_W / Math.max(1, maxX - minX)));
          const half = STAGE_W / 2 / targetZoom;
          targetFocusX = Math.max(minX + half, Math.min(maxX - half, (minX + maxX) / 2));
          targetFocusX = Math.max(half, Math.min(STAGE_W - half, targetFocusX));
        }
      }
    }

    if (phase === 'intro_story' || phase === 'chapter_clear') {
      targetZoom = 1.34;
      targetFocusX = 216;
      targetGroundY = 470;
    } else if (phase === 'shop') {
      targetZoom = 1.0;
      targetFocusX = 220;
      targetGroundY = 304;
    }

    const ease = 0.12;
    this.camZoom += (targetZoom - this.camZoom) * ease;
    this.camFocusX += (targetFocusX - this.camFocusX) * ease;
    this.camGroundY += (targetGroundY - this.camGroundY) * ease;

    const surfaceBottomScreenY = this.camGroundY + (SURFACE_BOTTOM_Y - GROUND_Y) * this.camZoom;
    return {
      zoom: this.camZoom,
      focusX: this.camFocusX,
      groundY: this.camGroundY,
      surfaceBottomScreenY,
    };
  }

  render(state: OriginalCupRenderState): void {
    const { ctx } = this;
    ctx.save();
    ctx.clearRect(0, 0, STAGE_W, STAGE_H);
    ctx.translate(state.shakeX, state.shakeY);

    let cam: { zoom: number; focusX: number; groundY: number; surfaceBottomScreenY: number } | null = null;

    if (state.phase === 'pour') {
      if (state.archery) state.archery.render(ctx);
      else this.drawUndergroundPourCavern(ctx, state);
    } else {
      cam = this.updateCamera(state.phase, state);
      const splitY = state.phase === 'shop' ? Math.min(STAGE_H, Math.max(SURFACE_BOTTOM_Y - 12, cam.surfaceBottomScreenY)) : STAGE_H;

      // 1. Clean Midnight-Slate Subterranean Stone Backdrop below the forest edge
      drawUndergroundCavern(ctx, splitY - 6, STAGE_H - splitY + 6, false);

      // 2. Zoomed-In Surface Forest + Characters (crisp pixel-art close-up!)
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, STAGE_W, splitY);
      ctx.clip();
      ctx.translate(STAGE_W * 0.5, cam.groundY);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.focusX, -GROUND_Y);
      this.drawPaintedSurfaceBiome(ctx, state);
      if (state.cave) this.drawCaveTint(ctx, state.time);
      this.drawWorldActors(ctx, state);
      ctx.restore();

      // 3. Seamless Mossy-Slate Transition Ledge
      this.drawSoilOverhangLip(ctx, splitY);

      // Subtle dim scrim over top battlefield during Shop
      if (state.phase === 'shop') {
        ctx.fillStyle = 'rgba(12, 18, 28, 0.34)';
        ctx.fillRect(0, 0, STAGE_W, splitY);
      }
    }

    // Wave transition: speed streaks + sliding "DALGA N" banner while the hero marches on
    if (state.phase === 'walk' && state.stage >= 1) this.drawWaveTransition(ctx, state);

    // Shared Particles (mapped into camera space when on surface)
    ctx.save();
    if (cam) {
      ctx.translate(STAGE_W * 0.5, cam.groundY);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.focusX, -GROUND_Y);
    }
    this.drawParticles(ctx, state.particles);

    // Floating combat numbers: overshoot pop-in (easeOutBack), drift, then fade
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = `800 22px ${FONT}`;
    for (const ft of state.floatingTexts) {
      const age = 1 - ft.life / ft.maxLife;
      const a = Math.min(1, (ft.life / ft.maxLife) * 1.8);
      if (a <= 0) continue;
      const k = Math.min(1, age / 0.16);
      const pop = k < 1 ? 0.45 + 0.55 * easeOutBack(k) : 1;
      const sc = ft.scale * pop;
      ctx.save();
      ctx.translate(ft.x, ft.y);
      ctx.scale(sc, sc);
      ctx.globalAlpha = a;
      // cheap drop shadow (no shadowBlur): dark copy offset down
      ctx.fillStyle = 'rgba(10, 8, 14, 0.55)';
      ctx.fillText(ft.text, 0, 3);
      ctx.lineWidth = 5;
      ctx.strokeStyle = INK;
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }
    ctx.restore();

    // Post: biome colour grade + vignette (one cached bitmap), then impact flash
    if (cam && state.phase !== 'shop') this.drawGradeAndVignette(ctx, state.chapter);
    if (state.cave && state.phase !== 'shop') this.drawCaveOverlay(ctx, state.time);
    if (state.screenFlash && state.screenFlash > 0.01) this.drawScreenFlash(ctx, state.screenFlash, state.screenFlashColor || '#FFFFFF');

    ctx.restore();
  }

  /** Batched particle pass: dots grouped by colour, sparks additive, rings stroked, dust soft. No per-particle save/restore. */
  private drawParticles(ctx: CanvasRenderingContext2D, parts: Particle[]): void {
    if (parts.length === 0) return;
    const TAU = Math.PI * 2;
    // 1) plain dots + dust
    let lastColor = '';
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      const kind = p.kind;
      if (kind === 'spark' || kind === 'ring') continue;
      const a = p.life / p.maxLife;
      if (kind === 'dust') {
        ctx.globalAlpha = a * 0.55;
        if (lastColor !== p.color) { ctx.fillStyle = p.color; lastColor = p.color; }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (1.6 - a * 0.6), 0, TAU);
        ctx.fill();
        continue;
      }
      ctx.globalAlpha = a;
      if (lastColor !== p.color) { ctx.fillStyle = p.color; lastColor = p.color; }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * a, 0, TAU);
      ctx.fill();
    }
    // 2) sparks + rings, additive glow
    const prevOp = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    lastColor = '';
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.kind === 'spark') {
        const a = p.life / p.maxLife;
        ctx.globalAlpha = Math.min(1, a * 1.4);
        if (lastColor !== p.color) { ctx.strokeStyle = p.color; lastColor = p.color; }
        ctx.lineWidth = p.r * (0.6 + a * 0.6);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
        ctx.stroke();
      } else if (p.kind === 'ring') {
        const a = p.life / p.maxLife;
        const t = 1 - a;
        const rad = p.r * (0.25 + 0.75 * (1 - (1 - t) * (1 - t)));
        ctx.globalAlpha = a * 0.85;
        if (lastColor !== p.color) { ctx.strokeStyle = p.color; lastColor = p.color; }
        ctx.lineWidth = 2 + 6 * a;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = prevOp;
    ctx.globalAlpha = 1;
  }

  private gradeCache: { key: string; c: HTMLCanvasElement } | null = null;
  /** Per-season light grade (warm top light / cool shade) + soft vignette baked ONCE into a canvas; one drawImage per frame. */
  private drawGradeAndVignette(ctx: CanvasRenderingContext2D, chapter: number): void {
    const season = getSeasonBiome(chapter).season;
    const key = `g${season}`;
    if (!this.gradeCache || this.gradeCache.key !== key) {
      const c = document.createElement('canvas');
      c.width = STAGE_W / 2;
      c.height = STAGE_H / 2;
      const g = c.getContext('2d');
      if (!g) return;
      const W = c.width, H = c.height;
      // [top light, bottom shade, vignette strength]
      const looks: Record<number, [string, string, number]> = {
        1: ['rgba(255, 236, 170, 0.16)', 'rgba(10, 40, 30, 0.18)', 0.42],
        2: ['rgba(255, 170, 90, 0.16)', 'rgba(60, 20, 10, 0.2)', 0.44],
        3: ['rgba(170, 150, 255, 0.12)', 'rgba(10, 8, 40, 0.26)', 0.52],
        4: ['rgba(200, 235, 255, 0.18)', 'rgba(20, 40, 70, 0.2)', 0.4],
        5: ['rgba(255, 140, 70, 0.14)', 'rgba(40, 6, 6, 0.26)', 0.5],
        6: ['rgba(200, 255, 220, 0.12)', 'rgba(8, 30, 30, 0.22)', 0.46],
        7: ['rgba(255, 210, 160, 0.14)', 'rgba(30, 10, 40, 0.24)', 0.48],
        8: ['rgba(255, 220, 150, 0.2)', 'rgba(90, 40, 10, 0.2)', 0.42],
      };
      const [top, bot, vig] = looks[season] || looks[1];
      const lg = g.createLinearGradient(0, 0, 0, H * 0.75);
      lg.addColorStop(0, top);
      lg.addColorStop(0.45, 'rgba(0,0,0,0)');
      lg.addColorStop(1, bot);
      g.fillStyle = lg;
      g.fillRect(0, 0, W, H);
      const rg = g.createRadialGradient(W / 2, H * 0.36, W * 0.28, W / 2, H * 0.4, Math.hypot(W, H) * 0.62);
      rg.addColorStop(0, 'rgba(0,0,0,0)');
      rg.addColorStop(0.7, `rgba(6, 4, 12, ${vig * 0.35})`);
      rg.addColorStop(1, `rgba(6, 4, 12, ${vig})`);
      g.fillStyle = rg;
      g.fillRect(0, 0, W, H);
      this.gradeCache = { key, c };
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const cw = ctx.canvas.width, ch = ctx.canvas.height;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.gradeCache.c, 0, 0, cw, ch);
    ctx.restore();
  }

  /** A bat dives at the hero during the ZIPLA! prompt; after a dodge it swoops away, after a hit it flaps off. */
  private drawDivingBat(ctx: CanvasRenderingContext2D, state: OriginalCupRenderState): void {
    const d = state.qteDive!;
    const hx = state.heroX;
    const hy = GROUND_Y - 40;
    let x: number;
    let y: number;
    let ang = 0.6;
    if (d.result === 'none') {
      const t = Math.min(1, d.t);
      x = hx + 150 - t * 140;
      y = -40 + t * (hy + 30) - Math.sin(t * Math.PI) * 30;
    } else {
      const t = Math.min(1, d.since / 0.7);
      x = hx + 10 - t * (d.result === 'dodged' ? 160 : 60);
      y = hy - (d.result === 'dodged' ? 10 - t * 10 + t * t * -120 : 20 + t * 130);
      ang = d.result === 'dodged' ? -0.2 : -0.6;
      if (t >= 1) return;
    }
    const flap = Math.sin(state.time * 30) * 0.9;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    const px = 2.2;
    const R = (a: number, b: number, w: number, h: number, c: string): void => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(a * px), Math.round(b * px), Math.ceil(w * px), Math.ceil(h * px));
    };
    // wings
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      ctx.rotate(flap * 0.5);
      R(2, -2, 7, 2, '#1e1b2e');
      R(4, 0, 6, 2, '#2e2a44');
      R(7, 2, 3, 1, '#1e1b2e');
      R(3, -3, 2, 1, '#4c4670');
      ctx.restore();
    }
    // body + eyes + fangs
    R(-2, -3, 4, 6, '#2e2a44');
    R(-2, -5, 1, 2, '#2e2a44');
    R(1, -5, 1, 2, '#2e2a44');
    R(-1.5, -2, 1, 1, '#ef4444');
    R(0.5, -2, 1, 1, '#ef4444');
    R(-1, 1, 0.7, 1, '#f8fafc');
    R(0.4, 1, 0.7, 1, '#f8fafc');
    ctx.restore();
    // incoming warning shadow on the ground
    if (d.result === 'none') {
      ctx.fillStyle = `rgba(239, 68, 68, ${0.15 + 0.25 * d.t})`;
      ctx.beginPath();
      ctx.ellipse(hx, GROUND_Y + 2, 26 - d.t * 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** Wolf claw marks / boar rock spikes where an enemy struck. */
  private drawAttackFx(ctx: CanvasRenderingContext2D, state: OriginalCupRenderState): void {
    for (const f of state.attackFx ?? []) {
      const a = Math.max(0, Math.min(1, f.life / 0.55));
      ctx.save();
      ctx.globalAlpha = Math.min(1, a * 1.6);
      if (f.kind === 'claw') {
        // three bright slashes, drawn on quickly
        const grow = Math.min(1, (1 - a) * 4 + 0.15);
        ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const ox = f.x - 12 + i * 10;
          const oy = f.y - 30;
          ctx.strokeStyle = '#141218';
          ctx.lineWidth = 6;
          ctx.beginPath();
          ctx.moveTo(ox + 10, oy);
          ctx.lineTo(ox + 10 - 22 * grow, oy + 34 * grow);
          ctx.stroke();
          ctx.strokeStyle = i === 1 ? '#fef2f2' : '#fca5a5';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(ox + 10, oy);
          ctx.lineTo(ox + 10 - 22 * grow, oy + 34 * grow);
          ctx.stroke();
        }
      } else {
        // rock spikes bursting out of the ground under the hero
        const rise = Math.min(1, (1 - a) * 5);
        const sink = a < 0.35 ? a / 0.35 : 1;
        const h0 = 26 * rise * sink;
        const spikes = [-16, -5, 6, 16];
        spikes.forEach((dx, i) => {
          const hh = h0 * (i % 2 ? 1 : 0.72);
          const bx = f.x + dx;
          const by = GROUND_Y + 4;
          ctx.fillStyle = '#141218';
          ctx.beginPath();
          ctx.moveTo(bx - 7, by);
          ctx.lineTo(bx, by - hh - 2);
          ctx.lineTo(bx + 7, by);
          ctx.fill();
          ctx.fillStyle = '#78716c';
          ctx.beginPath();
          ctx.moveTo(bx - 5, by);
          ctx.lineTo(bx, by - hh);
          ctx.lineTo(bx + 5, by);
          ctx.fill();
          ctx.fillStyle = '#a8a29e';
          ctx.beginPath();
          ctx.moveTo(bx - 1, by - hh * 0.2);
          ctx.lineTo(bx, by - hh);
          ctx.lineTo(bx + 2, by - hh * 0.25);
          ctx.fill();
        });
        // dust
        ctx.fillStyle = 'rgba(168, 162, 158, 0.7)';
        for (let i = 0; i < 6; i++) ctx.fillRect(f.x - 24 + i * 9, GROUND_Y - (1 - a) * 18 - (i % 2) * 4, 3, 3);
      }
      ctx.restore();
    }
  }

  /** Pet: trots behind the hero, and plays its own attack (lunge, dive, shot, breath, beam, buff). */
  private drawPetWithAttack(ctx: CanvasRenderingContext2D, state: OriginalCupRenderState): void {
    const id = state.petId as string;
    const sc = CHAR_SCALE * 2.2 * (1 + 0.04 * ((state.petLevel ?? 1) - 1));
    const homeX = state.heroX - (id === 'icedragon' ? 22 : 42);
    const homeY = GROUND_Y + 2;
    const pa = state.petAnim;
    let px = homeX;
    let py = homeY;
    let atk = 0;
    let alpha = 1;
    let moving = state.heroIsWalking;
    const ease = (v: number): number => 1 - (1 - v) * (1 - v);
    if (pa) {
      const f = Math.min(1, pa.t / pa.dur);
      const travel = pa.style === 'dash' || pa.style === 'pounce' || pa.style === 'dive' || pa.style === 'phase' || pa.style === 'hop';
      if (travel) {
        const out = f < 0.4 ? ease(f / 0.4) : f < 0.55 ? 1 : 1 - ease((f - 0.55) / 0.45);
        const reach = pa.style === 'hop' ? 0.45 : 1;
        px = homeX + (pa.tx - homeX) * out * reach;
        if (pa.style === 'pounce' || pa.style === 'hop') py = homeY - Math.sin(out * Math.PI) * (pa.style === 'hop' ? 26 : 48);
        if (pa.style === 'dive') py = homeY - Math.sin(out * Math.PI) * 34 + out * 10;
        if (pa.style === 'phase') alpha = 1 - Math.sin(out * Math.PI) * 0.85;
        atk = f > 0.32 && f < 0.62 ? 1 : 0;
        moving = f < 0.4 || f > 0.55;
      } else {
        const kick = f < 0.5 ? Math.sin((f / 0.5) * Math.PI) : 0;
        px = homeX - kick * 6;
        atk = f < 0.55 ? 1 : 0;
        moving = false;
      }
    }
    drawPet(ctx, id, px, py, state.time, sc, { moving, attack: atk, alpha });
    if (pa) this.drawPetAttackFx(ctx, pa, homeX, homeY, sc, state.time);
  }

  private drawPetAttackFx(
    ctx: CanvasRenderingContext2D,
    pa: NonNullable<OriginalCupRenderState['petAnim']>,
    homeX: number,
    homeY: number,
    sc: number,
    time: number,
  ): void {
    const f = Math.min(1, pa.t / pa.dur);
    const big = pa.ult ? 1.5 : 1;
    const mouthX = homeX + 22 * sc * 0.45;
    const mouthY = homeY - 30;
    const targets = pa.targets.length ? pa.targets : [{ x: pa.tx, y: pa.ty }];
    ctx.save();
    const burst = (x: number, y: number, q: number, color: string): void => {
      // pixel star burst at the hit point
      ctx.globalAlpha = 1 - q;
      ctx.fillStyle = color;
      const r = (8 + q * 22) * big;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ctx.fillRect(Math.round(x + Math.cos(a) * r) - 2, Math.round(y + Math.sin(a) * r) - 2, 4, 4);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6);
      ctx.globalAlpha = 1;
    };
    if (pa.style === 'dash' || pa.style === 'pounce' || pa.style === 'dive' || pa.style === 'phase' || pa.style === 'hop') {
      if (f > 0.34 && f < 0.75) {
        const q = (f - 0.34) / 0.41;
        for (const t of targets) {
          if (pa.style === 'pounce' || pa.style === 'dive') {
            // three claw slashes
            ctx.strokeStyle = pa.color;
            ctx.lineWidth = 3 * big;
            ctx.globalAlpha = 1 - q;
            for (let k = -1; k <= 1; k++) {
              ctx.beginPath();
              ctx.moveTo(t.x - 16 * big + k * 8, t.y - 18 * big);
              ctx.lineTo(t.x + 10 * big + k * 8, t.y + 14 * big);
              ctx.stroke();
            }
            ctx.globalAlpha = 1;
          }
          burst(t.x, t.y, q, pa.color);
        }
      }
    } else if (pa.style === 'shoot') {
      const t = targets[0];
      const fly = Math.min(1, Math.max(0, (f - 0.08) / 0.34));
      if (f < 0.42) {
        const x = mouthX + (t.x - mouthX) * fly;
        const y = mouthY + (t.y - mouthY) * fly - Math.sin(fly * Math.PI) * 18;
        for (let k = 1; k <= 5; k++) {
          const b = Math.max(0, fly - k * 0.04);
          ctx.globalAlpha = 0.5 - k * 0.08;
          ctx.fillStyle = pa.color;
          const s = 7 - k;
          ctx.fillRect(Math.round(mouthX + (t.x - mouthX) * b) - s / 2, Math.round(mouthY + (t.y - mouthY) * b - Math.sin(b * Math.PI) * 18) - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1.6 * big, 1.6 * big);
        if (pa.shot === 'ice') {
          ctx.rotate(Math.atan2(t.y - mouthY, t.x - mouthX));
          ctx.fillStyle = '#e0f7ff';
          ctx.beginPath();
          ctx.moveTo(12, 0);
          ctx.lineTo(-6, -5);
          ctx.lineTo(-2, 0);
          ctx.lineTo(-6, 5);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#67e8f9';
          ctx.fillRect(-4, -1, 10, 2);
        } else {
          const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 10);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.4, pa.shot === 'fire' ? '#fdba74' : '#fde68a');
          g.addColorStop(1, pa.shot === 'fire' ? 'rgba(234,88,12,0)' : 'rgba(234,179,8,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, 10, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (f < 0.7) burst(t.x, t.y, (f - 0.42) / 0.28, pa.color);
    } else if (pa.style === 'breath') {
      // a cone of shards / flames rolling over every target
      const live = f > 0.12 && f < 0.75;
      if (live) {
        for (const t of targets) {
          for (let k = 0; k < 14; k++) {
            const ph = ((time * 2.6 + k / 14) % 1 + 1) % 1;
            const sx = mouthX + (t.x - mouthX) * ph + Math.sin(k * 7.1 + time * 9) * 10 * ph;
            const sy = mouthY + (t.y - mouthY) * ph + Math.cos(k * 3.7 + time * 7) * 12 * ph;
            const s = 3 + ph * 5;
            ctx.globalAlpha = 0.9 - ph * 0.5;
            ctx.fillStyle = k % 3 === 0 ? '#ffffff' : pa.color;
            if (pa.shot === 'ice') {
              ctx.save();
              ctx.translate(sx, sy);
              ctx.rotate(k + time * 4);
              ctx.fillRect(-s / 2, -1, s, 2);
              ctx.fillRect(-1, -s / 2, 2, s);
              ctx.restore();
            } else ctx.fillRect(Math.round(sx - s / 2), Math.round(sy - s / 2), s, s);
          }
        }
        ctx.globalAlpha = 1;
      }
      if (f > 0.45 && f < 0.85) for (const t of targets) burst(t.x, t.y, (f - 0.45) / 0.4, pa.color);
    } else if (pa.style === 'beam') {
      const t = targets[0];
      if (f > 0.15 && f < 0.65) {
        const w = (4 + Math.sin(time * 40) * 1.5) * big;
        ctx.strokeStyle = pa.color;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = w * 2.6;
        ctx.beginPath();
        ctx.moveTo(mouthX, mouthY - 20);
        ctx.lineTo(t.x, t.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = w;
        ctx.stroke();
      }
      if (f > 0.35 && f < 0.75) burst(t.x, t.y, (f - 0.35) / 0.4, pa.color);
    } else if (pa.style === 'buff') {
      // ring + rising sparkles around the hero
      const q = Math.min(1, f / 0.7);
      const hx = homeX + 42;
      ctx.strokeStyle = pa.color;
      ctx.globalAlpha = 1 - q;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(hx, homeY - 4, 18 + q * 40, 6 + q * 12, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const sx = hx - 24 + ((k * 13) % 48);
        const sy = homeY - 10 - q * (50 + (k % 3) * 14);
        ctx.fillStyle = k % 2 ? '#ffffff' : pa.color;
        ctx.fillRect(Math.round(sx), Math.round(sy), 3, 3);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  /** Frozen Cave: a narrow ice tunnel painted over the backdrop (world space, behind the characters). */
  private drawCaveTint(ctx: CanvasRenderingContext2D, time = 0): void {
    const top = -900;
    const floor = GROUND_Y - 6;
    const ceil = GROUND_Y - CAVE_CEIL; // ceiling line (kept below the HUD)
    const L = -420;
    const R = STAGE_W + 420;
    const px = 3;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // back of the cave
    const bg = ctx.createLinearGradient(0, ceil, 0, floor);
    bg.addColorStop(0, '#07142e');
    bg.addColorStop(0.6, '#0d2a55');
    bg.addColorStop(1, '#16457a');
    ctx.fillStyle = bg;
    ctx.fillRect(L, top, R - L, floor - top + 2);
    // glowing ice crystal clusters in the back wall
    const cluster = (cx: number, cy: number, sc: number): void => {
      const shards: Array<[number, number, number]> = [[-10, 26, 7], [0, 38, 9], [11, 30, 7], [18, 20, 5], [-18, 18, 5]];
      for (const [dx, h, w] of shards) {
        const x0 = cx + dx * sc;
        const hh = h * sc;
        const ww = w * sc;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.beginPath();
        ctx.moveTo(x0 - ww / 2, cy);
        ctx.lineTo(x0, cy - hh);
        ctx.lineTo(x0 + ww / 2, cy);
        ctx.fill();
        ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
        ctx.beginPath();
        ctx.moveTo(x0 - ww / 4, cy);
        ctx.lineTo(x0, cy - hh * 0.9);
        ctx.lineTo(x0 + 1, cy);
        ctx.fill();
      }
      const gl = ctx.createRadialGradient(cx, cy - 14 * sc, 2, cx, cy - 14 * sc, 50 * sc);
      gl.addColorStop(0, `rgba(125, 211, 252, ${0.22 + 0.06 * Math.sin(time * 2 + cx)})`);
      gl.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = gl;
      ctx.fillRect(cx - 60 * sc, cy - 70 * sc, 120 * sc, 80 * sc);
    };
    cluster(110, floor - 2, 1.1);
    cluster(250, floor - 6, 0.8);
    cluster(360, floor - 2, 1.3);
    // jagged side walls: the tunnel is narrow, a little wider in the middle
    const wall = (side: -1 | 1): void => {
      ctx.fillStyle = '#0a1d3d';
      ctx.beginPath();
      const edge = side < 0 ? 14 : STAGE_W - 14;
      const outer = side < 0 ? L : R;
      ctx.moveTo(outer, ceil - 40);
      for (let y = ceil - 40; y <= floor; y += 12) {
        const bulge = Math.sin((y - ceil) * 0.05) * 10 + ((y * 7) % 9);
        const inward = 26 - ((y - ceil) / (floor - ceil)) * 20; // narrower near the top
        ctx.lineTo(edge - side * (inward + bulge), y);
      }
      ctx.lineTo(outer, floor);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
    };
    wall(-1);
    wall(1);
    // ceiling band
    ctx.fillStyle = '#081732';
    ctx.fillRect(L, top, R - L, ceil - top);
    ctx.fillStyle = '#123366';
    for (let x = L; x < R; x += px * 4) {
      const d = ((x * 13) % 7) * px;
      ctx.fillRect(x, ceil - px, px * 4, px + d * 0.5);
    }
    // stalactites hanging from the ceiling (pixel steps), never above the ceiling line
    for (let i = 0; i < 16; i++) {
      const x = 8 + ((i * 29 + 11) % (STAGE_W - 16));
      const len = 18 + ((i * 37) % 34);
      const w = 8 + ((i * 13) % 9);
      for (let y = 0; y < len; y += px) {
        const t = y / len;
        const half = Math.max(1.5, (w / 2) * (1 - t));
        ctx.fillStyle = t < 0.2 ? '#123366' : t < 0.75 ? '#5fa8d3' : '#d6f1ff';
        ctx.fillRect(Math.round(x - half), Math.round(ceil + y), Math.round(half * 2), px);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(Math.round(x - 2), ceil + 2, 2, Math.round(len * 0.55));
      // occasional drip
      const dt = ((time * 0.5 + i * 0.37) % 1);
      if (i % 3 === 0) {
        ctx.fillStyle = `rgba(186, 230, 253, ${1 - dt})`;
        ctx.fillRect(Math.round(x - 1), Math.round(ceil + len + dt * (floor - ceil - len)), 2, 3);
      }
    }
    // cold light along the floor
    const fl = ctx.createLinearGradient(0, floor - 60, 0, floor);
    fl.addColorStop(0, 'rgba(56, 189, 248, 0)');
    fl.addColorStop(1, 'rgba(56, 189, 248, 0.18)');
    ctx.fillStyle = fl;
    ctx.fillRect(L, floor - 60, R - L, 60);
    ctx.restore();
  }

  /** Frozen Cave: dark icy tint, stalactites hanging from the top, drifting ice dust. */
  private drawCaveOverlay(ctx: CanvasRenderingContext2D, time: number): void {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const k = ctx.canvas.width / STAGE_W;
    const px = Math.max(2, Math.round(2 * k));
    ctx.fillStyle = 'rgba(200, 240, 255, 0.7)';
    for (let i = 0; i < 26; i++) {
      const x = (((i * 71 + time * (8 + (i % 5) * 3)) % STAGE_W) + STAGE_W) % STAGE_W;
      const y = (((i * 113 + time * (14 + (i % 4) * 6)) % STAGE_H) + STAGE_H) % STAGE_H;
      ctx.fillRect(Math.round(x * k), Math.round(y * k), px, px);
    }
    ctx.restore();
  }

  private hurtVignette: HTMLCanvasElement | null = null;
  private drawScreenFlash(ctx: CanvasRenderingContext2D, amount: number, color: string): void {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const cw = ctx.canvas.width, ch = ctx.canvas.height;
    if (color === '#EF4444') {
      if (!this.hurtVignette) {
        const c = document.createElement('canvas');
        // Square gradient stretched to the screen → elliptical edge glow that reaches the long sides too
        c.width = 128;
        c.height = 128;
        const g = c.getContext('2d');
        if (g) {
          const rg = g.createRadialGradient(64, 64, 26, 64, 64, 70);
          rg.addColorStop(0, 'rgba(220, 38, 38, 0)');
          rg.addColorStop(0.55, 'rgba(220, 38, 38, 0.35)');
          rg.addColorStop(1, 'rgba(200, 20, 20, 0.95)');
          g.fillStyle = rg;
          g.fillRect(0, 0, c.width, c.height);
        }
        this.hurtVignette = c;
      }
      ctx.globalAlpha = Math.min(1, amount);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this.hurtVignette, 0, 0, cw, ch);
    } else {
      ctx.globalAlpha = Math.min(0.6, amount * 0.55);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, cw, ch);
    }
    ctx.restore();
  }

  /** Real Legacy-Fantasy Multi-Biome Parallax Map (with fallback!) */
  private drawPaintedSurfaceBiome(ctx: CanvasRenderingContext2D, state: OriginalCupRenderState): void {
    if (drawLegacyForestMap(ctx, STAGE_W, SURFACE_BOTTOM_Y, state.scrollX, state.chapter, state.time)) {
      // Unified biome floor the characters actually walk on
      drawBiomeGround(ctx, getSeasonBiome(state.chapter).season, -320, STAGE_W + 320, GROUND_Y - 8, GROUND_Y + 420, state.scrollX);
      if (state.signpostX !== null && state.phase === 'walk') this.drawWaveSignpost(ctx, state.signpostX, state.signpostLabel);
      return;
    }
    const biomeIdx = (state.chapter - 1) % 5;
    const palettes = [
      // Ch 1: Yeşil Orman (Exact Wonder Wood screenshot palette!)
      {
        skyTop: '#4CB4FF',
        skyBot: '#CFF4FF',
        farHill: '#5EB9C2',
        midHill: '#3F9689',
        trunk: '#9B6552',
        canopyDark: '#266B60',
        canopyLight: '#58A76B',
        grassTop: '#96C948',
        grassBot: '#7DB237',
        road: '#DFC592',
        roadInner: '#D1B37B',
      },
      // Ch 2: Kızıl Kanyon
      {
        skyTop: '#F97316',
        skyBot: '#FDE68A',
        farHill: '#C2593E',
        midHill: '#9A3F2B',
        trunk: '#6B341E',
        canopyDark: '#7C2D12',
        canopyLight: '#B45309',
        grassTop: '#D9914A',
        grassBot: '#B86E32',
        road: '#ECC89A',
        roadInner: '#D6AA72',
      },
      // Ch 3: Karanlık Zindan
      {
        skyTop: '#312E81',
        skyBot: '#818CF8',
        farHill: '#4338CA',
        midHill: '#3730A3',
        trunk: '#3B2F4A',
        canopyDark: '#1E1B4B',
        canopyLight: '#4C1D95',
        grassTop: '#5B6285',
        grassBot: '#434866',
        road: '#94A3B8',
        roadInner: '#76859C',
      },
      // Ch 4: Buzul Vadi
      {
        skyTop: '#0EA5E9',
        skyBot: '#E0F2FE',
        farHill: '#7DD3FC',
        midHill: '#38BDF8',
        trunk: '#64748B',
        canopyDark: '#0369A1',
        canopyLight: '#7DD3FC',
        grassTop: '#BAE6FD',
        grassBot: '#93C5FD',
        road: '#F1F5F9',
        roadInner: '#CBD5E1',
      },
      // Ch 5: Ejderha Zirvesi
      {
        skyTop: '#7F1D1D',
        skyBot: '#FCA5A5',
        farHill: '#991B1B',
        midHill: '#7F1D1D',
        trunk: '#3F2021',
        canopyDark: '#450A0A',
        canopyLight: '#B91C1C',
        grassTop: '#785042',
        grassBot: '#57362C',
        road: '#C49A82',
        roadInner: '#A37760',
      },
    ];
    const p = palettes[biomeIdx];

    // Sky Gradient
    const sky = ctx.createLinearGradient(0, 0, 0, 260);
    sky.addColorStop(0, p.skyTop);
    sky.addColorStop(1, p.skyBot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, STAGE_W, SURFACE_BOTTOM_Y);

    // Soft sunlit rays through the canopy
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath();
    ctx.moveTo(90, 0);
    ctx.lineTo(175, 0);
    ctx.lineTo(90, 270);
    ctx.lineTo(15, 270);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Distant Rolling Hills (Parallax 0.16)
    const hillShift = (state.scrollX * 0.16) % 240;
    ctx.fillStyle = p.farHill;
    ctx.beginPath();
    ctx.moveTo(0, 265);
    for (let x = -240; x <= STAGE_W + 240; x += 120) {
      const hx = x - hillShift;
      ctx.quadraticCurveTo(hx + 60, 185, hx + 120, 232);
    }
    ctx.lineTo(STAGE_W, 290);
    ctx.lineTo(0, 290);
    ctx.closePath();
    ctx.fill();

    // Midground Stylized Painted Trees (Parallax 0.42 — exact soft rounded trees from screenshots 2 & 6!)
    const treeSpan = 220;
    const treeShift = ((state.scrollX * 0.42) % treeSpan + treeSpan) % treeSpan;
    for (let i = -1; i <= 3; i++) {
      const tx = i * treeSpan - treeShift;
      // Left tall background tree
      ctx.fillStyle = p.trunk;
      ctx.beginPath();
      ctx.moveTo(tx + 44, 265);
      ctx.lineTo(tx + 54, 120);
      ctx.lineTo(tx + 70, 120);
      ctx.lineTo(tx + 78, 265);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = p.canopyDark;
      ctx.beginPath();
      ctx.ellipse(tx + 60, 112, 48, 36, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.canopyLight;
      ctx.beginPath();
      ctx.ellipse(tx + 52, 98, 34, 24, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Right painterly slanted tree trunk + foliage
      ctx.fillStyle = p.trunk;
      ctx.beginPath();
      ctx.moveTo(tx + 158, 268);
      ctx.lineTo(tx + 178, 92);
      ctx.lineTo(tx + 198, 92);
      ctx.lineTo(tx + 194, 268);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = p.canopyDark;
      ctx.beginPath();
      ctx.ellipse(tx + 188, 92, 62, 42, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = p.canopyLight;
      ctx.beginPath();
      ctx.ellipse(tx + 168, 76, 42, 28, 0.15, 0, Math.PI * 2);
      ctx.fill();

      // Soft bushes at forest edge
      ctx.fillStyle = p.midHill;
      ctx.beginPath();
      ctx.arc(tx + 115, 256, 36, Math.PI, 0);
      ctx.arc(tx + 150, 262, 28, Math.PI, 0);
      ctx.fill();
    }

    // Lush Grass Ground Plane (y = 222 .. SURFACE_BOTTOM_Y)
    const grassGrad = ctx.createLinearGradient(0, 222, 0, SURFACE_BOTTOM_Y);
    grassGrad.addColorStop(0, p.grassTop);
    grassGrad.addColorStop(1, p.grassBot);
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, 222, STAGE_W, SURFACE_BOTTOM_Y - 222);

    // Winding Warm Tan Dirt Road (Exact organic path shape from screenshots 2, 5, 6, 11!)
    const roadShift = ((state.scrollX) % 440 + 440) % 440;
    ctx.fillStyle = p.road;
    ctx.beginPath();
    ctx.moveTo(0, 258);
    ctx.bezierCurveTo(120, 246, 240, 276, 440, 256);
    ctx.lineTo(440, 352);
    ctx.bezierCurveTo(300, 366, 160, 338, 0, 354);
    ctx.closePath();
    ctx.fill();

    // Inner lighter dusty road contour + scrolling smooth stones
    ctx.fillStyle = p.roadInner;
    ctx.beginPath();
    ctx.ellipse(STAGE_W * 0.5, 306, 195, 34, 0.03, 0, Math.PI * 2);
    ctx.fill();

    for (let i = -1; i <= 4; i++) {
      const sx = i * 130 - (roadShift % 130);
      ctx.fillStyle = '#B7A78B';
      ctx.beginPath();
      ctx.ellipse(sx + 48, 342, 14, 5.5, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#C8BA9F';
      ctx.beginPath();
      ctx.ellipse(sx + 92, 248, 10, 4, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** Clean Mossy-Slate Transition Ledge below the forest ground */
  private drawSoilOverhangLip(ctx: CanvasRenderingContext2D, lipY = SURFACE_BOTTOM_Y): void {
    // Crisp dark mossy-emerald border line
    ctx.fillStyle = '#294228';
    ctx.fillRect(0, lipY - 3, STAGE_W, 4);

    // Slim carved dark-slate trim
    ctx.fillStyle = '#1B2836';
    ctx.fillRect(0, lipY + 1, STAGE_W, 5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(0, lipY + 1, STAGE_W, 1.5);

    // Smooth atmospheric drop shadow fading into the dark stone backdrop
    const lipShadow = ctx.createLinearGradient(0, lipY + 6, 0, lipY + 34);
    lipShadow.addColorStop(0, 'rgba(6, 10, 16, 0.72)');
    lipShadow.addColorStop(1, 'rgba(6, 10, 16, 0)');
    ctx.fillStyle = lipShadow;
    ctx.fillRect(0, lipY + 6, STAGE_W, 28);
  }

  /** Small behaviour badges so players can read shield / healer / bomber enemies at a glance. */
  /** Small status chips under the enemy HP bar + chill meter. */
  private drawStatusPips(ctx: CanvasRenderingContext2D, e: CombatEnemy, barLift: number, time: number): void {
    const s = e.st;
    const chips: Array<[string, string]> = [];
    if (s) {
      if (s.bleedTurns > 0) chips.push(['#DC2626', '!']);
      else if (s.bleed > 0) chips.push(['#B91C1C', String(s.bleed)]);
      if (s.poison > 0) chips.push(['#65A30D', String(s.poison)]);
    }
    if (e.burning > 0) chips.push(['#EA580C', String(e.burning)]);
    if (s) {
      if (s.stun > 0) chips.push(['#CA8A04', '★']);
      if (s.blind > 0) chips.push(['#475569', '◉']);
      if (s.root > 0) chips.push(['#15803D', '✣']);
    }
    if (e.frozen) chips.push(['#0284C7', '❄']);
    if (e.bh) for (const b of e.bh) chips.push([BEHAVIOUR_INFO[b].color, BEHAVIOUR_INFO[b].glyph]);
    if (e.enraged) chips.push(['#991B1B', `${e.enraged}▲`]);
    const y = e.y - barLift + 11;
    if (s && s.chill > 0 && !e.frozen) {
      ctx.fillStyle = 'rgba(10,14,22,0.7)';
      ctx.fillRect(e.x - 27, y - 5, 54, 3);
      ctx.fillStyle = '#7DD3FC';
      ctx.fillRect(e.x - 27, y - 5, 54 * Math.min(1, s.chill / 100), 3);
    }
    if (chips.length === 0) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 9px ${FONT}`;
    const r = 7;
    const total = chips.length * (r * 2 + 2) - 2;
    let x = e.x - total / 2 + r;
    const cy = y + 5;
    for (const [col, label] of chips) {
      const pulse = label === '!' ? 1 + Math.sin(time * 10) * 0.12 : 1;
      ctx.beginPath();
      ctx.arc(x, cy, r * pulse, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(label, x, cy + 0.5);
      x += r * 2 + 2;
    }
    ctx.restore();
  }

  private drawTraitBadge(ctx: CanvasRenderingContext2D, e: CombatEnemy, trait: string | undefined, barLift: number, time: number): void {
    if (trait !== 'shield' && trait !== 'healer' && trait !== 'bomber') return;
    ctx.save();
    if (trait === 'shield' && e.shieldUp !== false) {
      const h = barLift * 0.9;
      ctx.globalAlpha = 0.5 + Math.sin(time * 4) * 0.12;
      ctx.strokeStyle = '#93C5FD';
      ctx.lineWidth = 3;
      ctx.fillStyle = 'rgba(147, 197, 253, 0.22)';
      ctx.beginPath();
      ctx.ellipse(e.x - 8, e.y - h * 0.5, h * 0.42, h * 0.58, 0, Math.PI * 0.55, Math.PI * 1.45);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Icon next to the HP bar
    const ix = e.x + 34;
    const iy = e.y - barLift - 1;
    ctx.beginPath();
    ctx.arc(ix, iy, 8, 0, Math.PI * 2);
    ctx.fillStyle = trait === 'shield' ? '#2563EB' : trait === 'healer' ? '#16A34A' : '#DC2626';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    if (trait === 'healer') {
      const p = 1 + Math.sin(time * 5) * 0.12;
      ctx.fillRect(ix - 1.5 * p, iy - 5 * p, 3 * p, 10 * p);
      ctx.fillRect(ix - 5 * p, iy - 1.5 * p, 10 * p, 3 * p);
    } else if (trait === 'shield') {
      ctx.beginPath();
      ctx.moveTo(ix, iy - 5);
      ctx.lineTo(ix + 4.5, iy - 3);
      ctx.lineTo(ix + 3.5, iy + 2);
      ctx.lineTo(ix, iy + 5);
      ctx.lineTo(ix - 3.5, iy + 2);
      ctx.lineTo(ix - 4.5, iy - 3);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(ix, iy + 1, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = Math.sin(time * 12) > 0 ? '#FDE047' : '#F97316';
      ctx.fillRect(ix + 1.5, iy - 5, 2.5, 2.5);
    }
    ctx.restore();
  }

  /** Wooden waypost on the roadside showing the next wave (e.g. "1-2"). */
  private drawWaveSignpost(ctx: CanvasRenderingContext2D, x: number, label: string): void {
    ctx.save();
    ctx.translate(Math.round(x), GROUND_Y + 2);
    ctx.fillStyle = 'rgba(10, 14, 22, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillRect(-4, -58, 8, 60);
    ctx.fillStyle = '#7a4a24';
    ctx.fillRect(-2, -56, 4, 56);
    // Arrow board
    ctx.beginPath();
    ctx.moveTo(-26, -66);
    ctx.lineTo(18, -66);
    ctx.lineTo(30, -55);
    ctx.lineTo(18, -44);
    ctx.lineTo(-26, -44);
    ctx.closePath();
    ctx.fillStyle = '#b8793e';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.fillStyle = '#d99b5a';
    ctx.fillRect(-23, -63, 40, 3);
    ctx.font = `900 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeText(label, -1, -54);
    ctx.fillStyle = '#fff7d6';
    ctx.fillText(label, -1, -54);
    ctx.restore();
  }

  private drawWaveTransition(ctx: CanvasRenderingContext2D, state: OriginalCupRenderState): void {
    const t = state.walkElapsed;
    ctx.save();
    // Speed streaks
    const streakA = Math.min(1, t * 3) * Math.max(0, 1 - Math.max(0, t - 1.4) * 2);
    if (streakA > 0) {
      ctx.globalAlpha = 0.28 * streakA;
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 9; i++) {
        const y = 70 + ((i * 53) % 210);
        const len = 40 + ((i * 37) % 60);
        const x = STAGE_W - (((t * 900 + i * 131) % (STAGE_W + len)) | 0);
        ctx.fillRect(x, y, len, 2);
      }
      ctx.globalAlpha = 1;
    }
    // Banner slides in from the right, holds, then slides out to the left
    const inT = Math.min(1, t / 0.32);
    const outT = Math.max(0, Math.min(1, (t - 1.25) / 0.3));
    if (outT < 1) {
      const ease = (k: number) => 1 - Math.pow(1 - k, 3);
      const cx = STAGE_W / 2 + (1 - ease(inT)) * (STAGE_W * 0.9) - ease(outT) * (STAGE_W * 0.9);
      const cy = 205;
      const isBoss = state.waveKind ? state.waveKind === 'boss' : state.stage >= STAGES_PER_CHAPTER;
      const isMini = state.waveKind ? state.waveKind === 'mini' : state.stage === 5;
      const w = 250;
      const h = 54;
      ctx.translate(cx, cy);
      // Ribbon tails
      ctx.fillStyle = isBoss ? '#7f1d1d' : '#1e3a8a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sgn * (w / 2 - 6), -14);
        ctx.lineTo(sgn * (w / 2 + 26), -14);
        ctx.lineTo(sgn * (w / 2 + 14), 4);
        ctx.lineTo(sgn * (w / 2 + 26), 22);
        ctx.lineTo(sgn * (w / 2 - 6), 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Main plate
      const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
      grad.addColorStop(0, isBoss ? '#ef4444' : '#3b82f6');
      grad.addColorStop(1, isBoss ? '#991b1b' : '#1d4ed8');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 12);
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.strokeStyle = '#fcd34d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 8);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      const title = isBoss ? (state.gameMode === 'arena' ? `TUR ${state.stage}` : 'BOSS DALGASI') : `DALGA ${state.stage}`;
      ctx.font = `900 26px ${FONT}`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = INK;
      ctx.strokeText(title, 0, isMini ? -6 : 0);
      ctx.fillStyle = '#fff7d6';
      ctx.fillText(title, 0, isMini ? -6 : 0);
      if (isMini) {
        ctx.font = `800 12px ${FONT}`;
        ctx.lineWidth = 4;
        ctx.strokeText('ARA BOSS GELİYOR!', 0, 15);
        ctx.fillStyle = '#fde047';
        ctx.fillText('ARA BOSS GELİYOR!', 0, 15);
      }
      // Wave pips
      const pipY = h / 2 + 14;
      for (let i = 1; i <= (state.gameMode && state.gameMode !== 'chapters' ? 0 : STAGES_PER_CHAPTER); i++) {
        const px = (i - (STAGES_PER_CHAPTER + 1) / 2) * 16;
        ctx.beginPath();
        ctx.arc(px, pipY, i === STAGES_PER_CHAPTER ? 6 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = i < state.stage ? '#4ade80' : i === state.stage ? '#fde047' : 'rgba(15,22,24,0.55)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private ascAura: Record<number, HTMLCanvasElement> = {};
  private getAscAura(tier: number): HTMLCanvasElement {
    if (this.ascAura[tier]) return this.ascAura[tier];
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const rg = g.createRadialGradient(64, 64, 6, 64, 64, 64);
    const col = ascensionAuraRgb(tier);
    rg.addColorStop(0, `rgba(${col}, 0.9)`);
    rg.addColorStop(0.45, `rgba(${col}, 0.35)`);
    rg.addColorStop(1, `rgba(${col}, 0)`);
    g.fillStyle = rg;
    g.fillRect(0, 0, 128, 128);
    this.ascAura[tier] = c;
    return c;
  }

  private drawWorldActors(ctx: CanvasRenderingContext2D, state: OriginalCupRenderState): void {
    // Ascension aura (cached radial sprite, additive)
    if (state.heroAscension && state.heroAscension > 0) {
      const g = this.getAscAura(state.heroAscension);
      const pulse = 1 + Math.sin(state.time * 3) * 0.06;
      const sz = 128 * pulse;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.55;
      ctx.drawImage(g, state.heroX - sz / 2, GROUND_Y - 44 - sz / 2, sz, sz);
      // Star awakenings: orbiting pixel stars (3 / 4 / 5 of them)
      if (state.heroAscension >= 3) {
        const n = state.heroAscension;
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = `rgb(${ascensionAuraRgb(state.heroAscension)})`;
        for (let i = 0; i < n; i++) {
          const a = state.time * 1.6 + (i / n) * Math.PI * 2;
          const sx = Math.round(state.heroX + Math.cos(a) * 34);
          const sy = Math.round(GROUND_Y - 44 + Math.sin(a) * 12 - (Math.sin(a) > 0 ? 0 : 0));
          const tw = 1 + ((Math.sin(state.time * 6 + i) + 1) > 1.2 ? 1 : 0);
          ctx.fillRect(sx - tw, sy, tw * 2 + 1, 1);
          ctx.fillRect(sx, sy - tw, 1, tw * 2 + 1);
        }
      }
      ctx.restore();
    }
    // Draw Real Animated Legacy-Fantasy Hero
    const jumpY = state.heroJumpY ?? 0;
    if (jumpY > 0.5) {
      // shadow stays on the ground and shrinks while airborne
      ctx.fillStyle = 'rgba(10, 8, 20, 0.28)';
      ctx.beginPath();
      ctx.ellipse(state.heroX, GROUND_Y + 2, 16 - Math.min(8, jumpY * 0.12), 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFullBodyHero(ctx, state.heroId, state.heroX, GROUND_Y - jumpY, {
      walkPhase: state.heroWalkPhase,
      isWalking: state.heroIsWalking && jumpY < 1,
      attackAnim: state.heroAttackAnim,
      hitFlash: state.heroHitFlash,
      scale: CHAR_SCALE,
    });
    if (state.qteDive) this.drawDivingBat(ctx, state);
    if (state.attackFx?.length) this.drawAttackFx(ctx, state);

    // Pet companion floats / trots just behind the hero
    if (state.petId) this.drawPetWithAttack(ctx, state);

    // Authentic Cup Heroes Shield Badge + Green HP Bar ABOVE Hero
    this.drawHeroOverheadBar(ctx, state.heroX, GROUND_Y - Math.round(82 * CHAR_SCALE), state.heroHp, state.heroMaxHp, state.heroArmorPct);
    if (state.parryCue !== null && state.parryCue !== undefined) this.drawParryCue(ctx, state);

    // Melee slash arc VFX
    if (state.heroSlashArc > 0.05) {
      ctx.save();
      ctx.translate(state.heroX + 26, GROUND_Y - 26);
      ctx.globalAlpha = state.heroSlashArc;
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 7 * state.heroSlashArc;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, 32, -1.1, 0.9);
      ctx.stroke();
      ctx.restore();
    }

    // LIVE INTERACTIVE PRINCESS ALANA & BOSS KIDNAPPING CUTSCENE!
    if (state.phase === 'intro_story') {
      if (state.princessX < STAGE_W + 60) {
        const panicked = state.introBeat >= 2;
        if (!drawShadowPrincess(ctx, state.princessX, GROUND_Y, state.time, 1.04 * CHAR_SCALE, panicked)) {
          drawPixelPrincess(ctx, state.princessX, GROUND_Y, state.time, 1.24);
        }
        this.drawSimpleHpBar(ctx, state.princessX, GROUND_Y - Math.round(106 * CHAR_SCALE), 200, 200, '#7AD626');
      }
      if (state.introBeat >= 2 && state.bossCutsceneX < STAGE_W + 130) {
        drawShadowBoss(ctx, state.bossCutsceneX, GROUND_Y + 6, {
          walkPhase: state.time * 7,
          isWalking: true,
          attackAnim: state.introBeat === 2 ? 0.5 : 0,
          hitFlash: 0,
          scale: 1.15 * CHAR_SCALE,
        });
      }
    }

    // Princess Alana is ONLY rescued face-to-face on Season Finales (Ch 15, 30, 45, 60, 75)!
    // On intermediate chapters, the defeated boss flees off-screen with Princess Alana at the last second.
    if (state.phase === 'chapter_clear' && state.chapter % 15 === 0) {
      if (!drawShadowPrincess(ctx, 298, GROUND_Y, state.time, 1.04 * CHAR_SCALE, false)) {
        drawPixelPrincess(ctx, 298, GROUND_Y, state.time, 1.24);
      }
      this.drawSimpleHpBar(ctx, 298, GROUND_Y - Math.round(106 * CHAR_SCALE), 200, 200, '#7AD626');
    }

    // Draw Real Animated Legacy-Fantasy Enemies (Boar, Snail, White Alpha Boar, Flying Bee, Black Boss Boar!)
    const sortedEnemies = [...state.enemies].sort((a, b) => a.y - b.y);
    for (const e of sortedEnemies) {
      ctx.save();
      ctx.globalAlpha = e.deathAlpha;
      const sp = getSpecies(e.speciesId);
      // Game-feel squash & stretch: hit = wide+short spring, death = flatten into the ground
      const hf = Math.max(0, Math.min(1, e.hitFlash));
      const dying = e.dead ? 1 - Math.max(0, Math.min(1, e.deathAlpha)) : 0;
      const sqX = 1 + 0.16 * hf * hf + 0.22 * dying;
      const sqY = 1 - 0.13 * hf * hf - 0.35 * dying;
      if (sqX !== 1 || sqY !== 1) {
        ctx.translate(e.x, e.y);
        ctx.scale(sqX, sqY);
        ctx.translate(-e.x, -e.y);
      }
      if (e.rivalHero) {
        // Arena rival: a hero facing left
        ctx.translate(e.x, 0);
        ctx.scale(-1, 1);
        ctx.translate(-e.x, 0);
        drawFullBodyHero(ctx, e.rivalHero, e.x, GROUND_Y, {
          walkPhase: e.walkPhase,
          isWalking: state.phase === 'combat' && e.x > e.homeX + 3,
          attackAnim: e.attackAnim,
          hitFlash: e.hitFlash,
          scale: CHAR_SCALE * 1.05,
        });
        ctx.setTransform(ctx.getTransform().multiply(new DOMMatrix([-1, 0, 0, 1, 2 * e.x, 0])));
      } else if (e.wakeT !== undefined) {
        // Buz Ejderi: custom dragon, wakes up over ~2.4s (roar ring when its eyes open)
        const wake = Math.min(1, e.wakeT / 2.4);
        drawIceDragon(ctx, e.x, GROUND_Y + 4, 1.55, { wake, attack: e.attackAnim, hitFlash: e.hitFlash, time: state.time });
        if (wake > 0.55 && wake < 0.85) {
          ctx.strokeStyle = `rgba(165, 243, 252, ${1 - (wake - 0.55) / 0.3})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(e.x - 70, GROUND_Y - 90, 20 + (wake - 0.55) * 400, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else drawFullBodyEnemy(ctx, sp ? sp.look.kind : e.kind, e.x, e.y, {
        walkPhase: e.walkPhase,
        isWalking: state.phase === 'combat' && e.x > e.homeX + 3,
        attackAnim: e.attackAnim,
        hitFlash: e.hitFlash,
        scale: e.scale * CHAR_SCALE,
        frozen: e.frozen,
        burning: e.burning,
        eliteAura: e.isBoss || e.kind === 'orc' || e.kind === 'imp',
        chapter: sp ? sp.look.chapter : state.chapter,
        tint: sp?.tint,
        art: sp?.look.art,
      });
      if (!e.dead) {
        const art = sp?.look.art;
        const barLift = e.wakeT !== undefined ? 175 : isMonsterArt(art)
          ? (monsterArtHeight(art) + 10) * e.scale * CHAR_SCALE
          : ((sp ? sp.look.kind : e.kind) === 'imp' ? 78 : 64) * e.scale * CHAR_SCALE;
        this.drawSimpleHpBar(ctx, e.x, e.y - barLift, Math.max(0, Math.ceil(e.hp)), e.maxHp, '#E63935');
        this.drawTraitBadge(ctx, e, sp?.trait, barLift, state.time);
        this.drawStatusPips(ctx, e, barLift, state.time);
      }
      ctx.restore();
    }

    // Projectiles
    for (const pr of state.projectiles) {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(Math.atan2(pr.vy, pr.vx));
      if (pr.kind === 'icicle') {
        // falling icicle (points down)
        ctx.rotate(-Math.atan2(pr.vy, pr.vx));
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.moveTo(-8, -22);
        ctx.lineTo(8, -22);
        ctx.lineTo(0, 12);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#A5F3FC';
        ctx.beginPath();
        ctx.moveTo(-6, -20);
        ctx.lineTo(6, -20);
        ctx.lineTo(0, 8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#F0F9FF';
        ctx.fillRect(-3, -19, 2, 16);
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(-1, -40, 2, 16);
        ctx.globalAlpha = 1;
      } else if (pr.fromEnemy) {
        ctx.fillStyle = '#EF4444';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        roundRect(ctx, -10, -3.5, 20, 7, 3);
        ctx.fill();
        ctx.stroke();
      } else if (pr.kind === 'bolt') {
        // magic bolt: glowing core + spinning wind ribbons + trail
        const sp = state.time * 18;
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#7DD3FC';
        for (let k = 1; k <= 3; k++) {
          ctx.beginPath();
          ctx.arc(-k * 7, 0, 6 - k * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 2;
        for (let k = 0; k < 2; k++) {
          ctx.beginPath();
          ctx.arc(0, 0, 9, sp + k * Math.PI, sp + k * Math.PI + 1.8);
          ctx.stroke();
        }
        ctx.fillStyle = '#38BDF8';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-1.6, -1.6, 1.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Crisp comic arrow
        ctx.strokeStyle = INK;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(10, 0);
        ctx.stroke();
        ctx.strokeStyle = pr.isCrit ? '#FDE047' : '#D97706';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-14, 0);
        ctx.lineTo(10, 0);
        ctx.stroke();
        ctx.fillStyle = pr.isCrit ? '#FEF08A' : '#E2E8F0';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(6, -5);
        ctx.lineTo(6, 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Crisp PixelFX Combat Animations (Slashes, Hit Sparks, Crits, Frost Nova, Heals, Explosions!)
    pixelFx.drawActive(ctx);

    // Bouncing White / Gold / Gem Balls flying up to Top-Left Ball Pill!
    for (const b of state.droppedBalls) {
      drawCupBall(ctx, b.x, b.y, b.ballType === 'white' ? 6.5 : 7.5, b.ballType);
    }
  }

  /** Hero Overhead Steel Shield Badge + Green HP Bar (Exact match to screenshots 2, 5, 6, 7, 10!) */
  /** Shrinking ring around the hero: tap when it closes to parry the hit. */
  private drawParryCue(ctx: CanvasRenderingContext2D, state: OriginalCupRenderState): void {
    const cue = state.parryCue ?? 1;
    const cx = state.heroX + 4;
    const cy = GROUND_Y - 30;
    const WINDOW = 0.5;
    const PERFECT = 0.2;
    const inWindow = cue < WINDOW;
    const armed = !!state.parryArmed;
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 18);
    ctx.save();
    // "!" tell over the attacker
    if (state.parryFromX != null && state.parryFromY != null && !armed) {
      const ex = state.parryFromX;
      const ey = state.parryFromY - 8 - (inWindow ? pulse * 4 : 0);
      ctx.beginPath();
      ctx.arc(ex, ey, inWindow ? 13 : 10, 0, Math.PI * 2);
      ctx.fillStyle = inWindow ? '#EF4444' : '#F59E0B';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${inWindow ? 18 : 14}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', ex, ey + 1);
    }
    // timing zones on the hero: outer = parry window, inner = perfect
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
    const zw = 1 + WINDOW * 1.9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24 * zw, 30 * zw, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(253, 224, 71, 0.10)';
    ctx.fill();
    const zp = 1 + PERFECT * 1.9;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24 * zp, 30 * zp, 0, 0, Math.PI * 2);
    ctx.stroke();
    // closing ring
    const k = 1 + cue * 1.9;
    ctx.lineWidth = inWindow ? 6 : 4;
    ctx.strokeStyle = armed ? '#4ADE80' : cue < PERFECT ? '#FFFFFF' : inWindow ? '#FDE047' : '#F97316';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 24 * k, 30 * k, 0, 0, Math.PI * 2);
    ctx.stroke();
    // label
    const txt = armed ? 'HAZIR' : inWindow ? 'ŞİMDİ!' : 'BEKLE…';
    ctx.font = `900 ${inWindow && !armed ? 17 : 13}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    const ty = cy - 30 * zw - 14;
    ctx.strokeText(txt, cx, ty);
    ctx.fillStyle = armed ? '#4ADE80' : inWindow ? '#FDE047' : '#FDBA74';
    ctx.fillText(txt, cx, ty);
    ctx.restore();
  }

  private drawHeroOverheadBar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    hp: number,
    maxHp: number,
    armorPct: number,
  ): void {
    const bw = 62;
    const bh = 8;
    const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));

    // HP Bar Track
    ctx.fillStyle = '#262328';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    roundRect(ctx, x - bw / 2 + 5, y, bw, bh, 3);
    ctx.fill();
    ctx.stroke();

    // HP Fill
    if (ratio > 0) {
      ctx.fillStyle = '#7CD828';
      roundRect(ctx, x - bw / 2 + 6, y + 1, Math.max(4, (bw - 2) * ratio), bh - 2, 2);
      ctx.fill();
    }

    // Steel Shield Badge on left of HP bar (showing Armor/Defense value!)
    const sx = x - bw / 2 - 4;
    const sy = y + 3;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(9, -6);
    ctx.lineTo(8, 3);
    ctx.lineTo(0, 10);
    ctx.lineTo(-8, 3);
    ctx.lineTo(-9, -6);
    ctx.closePath();
    ctx.fillStyle = '#60A5FA';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = INK;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 10px ${FONT}`;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = INK;
    const defVal = String(Math.max(1, Math.round(armorPct * 100)));
    ctx.strokeText(defVal, 0, 0);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(defVal, 0, 0);
    ctx.restore();

    // Bold Outlined HP Number centered on top of bar
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 13px ${FONT}`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    const txt = String(Math.max(0, Math.ceil(hp)));
    ctx.strokeText(txt, x + 5, y - 3);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(txt, x + 5, y - 3);
  }

  /** Enemy Overhead Red HP Bar (Exact match to screenshots 5, 6, 7, 10!) */
  private drawSimpleHpBar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    hp: number,
    maxHp: number,
    fillColor: string,
  ): void {
    const bw = 54;
    const bh = 7;
    const ratio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));

    ctx.fillStyle = '#262328';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    roundRect(ctx, x - bw / 2, y, bw, bh, 3);
    ctx.fill();
    ctx.stroke();

    if (ratio > 0) {
      ctx.fillStyle = fillColor;
      roundRect(ctx, x - bw / 2 + 1, y + 1, Math.max(4, (bw - 2) * ratio), bh - 2, 2);
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 13px ${FONT}`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    ctx.strokeText(String(hp), x, y - 4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(String(hp), x, y - 4);
  }

  /**
   * PHASE 2: BLADE SLASH LOOT MINI-GAME (Fruit Ninja style chest/gold/gem slicing!)
   */
  private drawSlashItemShape(ctx: CanvasRenderingContext2D, kind: SlashTargetKind, r: number, time: number): void {
    if (kind === 'chest') {
      ctx.fillStyle = '#92400E';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      roundRect(ctx, -r * 0.96, -r * 0.76, r * 1.92, r * 1.52, 7);
      ctx.fill();
      ctx.stroke();

      // Lid wood highlight
      ctx.fillStyle = '#B45309';
      roundRect(ctx, -r * 0.88, -r * 0.68, r * 1.76, r * 0.56, 4);
      ctx.fill();

      // Gold trim band & lock clasp
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-r * 0.94, -3, r * 1.88, 6);
      roundRect(ctx, -6, -7, 12, 14, 3);
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'gold_bag') {
      // Plump golden coin pouch
      const gGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.2, 3, 0, 2, r);
      gGrad.addColorStop(0, '#FEF08A');
      gGrad.addColorStop(0.55, '#F59E0B');
      gGrad.addColorStop(1, '#B45309');
      ctx.fillStyle = gGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 4, r * 0.82, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tied pouch neck & crimson ribbon
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(-10, -r * 0.52);
      ctx.lineTo(-14, -r * 0.95);
      ctx.lineTo(14, -r * 0.95);
      ctx.lineTo(10, -r * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#EF4444';
      roundRect(ctx, -11, -r * 0.62, 22, 6, 3);
      ctx.fill();
      ctx.stroke();

      // Coin emblem
      ctx.fillStyle = '#FEF9C3';
      ctx.font = `900 ${Math.round(r * 0.76)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', 0, 5);
    } else if (kind === 'gem') {
      // Faceted glowing purple/cyan diamond crystal
      const cGrad = ctx.createLinearGradient(-r, -r, r, r);
      cGrad.addColorStop(0, '#E879F9');
      cGrad.addColorStop(0.5, '#A855F7');
      cGrad.addColorStop(1, '#38BDF8');
      ctx.fillStyle = cGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r * 0.84, -3);
      ctx.lineTo(r * 0.54, r * 0.9);
      ctx.lineTo(-r * 0.54, r * 0.9);
      ctx.lineTo(-r * 0.84, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.beginPath();
      ctx.moveTo(0, -r + 4);
      ctx.lineTo(r * 0.36, -3);
      ctx.lineTo(0, 10);
      ctx.lineTo(-r * 0.36, -3);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 'jackpot') {
      // Radiant golden-cyan royal jackpot orb
      const jGrad = ctx.createRadialGradient(-4, -4, 3, 0, 0, r);
      jGrad.addColorStop(0, '#FFFFFF');
      jGrad.addColorStop(0.45, '#38BDF8');
      jGrad.addColorStop(0.82, '#FACC15');
      jGrad.addColorStop(1, '#EA580C');
      ctx.fillStyle = jGrad;
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      ctx.font = `900 ${Math.round(r * 0.82)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✦', 0, 1);
    } else {
      // Dark Iron Bomb with red warning pulse & sizzling spark fuse!
      const pulse = 0.5 + 0.5 * Math.sin(time * 16);
      const bGrad = ctx.createRadialGradient(-7, -7, 3, 0, 0, r);
      bGrad.addColorStop(0, '#475569');
      bGrad.addColorStop(0.55, '#1E293B');
      bGrad.addColorStop(1, '#090D16');
      ctx.fillStyle = bGrad;
      ctx.strokeStyle = pulse > 0.5 ? '#EF4444' : '#7F1D1D';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 3, r * 0.84, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Fuse cap & rope
      ctx.fillStyle = '#64748B';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      roundRect(ctx, -6, -r * 0.88, 12, 8, 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.88);
      ctx.quadraticCurveTo(8, -r * 1.25, 14, -r * 1.12);
      ctx.stroke();

      // Sizzling spark
      ctx.fillStyle = pulse > 0.5 ? '#FEF08A' : '#F97316';
      ctx.beginPath();
      ctx.arc(14, -r * 1.12, 5 + pulse * 3, 0, Math.PI * 2);
      ctx.fill();

      // Danger X mark on bomb
      ctx.strokeStyle = '#F87171';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-7, -4);
      ctx.lineTo(7, 10);
      ctx.moveTo(7, -4);
      ctx.lineTo(-7, 10);
      ctx.stroke();
    }
  }

  /** Draw 3D-Beveled Destructible Tower Block (Can Knockdown / Fortress Style!) */
  private drawTowerBlock(ctx: CanvasRenderingContext2D, b: TowerBlock, time: number): void {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);
    const hw = b.w / 2;
    const hh = b.h / 2;

    if (b.kind === 'loot') {
      // Crisp Cobalt-Blue & White Striped Can/Crate (exact vibrant nod to Can Knockdown!)
      ctx.fillStyle = b.hitFlash > 0.25 ? '#FFFFFF' : '#F1F5F9';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.2;
      roundRect(ctx, -hw + 1, -hh + 1, b.w - 2, b.h - 2, 6);
      ctx.fill();
      ctx.stroke();

      // Curved cobalt-blue wave stripe across the can
      ctx.save();
      ctx.beginPath();
      roundRect(ctx, -hw + 2, -hh + 2, b.w - 4, b.h - 4, 5);
      ctx.clip();
      ctx.fillStyle = '#3B82F6';
      ctx.beginPath();
      ctx.moveTo(-hw, -2);
      ctx.bezierCurveTo(-hw * 0.2, -14, hw * 0.2, 12, hw, 2);
      ctx.lineTo(hw, hh);
      ctx.lineTo(-hw, hh);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#60A5FA';
      ctx.beginPath();
      ctx.moveTo(-hw, 5);
      ctx.bezierCurveTo(-hw * 0.2, -6, hw * 0.2, 16, hw, 8);
      ctx.lineTo(hw, hh);
      ctx.lineTo(-hw, hh);
      ctx.closePath();
      ctx.fill();
      // Metallic top rim
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(-hw, -hh, b.w, 6);
      ctx.restore();
    } else if (b.kind === 'stone') {
      // Faceted Steel-Slate Structural Block with Diamond Inlay!
      const sGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
      sGrad.addColorStop(0, b.hitFlash > 0.25 ? '#FFFFFF' : '#64748B');
      sGrad.addColorStop(0.5, '#475569');
      sGrad.addColorStop(1, '#334155');
      ctx.fillStyle = sGrad;
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.4;
      roundRect(ctx, -hw + 1, -hh + 1, b.w - 2, b.h - 2, 7);
      ctx.fill();
      ctx.stroke();

      // Recessed bevel inner frame
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.28)';
      ctx.lineWidth = 1.6;
      roundRect(ctx, -hw + 6, -hh + 6, b.w - 12, b.h - 12, 4);
      ctx.stroke();

      // Center diamond emblem
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 7);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (b.kind === 'gold') {
      // Gleaming Royal Gold Treasure Block
      const gGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
      gGrad.addColorStop(0, '#FEF08A');
      gGrad.addColorStop(0.5, '#F59E0B');
      gGrad.addColorStop(1, '#B45309');
      ctx.fillStyle = b.hitFlash > 0.25 ? '#FFFFFF' : gGrad;
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2.4;
      roundRect(ctx, -hw + 1, -hh + 1, b.w - 2, b.h - 2, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFFBEB';
      ctx.font = `900 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', 0, 1);
    } else if (b.kind === 'gem') {
      // Radiant Amethyst-Cyan Gem Block
      const cGrad = ctx.createLinearGradient(-hw, -hh, hw, hh);
      cGrad.addColorStop(0, '#E879F9');
      cGrad.addColorStop(0.55, '#9333EA');
      cGrad.addColorStop(1, '#2563EB');
      ctx.fillStyle = b.hitFlash > 0.25 ? '#FFFFFF' : cGrad;
      ctx.strokeStyle = '#3B0764';
      ctx.lineWidth = 2.4;
      roundRect(ctx, -hw + 1, -hh + 1, b.w - 2, b.h - 2, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F0FDFA';
      ctx.font = `900 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('◆', 0, 1);
    } else {
      // Explosive Red TNT Barrel!
      const pulse = 0.5 + 0.5 * Math.sin(time * 10);
      ctx.fillStyle = b.hitFlash > 0.25 ? '#FFFFFF' : '#DC2626';
      ctx.strokeStyle = '#450A0A';
      ctx.lineWidth = 2.4;
      roundRect(ctx, -hw + 1, -hh + 1, b.w - 2, b.h - 2, 7);
      ctx.fill();
      ctx.stroke();

      // Yellow TNT band
      ctx.fillStyle = pulse > 0.5 ? '#FEF08A' : '#FACC15';
      ctx.fillRect(-hw + 3, -9, b.w - 6, 18);
      ctx.fillStyle = '#7F1D1D';
      ctx.font = `900 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNT', 0, 1);
    }

    ctx.restore();
  }

  /**
   * PHASE 2: CLASSIC CUP POUR & MULTIPLIER PLINKO!
   */
  private drawUndergroundPourCavern(ctx: CanvasRenderingContext2D, state: OriginalCupRenderState): void {
    this._legacyPourRenderUnused(ctx, state);
  }

  protected _drawCannonKnockdownUnused(ctx: CanvasRenderingContext2D, state: OriginalCupRenderState): void {
    // 1. Vibrant Sunlit Sky + Fluffy Clouds + Distant Hills + Warm Courtyard Floor!
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 230);
    skyGrad.addColorStop(0, '#2B95E8');
    skyGrad.addColorStop(0.7, '#7DD3FC');
    skyGrad.addColorStop(1, '#E0F2FE');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, STAGE_W, 240);

    // Soft clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (const [cx, cy, r] of [
      [78, 86, 26],
      [108, 80, 32],
      [140, 88, 22],
      [310, 74, 24],
      [344, 68, 30],
      [376, 76, 22],
    ]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant lush meadow hills
    ctx.fillStyle = '#38A169';
    ctx.beginPath();
    ctx.moveTo(0, 235);
    ctx.quadraticCurveTo(110, 180, 220, 218);
    ctx.quadraticCurveTo(330, 174, STAGE_W, 224);
    ctx.lineTo(STAGE_W, 260);
    ctx.lineTo(0, 260);
    ctx.closePath();
    ctx.fill();

    // Warm sunlit sandy courtyard ground (y = 228 .. STAGE_H)
    const sandGrad = ctx.createLinearGradient(0, 228, 0, STAGE_H);
    sandGrad.addColorStop(0, '#F5D491');
    sandGrad.addColorStop(0.55, '#E9BC6F');
    sandGrad.addColorStop(1, '#D49E4D');
    ctx.fillStyle = sandGrad;
    ctx.fillRect(0, 228, STAGE_W, STAGE_H - 228);

    // Subtle sunlit perspective ground shadow under the pedestal
    ctx.fillStyle = 'rgba(120, 72, 24, 0.24)';
    ctx.beginPath();
    ctx.ellipse(STAGE_W / 2 - 22, 558, 128, 24, -0.06, 0, Math.PI * 2);
    ctx.fill();

    // 2. Carved Wooden Pedestal Table (y = 472, x = 84 .. 356)
    ctx.save();
    // Wooden pillar stand
    const postGrad = ctx.createLinearGradient(STAGE_W / 2 - 22, 0, STAGE_W / 2 + 22, 0);
    postGrad.addColorStop(0, '#7C3F19');
    postGrad.addColorStop(0.45, '#C97B3A');
    postGrad.addColorStop(1, '#6B3314');
    ctx.fillStyle = postGrad;
    ctx.strokeStyle = '#3B1D0B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(STAGE_W / 2 - 16, 484);
    ctx.lineTo(STAGE_W / 2 + 16, 484);
    ctx.lineTo(STAGE_W / 2 + 22, 554);
    ctx.quadraticCurveTo(STAGE_W / 2, 566, STAGE_W / 2 - 22, 554);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ornate blue-gold pedestal collar
    ctx.fillStyle = '#0284C7';
    roundRect(ctx, STAGE_W / 2 - 24, 536, 48, 16, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(STAGE_W / 2 - 22, 538, 44, 4);

    // Wooden tabletop platform
    const topGrad = ctx.createLinearGradient(0, 470, 0, 488);
    topGrad.addColorStop(0, '#F3A953');
    topGrad.addColorStop(0.55, '#C8742D');
    topGrad.addColorStop(1, '#7C3F19');
    ctx.fillStyle = topGrad;
    roundRect(ctx, 82, 472, 276, 16, 6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Stacked Destructible Tower Blocks!
    for (const b of state.towerBlocks) {
      if (b.destroyed) continue;
      this.drawTowerBlock(ctx, b, state.time);
    }

    // 4. Impact Shockwave Ring
    if (state.cannonImpactRing > 0.02) {
      ctx.save();
      const r = 18 + (1 - state.cannonImpactRing) * 86;
      ctx.strokeStyle = `rgba(254, 240, 138, ${(state.cannonImpactRing * 0.9).toFixed(2)})`;
      ctx.lineWidth = 5 * state.cannonImpactRing;
      ctx.beginPath();
      ctx.arc(state.cannonImpactX, state.cannonImpactY, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. Flying 3D Cannonballs!
    for (const s of state.cannonShots) {
      ctx.save();
      ctx.translate(s.x, s.y);
      const r = 14 * s.scale;
      const bGrad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
      bGrad.addColorStop(0, '#94A3B8');
      bGrad.addColorStop(0.45, '#334155');
      bGrad.addColorStop(1, '#0F172A');
      ctx.fillStyle = bGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 6. Crisp Targeting Crosshair on Tower (when ammo > 0)
    if (state.cannonBallsLeft > 0) {
      ctx.save();
      ctx.translate(state.cannonAimX, state.cannonAimY);
      const pulse = 1 + Math.sin(state.time * 7) * 0.08;
      ctx.scale(pulse, pulse);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(-10, 0);
      ctx.moveTo(10, 0);
      ctx.lineTo(24, 0);
      ctx.moveTo(0, -24);
      ctx.lineTo(0, -10);
      ctx.moveTo(0, 10);
      ctx.lineTo(0, 24);
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 7. 3D Royal Blue-and-Gold Cannon at Bottom Center!
    ctx.save();
    // Firing pit mound
    ctx.fillStyle = '#C98F42';
    ctx.beginPath();
    ctx.ellipse(STAGE_W / 2, 742, 118, 36, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#925B1D';
    ctx.lineWidth = 3;
    ctx.stroke();

    const aimAng = Math.max(-0.52, Math.min(0.52, Math.atan2(state.cannonAimX - STAGE_W / 2, 695 - state.cannonAimY)));
    const recoilY = state.cannonRecoil * 16;
    ctx.translate(STAGE_W / 2, 706 + recoilY);
    ctx.rotate(aimAng);

    // Cannon barrel body (royal cobalt blue with gold bands!)
    const canGrad = ctx.createLinearGradient(-40, 0, 40, 0);
    canGrad.addColorStop(0, '#1D4ED8');
    canGrad.addColorStop(0.35, '#3B82F6');
    canGrad.addColorStop(0.75, '#2563EB');
    canGrad.addColorStop(1, '#1E3A8A');
    ctx.fillStyle = canGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-28, -58);
    ctx.lineTo(28, -58);
    ctx.lineTo(42, 34);
    ctx.quadraticCurveTo(0, 48, -42, 34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold decorative collar band
    ctx.fillStyle = '#F59E0B';
    roundRect(ctx, -35, -16, 70, 12, 5);
    ctx.fill();
    ctx.stroke();

    // Gold muzzle rim + dark bore opening
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.ellipse(0, -58, 31, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(0, -58, 22, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 8. Top-Center Royal Ammo Plaque ("TOPLAR: 6") + Live Loot Counter!
    ctx.save();
    const plaqueW = 128;
    const plaqueH = 52;
    const px = (STAGE_W - plaqueW) / 2;
    const py = 54;
    const pGrad = ctx.createLinearGradient(0, py, 0, py + plaqueH);
    pGrad.addColorStop(0, '#DC2626');
    pGrad.addColorStop(1, '#991B1B');
    ctx.fillStyle = pGrad;
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    roundRect(ctx, px, py, plaqueW, plaqueH, 14);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 12px ${FONT}`;
    ctx.fillStyle = '#FEF08A';
    ctx.fillText('TOPLAR', STAGE_W / 2, py + 15);
    ctx.font = `900 24px ${FONT}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = INK;
    ctx.strokeText(String(state.cannonBallsLeft), STAGE_W / 2, py + 36);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(String(state.cannonBallsLeft), STAGE_W / 2, py + 36);

    if (state.pourGoldCollected > 0 || state.pourGemsCollected > 0) {
      ctx.font = `900 14px ${FONT}`;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = INK;
      const parts: string[] = [];
      if (state.pourGoldCollected > 0) parts.push(`+${state.pourGoldCollected} Altın`);
      if (state.pourGemsCollected > 0) parts.push(`+${state.pourGemsCollected} Elmas`);
      const lootTxt = parts.join('  •  ');
      ctx.strokeText(lootTxt, STAGE_W / 2, 122);
      ctx.fillStyle = '#FEF08A';
      ctx.fillText(lootTxt, STAGE_W / 2, 122);
    }

    // Subtle bottom guide
    ctx.font = `800 13px ${FONT}`;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    const hint = 'Kuleye dokun ve top atarak tüm blokları yık!';
    ctx.strokeText(hint, STAGE_W / 2, 608);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(hint, STAGE_W / 2, 608);
    ctx.restore();
  }

  protected _legacySlashRenderUnused(ctx: CanvasRenderingContext2D, state: OriginalCupRenderState): void {
    // 1. Clean Midnight-Slate Dungeon Backdrop
    drawUndergroundCavern(ctx, 0, STAGE_H, true);

    // 2. Top Countdown Timer Bar & Live Loot Header
    const ratio = Math.max(0, Math.min(1, state.slashTimeLeft / Math.max(1, state.slashDuration)));
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 18px ${FONT}`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = INK;
    const titleTxt = `GANİMET KESME!  ${Math.ceil(state.slashTimeLeft)}s`;
    ctx.strokeText(titleTxt, STAGE_W / 2, 88);
    ctx.fillStyle = state.slashTimeLeft <= 3 ? '#FCA5A5' : '#FEF08A';
    ctx.fillText(titleTxt, STAGE_W / 2, 88);

    // Timer progress bar
    const barW = 240;
    const barH = 10;
    const barX = (STAGE_W - barW) / 2;
    const barY = 106;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1.6;
    roundRect(ctx, barX, barY, barW, barH, 5);
    ctx.fill();
    ctx.stroke();

    if (ratio > 0) {
      const fillGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      if (state.slashTimeLeft <= 3) {
        fillGrad.addColorStop(0, '#EF4444');
        fillGrad.addColorStop(1, '#F97316');
      } else {
        fillGrad.addColorStop(0, '#38BDF8');
        fillGrad.addColorStop(1, '#FACC15');
      }
      ctx.fillStyle = fillGrad;
      roundRect(ctx, barX + 1.5, barY + 1.5, Math.max(6, (barW - 3) * ratio), barH - 3, 4);
      ctx.fill();
    }

    // Live Gold & Gem Bonus Counter
    if (state.pourGoldCollected > 0 || state.pourGemsCollected > 0) {
      ctx.font = `900 14px ${FONT}`;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = INK;
      const parts: string[] = [];
      if (state.pourGoldCollected > 0) parts.push(`+${state.pourGoldCollected} Altın`);
      if (state.pourGemsCollected > 0) parts.push(`+${state.pourGemsCollected} Elmas`);
      const lootTxt = parts.join('  •  ');
      ctx.strokeText(lootTxt, STAGE_W / 2, 134);
      ctx.fillStyle = '#FDE047';
      ctx.fillText(lootTxt, STAGE_W / 2, 134);
    }
    ctx.restore();

    // 3. Flying Sliced Halves (clean split effect!)
    for (const h of state.slicedHalves) {
      const a = Math.max(0, h.life / h.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(h.x, h.y);
      ctx.rotate(h.rot);
      ctx.beginPath();
      if (h.side < 0) {
        ctx.rect(-h.r * 1.4, -h.r * 1.4, h.r * 1.4, h.r * 2.8);
      } else {
        ctx.rect(0, -h.r * 1.4, h.r * 1.4, h.r * 2.8);
      }
      ctx.clip();
      this.drawSlashItemShape(ctx, h.kind, h.r, state.time);
      ctx.restore();
    }

    // 4. Active Flying Loot Targets & Bombs!
    for (const t of state.slashTargets) {
      if (t.sliced) continue;
      ctx.save();
      ctx.translate(t.x, t.y);

      // Soft magic/danger aura behind target
      const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, t.r + 18);
      if (t.kind === 'bomb') {
        glow.addColorStop(0, 'rgba(239, 68, 68, 0.45)');
      } else if (t.kind === 'gem') {
        glow.addColorStop(0, 'rgba(192, 132, 252, 0.45)');
      } else if (t.kind === 'jackpot') {
        glow.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
      } else {
        glow.addColorStop(0, 'rgba(250, 204, 21, 0.36)');
      }
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, t.r + 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(t.rot);
      this.drawSlashItemShape(ctx, t.kind, t.r, state.time);
      ctx.restore();
    }

    // 5. Glowing Katana / Blade Slash Ribbon Trail!
    if (state.slashTrail.length >= 2) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < state.slashTrail.length; i++) {
        const p0 = state.slashTrail[i - 1];
        const p1 = state.slashTrail[i];
        const t = i / state.slashTrail.length;
        const alpha = Math.max(0, Math.min(1, p1.life / 0.22));
        // Outer cyan-gold glow
        ctx.strokeStyle = `rgba(56, 189, 248, ${(alpha * 0.72).toFixed(2)})`;
        ctx.lineWidth = Math.max(2, t * 15);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();

        // Crisp bright blade core
        ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.96).toFixed(2)})`;
        ctx.lineWidth = Math.max(1.5, t * 6.5);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Red Bomb Hit Flash Vignette
    if (state.slashBombFlash > 0.02) {
      ctx.save();
      ctx.fillStyle = `rgba(220, 38, 38, ${(state.slashBombFlash * 0.36).toFixed(2)})`;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      ctx.restore();
    }

    // 7. Bottom Play Hint
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 14px ${FONT}`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = INK;
    const hint = 'Kaydırarak sandık ve elmasları kes • Bombalardan kaç!';
    ctx.strokeText(hint, STAGE_W / 2, STAGE_H - 34);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillText(hint, STAGE_W / 2, STAGE_H - 34);
    ctx.restore();
  }

  protected _legacyPourRenderUnused(ctx: CanvasRenderingContext2D, state: OriginalCupRenderState): void {
    // 1. Full-Screen Dark Faceted Underground Cavern
    drawPourBackdrop(ctx, state.time);

    // 2. Glassy energy multiplier gates
    for (const gate of state.gates) drawPourGate(ctx, gate, state.time);

    // 3. Sleek Dark-Iron & Gold Fantasy Dividers & Rocking Seesaws!
    for (const ramp of state.ramps) {
      ctx.save();
      ctx.lineCap = 'round';
      // Outer dark rim
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(ramp.x1, ramp.y1);
      ctx.lineTo(ramp.x2, ramp.y2);
      ctx.stroke();
      // Royal purple-steel core
      ctx.strokeStyle = '#4c4f7a';
      ctx.lineWidth = 9.5;
      ctx.beginPath();
      ctx.moveTo(ramp.x1, ramp.y1);
      ctx.lineTo(ramp.x2, ramp.y2);
      ctx.stroke();
      // Gold trim highlight
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ramp.x1 - 1.5, ramp.y1 - 1);
      ctx.lineTo(ramp.x2 - 1.5, ramp.y2 - 1);
      ctx.stroke();

      // Golden riveted end-caps
      for (const [ex, ey] of [
        [ramp.x1, ramp.y1],
        [ramp.x2, ramp.y2],
      ]) {
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Gleaming metallic pivot bolt on live rocking seesaw levers!
      if (ramp.pivotX !== undefined && ramp.pivotY !== undefined) {
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(ramp.pivotX, ramp.pivotY, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.arc(ramp.pivotX, ramp.pivotY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3b. Rotating 4-Blade Steel-and-Gold Windmill Spinners!
    for (const sp of state.spinners) {
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.angle);
      ctx.lineCap = 'round';
      for (let b = 0; b < 2; b++) {
        ctx.save();
        ctx.rotate(b * (Math.PI * 0.5));
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(-sp.radius, 0);
        ctx.lineTo(sp.radius, 0);
        ctx.stroke();
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 7.5;
        ctx.beginPath();
        ctx.moveTo(-sp.radius, 0);
        ctx.lineTo(sp.radius, 0);
        ctx.stroke();
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-sp.radius + 3, -1);
        ctx.lineTo(sp.radius - 3, -1);
        ctx.stroke();
        ctx.restore();
      }
      // Brass center gear hub
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3c. Glowing Golden Jackpot Bumpers (★) & Carved Wooden Plinko Pegs!
    for (const peg of state.pegs) {
      ctx.save();
      ctx.translate(peg.x, peg.y);
      if (peg.hitGlow > 0.05) {
        ctx.strokeStyle = peg.isBumper ? `rgba(250, 204, 21, ${peg.hitGlow * 0.85})` : `rgba(125, 211, 252, ${peg.hitGlow * 0.8})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, 0, peg.r + 3 + (1 - peg.hitGlow) * 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      const scale = 1 + peg.hitGlow * 0.22;
      ctx.scale(scale, scale);
      if (peg.isBumper) {
        // Golden Star Bumper (chance to gild white balls into gold!)
        const bg = ctx.createRadialGradient(-3, -3, 1, 0, 0, peg.r);
        bg.addColorStop(0, '#FFFBEB');
        bg.addColorStop(0.55, '#FACC15');
        bg.addColorStop(1, '#B45309');
        ctx.fillStyle = peg.hitGlow > 0.4 ? '#FFFFFF' : bg;
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, peg.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#78350F';
        ctx.font = `900 ${Math.round(peg.r * 1.15)}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, 1);
      } else {
        ctx.fillStyle = peg.hitGlow > 0.3 ? '#BAE6FD' : '#CBD5E1';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 0, peg.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3d. Interactive Floating Treasure Chests & Arcane Crystals!
    for (const tr of state.pourTreasures) {
      if (tr.broken) continue;
      ctx.save();
      ctx.translate(tr.x, tr.y + Math.sin(state.time * 3.5 + tr.driftPhase) * 3.5);
      const sc = 1 + tr.hitGlow * 0.22;
      ctx.scale(sc, sc);

      // Ambient magic glow behind treasure
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, tr.r + 14);
      aura.addColorStop(0, tr.kind === 'crystal' ? 'rgba(192, 132, 252, 0.45)' : 'rgba(250, 204, 21, 0.42)');
      aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, tr.r + 14, 0, Math.PI * 2);
      ctx.fill();

      if (tr.kind === 'crystal') {
        // Faceted Arcane Gem Crystal
        ctx.fillStyle = tr.hitGlow > 0.3 ? '#FFFFFF' : '#A855F7';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -tr.r);
        ctx.lineTo(tr.r * 0.78, -4);
        ctx.lineTo(tr.r * 0.56, tr.r * 0.86);
        ctx.lineTo(-tr.r * 0.56, tr.r * 0.86);
        ctx.lineTo(-tr.r * 0.78, -4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(233, 213, 255, 0.7)';
        ctx.beginPath();
        ctx.moveTo(0, -tr.r + 4);
        ctx.lineTo(tr.r * 0.35, -3);
        ctx.lineTo(0, 8);
        ctx.lineTo(-tr.r * 0.35, -3);
        ctx.closePath();
        ctx.fill();
      } else {
        // Golden Medieval Treasure Chest
        ctx.fillStyle = tr.hitGlow > 0.3 ? '#FFFFFF' : '#92400E';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2.4;
        roundRect(ctx, -tr.r * 0.92, -tr.r * 0.72, tr.r * 1.84, tr.r * 1.44, 6);
        ctx.fill();
        ctx.stroke();

        // Gold trim band & lock clasp
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-tr.r * 0.9, -2, tr.r * 1.8, 5);
        roundRect(ctx, -5, -6, 10, 12, 3);
        ctx.fill();
        ctx.stroke();
      }

      // Crisp HP pips underneath
      for (let p = 0; p < tr.maxHp; p++) {
        const px = (p - (tr.maxHp - 1) / 2) * 9;
        ctx.fillStyle = p < tr.hp ? '#FDE047' : 'rgba(15, 23, 42, 0.75)';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px, tr.r + 8, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3e. Dotted Laser Aim Trajectory Guide before starting!
    if (!state.pourStarted) {
      const aimX = Math.max(36, Math.min(STAGE_W - 36, state.cupAimX));
      ctx.save();
      for (let i = 0; i < 7; i++) {
        const py = 122 + ((i * 17 + state.time * 48) % 115);
        const alpha = Math.max(0.15, 1 - (py - 122) / 120);
        ctx.fillStyle = `rgba(254, 240, 138, ${alpha.toFixed(2)})`;
        ctx.strokeStyle = `rgba(20, 18, 24, ${(alpha * 0.8).toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(aimX, py, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Shiny pre-rendered balls with motion trails
    for (const b of state.pourBalls) drawPourBall(ctx, b.x, b.y, b.r, b.ballType, b.vx, b.vy, state.time);

    // 5. Sleek Metallic Stone Side Rails (Clean, medieval-fantasy frame!)
    const drawSideRail = (rx: number) => {
      const grad = ctx.createLinearGradient(rx, 0, rx + 14, 0);
      grad.addColorStop(0, '#1E293B');
      grad.addColorStop(0.5, '#334155');
      grad.addColorStop(1, '#0F172A');
      ctx.fillStyle = grad;
      ctx.fillRect(rx, 0, 14, STAGE_H);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(rx, 0, 14, STAGE_H);
    };
    drawSideRail(0);
    drawSideRail(STAGE_W - 14);

    // 6. Swirling portal dropper
    drawPourPortal(ctx, state.cupAimX, 108, state.pourRemaining, state.time);

    // 7. Interactive Bottom Rune Rail + Expanding Arcane Shockwave Bounce Ring!
    ctx.save();
    const railGrad = ctx.createLinearGradient(24, 672, STAGE_W - 24, 672);
    railGrad.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
    railGrad.addColorStop(0.5, 'rgba(250, 204, 21, 0.34)');
    railGrad.addColorStop(1, 'rgba(56, 189, 248, 0.08)');
    ctx.fillStyle = railGrad;
    roundRect(ctx, 24, 668, STAGE_W - 48, 8, 4);
    ctx.fill();

    if (state.pulseWaveAnim > 0.02) {
      const r = 36 + (1 - state.pulseWaveAnim) * 130;
      ctx.strokeStyle = `rgba(56, 189, 248, ${(state.pulseWaveAnim * 0.85).toFixed(2)})`;
      ctx.lineWidth = 5 * state.pulseWaveAnim;
      ctx.beginPath();
      ctx.arc(state.collectorX, 652, r, Math.PI, 0);
      ctx.stroke();
    }
    ctx.restore();

    // 8. Royal trophy cup collector
    drawPourCup(ctx, state.collectorX, 666, state.pourCollected, state.cupPulse, state.pourStarted && state.pulseReady, state.time);

    // Live Combo Multiplier Badge!
    if (state.pourStarted && state.pourCombo >= 5) {
      const mul = state.pourCombo >= 12 ? 3 : 2;
      ctx.save();
      ctx.font = `900 16px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = INK;
      const cTxt = `KOMBO x${mul}!`;
      ctx.strokeText(cTxt, state.collectorX, 616);
      ctx.fillStyle = mul >= 3 ? '#F472B6' : '#FDE047';
      ctx.fillText(cTxt, state.collectorX, 616);
      ctx.restore();
    }

    // Live Gold & Gem Bonus Loot Badges (top-center pill below HUD)
    if (state.pourGoldCollected > 0 || state.pourGemsCollected > 0) {
      ctx.save();
      ctx.font = `900 14px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = INK;
      const parts: string[] = [];
      if (state.pourGoldCollected > 0) parts.push(`+${state.pourGoldCollected} Altın`);
      if (state.pourGemsCollected > 0) parts.push(`+${state.pourGemsCollected} Elmas`);
      const lootTxt = parts.join('  •  ');
      ctx.strokeText(lootTxt, STAGE_W / 2, 54);
      ctx.fillStyle = '#FDE047';
      ctx.fillText(lootTxt, STAGE_W / 2, 54);
      ctx.restore();
    }

    // Interactive Mini-Game Guide Banner
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    if (!state.pourStarted) {
      ctx.font = `900 20px ${FONT}`;
      ctx.lineWidth = 5;
      ctx.strokeStyle = INK;
      const hint = 'Kaydırarak Nişan Al & Bırak!';
      ctx.strokeText(hint, STAGE_W / 2, 160);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(hint, STAGE_W / 2, 160);
    }
    ctx.restore();
  }
}
