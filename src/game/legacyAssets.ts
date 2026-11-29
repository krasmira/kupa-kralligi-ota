import { drawFlags } from './drawFlags';
import { drawBaked } from './filterCache';
import { drawExtraHero } from './extraHeroes';
import { getSeasonBiome, heroSizeFix } from './data';
import { drawGothicBiomeMap, drawGothicEnemy, drawGothicHero } from './gothicAssets';
import { drawDistinctHero } from './heroSprites';
import { pixelFx } from './pixelFx';
import { drawShadowAbyssalGate, drawShadowHero } from './shadowAssets';
import { drawLobbyGround, drawPixelCabin } from './ground';
import type { EnemyKind, HeroId } from './types';

/**
 * Legacy-Fantasy - High Forest 2.3 Real Pixel-Art Asset Loader & Renderer
 * Loads official sprite sheets, parallax forest layers, biome trees, tiles, and mobs
 * from `public/assets/Legacy-Fantasy - High Forest 2.3/`.
 */

const BASE = './assets/Legacy-Fantasy - High Forest 2.3';

type ReadyListener = () => void;

class LegacyAssetBank {
  private images = new Map<string, HTMLImageElement>();
  private listeners: ReadyListener[] = [];

  constructor() {
    this.load('sky', `${BASE}/Background/Background.png`);
    this.load('bgTrees', `${BASE}/Trees/Background.png`);
    this.load('tiles', `${BASE}/Assets/Tiles.png`);
    this.load('rocks', `${BASE}/Assets/Props-Rocks.png`);
    this.load('buildings', `${BASE}/Assets/Buildings.png`);

    // 5 Chapter Biome Tree Sheets
    this.load('tree_0', `${BASE}/Trees/Green-Tree.png`);
    this.load('tree_1', `${BASE}/Trees/Red-Tree.png`);
    this.load('tree_2', `${BASE}/Trees/Dark-Tree.png`);
    this.load('tree_3', `${BASE}/Trees/Golden-Tree.png`);
    this.load('tree_4', `${BASE}/Trees/Yellow-Tree.png`);

    // Real Animated Hero Sprite Sheets
    this.load('hero_idle', `${BASE}/Character/Idle/Idle-Sheet.png`);
    this.load('hero_run', `${BASE}/Character/Run/Run-Sheet.png`);
    this.load('hero_attack', `${BASE}/Character/Attack-01/Attack-01-Sheet.png`);

    // Real Animated Enemy Sprite Sheets (All naturally facing LEFT!)
    // Brown Boar
    this.load('boar_idle', `${BASE}/Mob/Boar/Idle/Idle-Sheet.png`);
    this.load('boar_run', `${BASE}/Mob/Boar/Run/Run-Sheet.png`);
    this.load('boar_hit', `${BASE}/Mob/Boar/Hit-Vanish/Hit-Sheet.png`);

    // White Alpha Boar
    this.load('wboar_idle', `${BASE}/Mob/Boar/Idle/Idle-Sheet-White.png`);
    this.load('wboar_run', `${BASE}/Mob/Boar/Run/Run-Sheet-White.png`);
    this.load('wboar_hit', `${BASE}/Mob/Boar/Hit-Vanish/Hit-Sheet-White.png`);

    // Black Shadow Boss Boar
    this.load('bboar_idle', `${BASE}/Mob/Boar/Idle/Idle-Sheet-export-Back.png`);
    this.load('bboar_run', `${BASE}/Mob/Boar/Run/Run-Sheet-Black.png`);
    this.load('bboar_hit', `${BASE}/Mob/Boar/Hit-Vanish/Hit-Sheet-Black.png`);

    // Armored Forest Snail
    this.load('snail_walk', `${BASE}/Mob/Snail/walk-Sheet.png`);
    this.load('snail_hide', `${BASE}/Mob/Snail/Hide-Sheet.png`);

    // Flying Forest Bee
    this.load('bee_fly', `${BASE}/Mob/Small Bee/Fly/Fly-Sheet.png`);
    this.load('bee_atk', `${BASE}/Mob/Small Bee/Attack/Attack-Sheet.png`);
    this.load('bee_hit', `${BASE}/Mob/Small Bee/Hit/Hit-Sheet.png`);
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

export const legacyAssets = new LegacyAssetBank();

const HERO_FILTERS: Record<HeroId, string> = {
  woodie: 'none',
  barbarian: 'none',
  knight: 'none',
  rogue: 'none',
  mage: 'none',
  heroine: 'none',
  dark_knight: 'none',
  werewolf: 'none',
  reaper: 'none',
  toad: 'none',
  nightmare: 'none',
  dancer: 'none',
  sorcerer: 'none',
  witch: 'none',
};

export interface LegacyActorOpts {
  walkPhase: number;
  isWalking: boolean;
  attackAnim: number;
  hitFlash: number;
  scale?: number;
  frozen?: boolean;
  burning?: number;
  eliteAura?: boolean;
}

/** Draw Real Legacy-Fantasy Animated Hero (Idle 4f / Run 8f / Attack 8f) */
export function drawLegacyHero(
  ctx: CanvasRenderingContext2D,
  heroId: HeroId,
  x: number,
  y: number,
  opts: LegacyActorOpts,
): boolean {
  const scale = opts.scale ?? 1;
  let sheetKey: 'hero_idle' | 'hero_run' | 'hero_attack' = 'hero_idle';
  let frameCount = 4;
  let frameW = 64;
  let frameH = 80;
  let frameIdx = Math.floor(Math.abs(opts.walkPhase) * 1.4) % 4;

  if (opts.attackAnim > 0.05) {
    sheetKey = 'hero_attack';
    frameCount = 8;
    frameW = 96;
    frameH = 80;
    frameIdx = Math.min(frameCount - 1, Math.floor((1 - opts.attackAnim) * frameCount));
  } else if (opts.isWalking) {
    sheetKey = 'hero_run';
    frameCount = 8;
    frameW = 80;
    frameH = 80;
    frameIdx = Math.floor(Math.abs(opts.walkPhase) * 1.15) % frameCount;
  }

  const sheet = legacyAssets.get(sheetKey);
  if (!sheet) return false;

  const drawScale = 1.42 * scale;
  const dw = frameW * drawScale;
  const dh = frameH * drawScale;

  ctx.save();
  ctx.translate(x, y);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(14, 18, 22, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * scale, 22 * scale, 6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.imageSmoothingEnabled = false;
  if (HERO_FILTERS[heroId] !== 'none') {
    ctx.filter = HERO_FILTERS[heroId];
  }
  if (opts.hitFlash > 0.15) {
    ctx.filter = `${ctx.filter === 'none' ? '' : ctx.filter + ' '}brightness(2.2)`;
  }

  // Feet sit ~12px from bottom of the 80px Legacy-Fantasy character frame
  const footOffset = 14 * drawScale;
  drawBaked(ctx, sheet, frameIdx * frameW, 0, frameW, frameH, -dw / 2, -dh + footOffset, dw, dh);
  ctx.restore();
  return true;
}

/** Draw Real Legacy-Fantasy Animated Enemy Mob (Boar, White Boar, Snail, Bee, Black Boss Boar) */
export function drawLegacyEnemy(
  ctx: CanvasRenderingContext2D,
  kind: EnemyKind,
  x: number,
  y: number,
  opts: LegacyActorOpts,
): boolean {
  const scale = opts.scale ?? 1;
  let sheetKey = 'boar_idle';
  let frameW = 48;
  let frameH = 32;
  let frameCount = 4;
  let frameIdx = 0;
  let baseMul = 1.65;
  let yHover = 0;

  if (kind === 'imp') {
    // Flying Forest Bee (64x64, 4 frames!)
    sheetKey = opts.hitFlash > 0.25 ? 'bee_hit' : opts.attackAnim > 0.08 ? 'bee_atk' : 'bee_fly';
    frameW = 64;
    frameH = 64;
    frameCount = 4;
    frameIdx = Math.floor(Math.abs(opts.walkPhase) * 2.2) % frameCount;
    baseMul = 1.25;
    yHover = -20 + Math.sin(opts.walkPhase * 1.4) * 6;
  } else if (kind === 'skeleton') {
    // Armored Forest Snail (48x32, 8 frames!)
    sheetKey = opts.hitFlash > 0.25 ? 'snail_hide' : 'snail_walk';
    frameW = 48;
    frameH = 32;
    frameCount = 8;
    frameIdx = Math.floor(Math.abs(opts.walkPhase) * 1.2) % frameCount;
    baseMul = 1.62;
  } else if (kind === 'orc') {
    // White Alpha Boar
    sheetKey = opts.hitFlash > 0.25 ? 'wboar_hit' : opts.isWalking || opts.attackAnim > 0.05 ? 'wboar_run' : 'wboar_idle';
    frameCount = sheetKey === 'wboar_run' ? 6 : 4;
    frameIdx = Math.floor(Math.abs(opts.walkPhase) * 1.4) % frameCount;
    baseMul = 1.78;
  } else if (kind === 'boss_troll' || kind === 'boss_golem') {
    // Giant Shadow Black Alpha Boar Boss
    sheetKey = opts.hitFlash > 0.25 ? 'bboar_hit' : opts.isWalking || opts.attackAnim > 0.05 ? 'bboar_run' : 'bboar_idle';
    frameCount = sheetKey === 'bboar_run' ? 6 : 4;
    frameIdx = Math.floor(Math.abs(opts.walkPhase) * 1.3) % frameCount;
    baseMul = kind === 'boss_golem' ? 1.95 : 1.85;
  } else {
    // Brown Forest Boar (goblin)
    sheetKey = opts.hitFlash > 0.25 ? 'boar_hit' : opts.isWalking || opts.attackAnim > 0.05 ? 'boar_run' : 'boar_idle';
    frameCount = sheetKey === 'boar_run' ? 6 : 4;
    frameIdx = Math.floor(Math.abs(opts.walkPhase) * 1.45) % frameCount;
    baseMul = 1.62;
  }

  const sheet = legacyAssets.get(sheetKey);
  if (!sheet) return false;

  const drawScale = baseMul * scale;
  const dw = frameW * drawScale;
  const dh = frameH * drawScale;
  const lunge = opts.attackAnim > 0 ? -Math.sin(opts.attackAnim * Math.PI) * 12 * scale : 0;

  ctx.save();
  ctx.translate(x + lunge, y);

  // Purple elite/boss aura
  if (opts.eliteAura || kind === 'boss_troll' || kind === 'boss_golem') {
    const aura = ctx.createRadialGradient(0, -dh * 0.42 + yHover, 4, 0, -dh * 0.42 + yHover, dw * 0.62);
    aura.addColorStop(0, 'rgba(168, 85, 247, 0.52)');
    aura.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -dh * 0.42 + yHover, dw * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(14, 18, 22, 0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * scale, (kind === 'imp' ? 15 : 24) * scale, 5.5 * scale, 0, 0, Math.PI * 2);
  if (!drawFlags.noShadow) ctx.fill();

  ctx.imageSmoothingEnabled = false;
  if (opts.hitFlash > 0.18) {
    ctx.filter = 'brightness(2.1)';
  } else if (opts.frozen) {
    ctx.filter = 'hue-rotate(175deg) brightness(1.35) saturate(1.6)';
  }

  const footPad = kind === 'imp' ? 12 * drawScale : 2 * drawScale;
  drawBaked(ctx, sheet, frameIdx * frameW, 0, frameW, frameH, -dw / 2, -dh + footPad + yHover, dw, dh);

  // Flame burn spark indicator
  if (opts.burning && opts.burning > 0) {
    ctx.filter = 'none';
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(dw * 0.22, -dh * 0.65 + yHover, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(dw * 0.22, -dh * 0.65 + yHover, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return true;
}

/**
 * Draw Real Legacy-Fantasy Multi-Biome Map (Ch1 Forest, Ch2 Snow/Frost, Ch3 Hell/Inferno, Ch4 Shadow Crypt, Ch5 Dragon Spire!)
 */
/**
 * Seamless multi-layered misty pine forest silhouette (eliminates all vertical
 * rectangular sprite-sheet crop seams in both Lobby and Battle views!).
 */
function drawSeamlessPineRidge(
  ctx: CanvasRenderingContext2D,
  width: number,
  baseY: number,
  scrollX: number,
  parallax: number,
  color: string,
  highlight: string,
  treeSpacing: number,
  minH: number,
  maxH: number,
  seed: number,
): void {
  const span = treeSpacing * 7;
  const off = ((scrollX * parallax) % span + span) % span;

  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(0, baseY - minH * 0.42, width, minH * 0.62 + 30);

  for (let rep = -1; rep <= Math.ceil(width / span) + 1; rep++) {
    for (let k = 0; k < 7; k++) {
      const hFrac = (Math.sin(k * 2.37 + seed) + 1) * 0.5;
      const th = minH + hFrac * (maxH - minH);
      const tw = th * (0.44 + ((k + seed) % 3) * 0.05);
      const cx = Math.floor(rep * span + k * treeSpacing - off);
      const topY = Math.floor(baseY - th);

      ctx.fillStyle = color;
      for (let tier = 0; tier < 4; tier++) {
        const t0 = tier / 4;
        const t1 = (tier + 1.25) / 4;
        const yTop = topY + th * t0 * 0.82;
        const yBot = topY + th * Math.min(1, t1 * 0.92);
        const halfW = tw * (0.28 + t0 * 0.34);
        ctx.beginPath();
        ctx.moveTo(cx, yTop);
        ctx.lineTo(cx + halfW, yBot);
        ctx.lineTo(cx - halfW, yBot);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = highlight;
      ctx.beginPath();
      ctx.moveTo(cx, topY);
      ctx.lineTo(cx - tw * 0.24, topY + th * 0.38);
      ctx.lineTo(cx, topY + th * 0.32);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawLegacyForestMap(
  ctx: CanvasRenderingContext2D,
  stageW: number,
  surfaceBottomY: number,
  scrollX: number,
  chapter: number,
  time = 0,
): boolean {
  // Real Gothicvania Hand-Drawn Parallax Maps for Seasons 2..5 (Global Ch 16..75)!
  const { season, biomeIndex: biomeIdx } = getSeasonBiome(chapter);
  if (season >= 2 && drawGothicBiomeMap(ctx, stageW, surfaceBottomY, scrollX, chapter, time, false)) {
    return true;
  }

  const sky = legacyAssets.get('sky');
  const bgTrees = legacyAssets.get('bgTrees');
  const tiles = legacyAssets.get('tiles');
  const rocks = legacyAssets.get('rocks');
  // Map biome to best matching tree sheet: Ch1=Green, Ch2=Golden(frosted), Ch3=Red(scorched), Ch4=Dark, Ch5=Red
  const treeMap = ['tree_0', 'tree_3', 'tree_1', 'tree_2', 'tree_1'];
  const biomeTree = legacyAssets.get(treeMap[biomeIdx]) ?? legacyAssets.get('tree_0');

  if (!sky || !bgTrees || !tiles) return false;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, -240, stageW, surfaceBottomY + 244);
  ctx.clip();
  ctx.imageSmoothingEnabled = false;

  // 1. Distinct Biome Sky Backdrop (extended upward for deep camera framing!)
  const skyThemes = [
    { top: '#5BC4E6', mid: '#A8E6F4', bot: '#DCF7FF', useSkyPng: 0.96 }, // Ch1: Yeşil Orman
    { top: '#0C4A6E', mid: '#38BDF8', bot: '#E0F2FE', useSkyPng: 0.32 }, // Ch2: Buzul Vadi (KARLI!)
    { top: '#180305', mid: '#7F1D1D', bot: '#EA580C', useSkyPng: 0.14 }, // Ch3: Cehennem Çukuru (CEHENNEM!)
    { top: '#09061A', mid: '#2E1065', bot: '#6D28D9', useSkyPng: 0.18 }, // Ch4: Karanlık Zindan
    { top: '#2A0810', mid: '#991B1B', bot: '#F59E0B', useSkyPng: 0.16 }, // Ch5: Ejderha Zirvesi
  ];
  const st = skyThemes[biomeIdx];
  const skyTopGrad = ctx.createLinearGradient(0, -240, 0, surfaceBottomY - 60);
  skyTopGrad.addColorStop(0, st.top);
  skyTopGrad.addColorStop(0.55, st.mid);
  skyTopGrad.addColorStop(1, st.bot);
  ctx.fillStyle = skyTopGrad;
  ctx.fillRect(0, -240, stageW, surfaceBottomY + 240);

  const skyScroll = ((scrollX * 0.06) % stageW + stageW) % stageW;
  ctx.save();
  ctx.globalAlpha = st.useSkyPng;
  drawBaked(ctx, sky, -skyScroll, -240, stageW + 2, surfaceBottomY + 180);
  drawBaked(ctx, sky, stageW - skyScroll, -240, stageW + 2, surfaceBottomY + 180);
  ctx.restore();

  // Biome Celestial / Horizon Glow (Winter Sun, Hell Magma Glow, Crypt Moon, Dragon Storm!)
  if (biomeIdx === 1) {
    const sun = ctx.createRadialGradient(stageW * 0.78, 72, 6, stageW * 0.78, 72, 86);
    sun.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    sun.addColorStop(0.4, 'rgba(186, 230, 253, 0.35)');
    sun.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, -40, stageW, 220);
  } else if (biomeIdx === 2 || biomeIdx === 4) {
    const lavaGlow = ctx.createLinearGradient(0, 140, 0, 290);
    lavaGlow.addColorStop(0, 'rgba(234, 88, 12, 0)');
    lavaGlow.addColorStop(1, biomeIdx === 2 ? 'rgba(239, 68, 68, 0.45)' : 'rgba(245, 158, 11, 0.4)');
    ctx.fillStyle = lavaGlow;
    ctx.fillRect(0, 140, stageW, 150);
  } else if (biomeIdx === 3) {
    ctx.fillStyle = '#EDE9FE';
    ctx.beginPath();
    ctx.arc(stageW * 0.78, 72, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2E1065';
    ctx.beginPath();
    ctx.arc(stageW * 0.78 + 8, 68, 19, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2 & 3. Seamless Misty Parallax Pine Ridges (zero vertical crop seams!)
  const battleRidges = [
    { far: '#4b7a79', farHi: '#629492', mid: '#2a5248', midHi: '#386b5e' }, // Ch1 Green Forest
    { far: '#648ba8', farHi: '#8bb4d1', mid: '#3a5c78', midHi: '#527896' }, // Ch2 Frost Valley
    { far: '#5c2121', farHi: '#7a2e2e', mid: '#3b1215', midHi: '#521a1e' }, // Ch3 Hell Pit
    { far: '#392859', farHi: '#4e3878', mid: '#22153d', midHi: '#312054' }, // Ch4 Dark Dungeon
    { far: '#6b3820', farHi: '#8a4a2b', mid: '#452012', midHi: '#5e2d1a' }, // Ch5 Dragon Peak
  ][biomeIdx];

  const ridgeBaseY = surfaceBottomY - 56;
  // Full-screen scale: stretch ridges & trees to fill the whole battle sky
  const FS = Math.max(1, (ridgeBaseY + 240) / 330);
  drawSeamlessPineRidge(ctx, stageW, ridgeBaseY + 12, scrollX, 0.16, battleRidges.far, battleRidges.farHi, 48 * FS, 155 * FS, 218 * FS, 1);
  drawSeamlessPineRidge(ctx, stageW, ridgeBaseY + 14, scrollX, 0.34, battleRidges.mid, battleRidges.midHi, 56 * FS, 128 * FS, 186 * FS, 4);

  // 4. Foreground Biome Trees (Snowy frosted pines in Ch2, scorched hell trees in Ch3!)
  ctx.save();
  if (biomeTree) {
    if (biomeIdx === 1) ctx.filter = 'hue-rotate(150deg) brightness(1.35) saturate(0.42)';
    else if (biomeIdx === 2) ctx.filter = 'brightness(0.45) contrast(1.25) saturate(1.4)';
    const treeSpan = 230 * FS;
    const tOff = ((scrollX * 0.65) % treeSpan + treeSpan) % treeSpan;
    for (let i = -1; i <= Math.ceil(stageW / treeSpan) + 1; i++) {
      const tx = i * treeSpan - tOff;
      drawBaked(ctx, biomeTree, 0, 384, 112, 320, tx - 14, 314 - 280 * FS, 118 * FS, 280 * FS);
      drawBaked(ctx, biomeTree, 0, 720, 96, 208, tx + 116 * FS, 312 - 186 * FS, 98 * FS, 186 * FS);
    }
  }
  ctx.restore();

  // 5. Biome Trailside Bushes / Volcanic Spires / Snow Drifts!
  const bushSpan = 160;
  const bOff = ((scrollX * 0.85) % bushSpan + bushSpan) % bushSpan;
  if (biomeIdx === 1) {
    // Crisp Snow Drifts along icy forest edge
    for (let i = -1; i <= 4; i++) {
      const bx = i * bushSpan - bOff;
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.ellipse(bx + 54, 286, 62, 22, 0, Math.PI, 0);
      ctx.ellipse(bx + 128, 286, 52, 18, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(bx + 50, 282, 46, 14, 0, Math.PI, 0);
      ctx.fill();
    }
  } else if (biomeIdx === 2) {
    // Jagged Volcanic Obsidian Rocks + Glowing Lava Vents in Hell!
    for (let i = -1; i <= 4; i++) {
      const bx = i * bushSpan - bOff;
      ctx.fillStyle = '#1F0B0D';
      ctx.beginPath();
      ctx.moveTo(bx + 10, 288);
      ctx.lineTo(bx + 36, 246);
      ctx.lineTo(bx + 68, 288);
      ctx.lineTo(bx + 112, 254);
      ctx.lineTo(bx + 148, 288);
      ctx.closePath();
      ctx.fill();
      // Glowing molten lava vent seam
      ctx.fillStyle = `rgba(249, 115, 22, ${(0.55 + 0.35 * Math.sin(time * 4 + i)).toFixed(2)})`;
      ctx.fillRect(bx + 34, 260, 4, 24);
      ctx.fillRect(bx + 110, 266, 3, 18);
    }
  } else {
    const bushSy = biomeIdx === 4 ? 52 : biomeIdx === 3 ? 104 : 0;
    for (let i = -1; i <= 4; i++) {
      drawBaked(ctx, tiles, 272, bushSy, 128, 48, i * bushSpan - bOff, 240, 166, 62);
    }
  }

  // 6. Biome-Specific Props along the trail!
  const propSpan = 220;
  const pOff = ((scrollX) % propSpan + propSpan) % propSpan;
  for (let i = -1; i <= 3; i++) {
    const px = i * propSpan - pOff;
    if (biomeIdx === 1) {
      // Glowing Cyan Ice Crystals (Snow Map!)
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.moveTo(px + 48, 284);
      ctx.lineTo(px + 58, 250);
      ctx.lineTo(px + 68, 284);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      ctx.moveTo(px + 62, 284);
      ctx.lineTo(px + 72, 260);
      ctx.lineTo(px + 80, 284);
      ctx.closePath();
      ctx.fill();
    } else if (biomeIdx === 2) {
      // Glowing Hell Lava Pools & Charred Pillars!
      const glow = 0.65 + 0.35 * Math.sin(time * 5 + i);
      ctx.fillStyle = `rgba(239, 68, 68, ${(glow * 0.85).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(px + 135, 290, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.ellipse(px + 135, 290, 12, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (biomeIdx === 3) {
      // Glowing Purple Rune Obelisk (Shadow Crypt!)
      ctx.fillStyle = '#1E1B4B';
      ctx.fillRect(px + 52, 244, 18, 42);
      ctx.fillStyle = '#A855F7';
      ctx.fillRect(px + 59, 252, 4, 24);
    } else {
      if (rocks) drawBaked(ctx, rocks, 64, 114, 64, 50, px + 34, 248, 56, 44);
      drawBaked(ctx, tiles, 256, 246, 32, 26, px + 146, 264, 32, 26);
    }
  }

  // 7. Distinct Biome Ground Road & Foreground Edge!
  const roadColors = [
    ['#729A2E', '#B69A6B', '#9F8054', '#58442E'], // Ch1: Forest dirt road
    ['#FFFFFF', '#E2E8F0', '#CBD5E1', '#64748B'], // Ch2: Crisp Snow-packed trail!
    ['#450A0A', '#2B1618', '#1F0F11', '#140809'], // Ch3: Charred Hell obsidian road!
    ['#312E81', '#3B3F54', '#26293B', '#151726'], // Ch4: Dark Crypt cobblestone!
    ['#7C2D12', '#522C24', '#3B1D19', '#1F0E0D'], // Ch5: Dragon Spire volcanic road!
  ];
  const rc = roadColors[biomeIdx];
  const roadGrad = ctx.createLinearGradient(0, 280, 0, surfaceBottomY);
  roadGrad.addColorStop(0, rc[0]);
  roadGrad.addColorStop(0.22, rc[1]);
  roadGrad.addColorStop(0.75, rc[2]);
  roadGrad.addColorStop(1, rc[3]);
  ctx.fillStyle = roadGrad;
  ctx.fillRect(0, 282, stageW, surfaceBottomY - 282);

  // Hell Molten Lava Cracks glowing across the obsidian road (Ch3 & Ch5!)
  if (biomeIdx === 2 || biomeIdx === 4) {
    const crackOff = ((scrollX) % 140 + 140) % 140;
    const pulse = 0.6 + 0.4 * Math.sin(time * 4.2);
    ctx.strokeStyle = biomeIdx === 2 ? `rgba(249, 115, 22, ${pulse.toFixed(2)})` : `rgba(250, 204, 21, ${(pulse * 0.8).toFixed(2)})`;
    ctx.lineWidth = 2.6;
    for (let i = -1; i <= 4; i++) {
      const cx = i * 140 - crackOff;
      ctx.beginPath();
      ctx.moveTo(cx + 12, 326);
      ctx.lineTo(cx + 42, 318);
      ctx.lineTo(cx + 68, 332);
      ctx.lineTo(cx + 96, 322);
      ctx.stroke();
    }
  }

  // Foreground Edge Tiles (Snowbank + Icicles in Ch2, Glowing Obsidian Magma Edge in Ch3, Mossy Grass in Ch1!)
  const tileW = 80;
  const tileOff = ((scrollX) % tileW + tileW) % tileW;
  if (biomeIdx === 1) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, surfaceBottomY - 18, stageW, 18);
    ctx.fillStyle = '#93C5FD';
    for (let i = -1; i <= Math.ceil(stageW / 32) + 1; i++) {
      const ix = i * 32 - (tileOff % 32);
      ctx.beginPath();
      ctx.moveTo(ix, surfaceBottomY - 6);
      ctx.lineTo(ix + 10, surfaceBottomY - 6);
      ctx.lineTo(ix + 5, surfaceBottomY + 8);
      ctx.closePath();
      ctx.fill();
    }
  } else if (biomeIdx === 2) {
    ctx.fillStyle = '#291012';
    ctx.fillRect(0, surfaceBottomY - 16, stageW, 18);
    ctx.fillStyle = `rgba(249, 115, 22, ${(0.7 + 0.3 * Math.sin(time * 4.5)).toFixed(2)})`;
    ctx.fillRect(0, surfaceBottomY - 16, stageW, 3);
  } else {
    ctx.save();
    if (biomeIdx === 3) ctx.filter = 'hue-rotate(155deg) brightness(0.65)';
    else if (biomeIdx === 4) ctx.filter = 'sepia(0.75) hue-rotate(-35deg) brightness(0.62)';
    for (let i = -1; i <= Math.ceil(stageW / tileW) + 1; i++) {
      drawBaked(ctx, tiles, 0, 0, 80, 48, i * tileW - tileOff, surfaceBottomY - 34, tileW, 48);
    }
    ctx.restore();
  }

  // 8. Live Biome Weather Particles (Snowflakes in Ch2, Rising Hell Embers in Ch3/Ch5, Fireflies in Ch1, Ghost Wisps in Ch4!)
  ctx.save();
  const count = biomeIdx === 1 ? 34 : biomeIdx === 2 ? 22 : 14;
  for (let i = 0; i < count; i++) {
    let mx = ((i * 71 + time * (biomeIdx === 1 ? -18 : 14) + Math.sin(time * 1.4 + i) * 14) % (stageW + 20) + stageW + 20) % (stageW + 20) - 10;
    let my = 0;
    let color = '#FEF08A';
    let r = 1.8;
    if (biomeIdx === 1) {
      // Falling snowflakes: every flake gets its own random lane, speed, size and sway
      const h1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      const h2 = Math.sin(i * 269.5 + 183.3) * 24634.6345;
      const rx = h1 - Math.floor(h1);
      const ry = h2 - Math.floor(h2);
      const fall = 26 + ry * 38;
      const span = surfaceBottomY + 80;
      my = ((ry * span + time * fall) % span) - 60;
      mx = ((rx * (stageW + 40) + Math.sin(time * (0.6 + rx) + i * 2.3) * (10 + ry * 14) - time * 9 * (0.5 + rx)) % (stageW + 40) + stageW + 40) % (stageW + 40) - 20;
      color = '#FFFFFF';
      r = 1.1 + ry * 2.1;
    } else if (biomeIdx === 2 || biomeIdx === 4) {
      // Rising Glowing Lava Embers!
      my = surfaceBottomY - ((i * 53 + time * (46 + (i % 4) * 14)) % (surfaceBottomY + 40));
      color = i % 2 === 0 ? '#FB923C' : '#FDE047';
      r = 1.7 + (i % 3) * 0.7;
    } else if (biomeIdx === 3) {
      // Drifting Purple Crypt Wisps!
      my = 80 + ((i * 43) % 210) + Math.sin(time * 2 + i) * 14;
      color = i % 2 === 0 ? '#C084FC' : '#67E8F9';
      r = 2.0 + (i % 2) * 0.8;
    } else {
      // Golden Forest Fireflies!
      my = 90 + ((i * 41) % 190) + Math.sin(time * 1.8 + i) * 12;
      color = '#FEF08A';
      r = 1.6 + (i % 2) * 0.7;
    }
    ctx.globalAlpha = 0.4 + 0.55 * (0.5 + 0.5 * Math.sin(time * 3 + i * 1.7));
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
  return true;
}

/**
 * Draw Floating Pixel-Art Legacy-Fantasy Forest Island on Home Lobby Canvas!
 */
export function drawLegacyFloatingIsland(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  heroId: HeroId,
  phase: number,
): boolean {
  const tiles = legacyAssets.get('tiles');
  const rocks = legacyAssets.get('rocks');
  const tree = legacyAssets.get('tree_0');
  if (!tiles || !tree) return false;

  const floatY = Math.sin(phase * 0.65) * 4.5;
  ctx.save();
  ctx.translate(cx, cy + floatY);
  ctx.imageSmoothingEnabled = false;

  // Soft white pixel clouds behind island
  ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.beginPath();
  ctx.arc(-56, -78, 24, 0, Math.PI * 2);
  ctx.arc(-16, -90, 34, 0, Math.PI * 2);
  ctx.arc(28, -82, 28, 0, Math.PI * 2);
  ctx.arc(68, -72, 22, 0, Math.PI * 2);
  ctx.fill();

  // Real Legacy-Fantasy Pine Trees growing on the floating island!
  drawBaked(ctx, tree, 0, 720, 96, 208, 10, -148, 86, 166);
  drawBaked(ctx, tree, 0, 944, 96, 144, -92, -96, 72, 108);

  // Lush pixel bush behind hero
  drawBaked(ctx, tiles, 272, 0, 128, 48, -68, -28, 136, 46);

  // Floating rocky underside
  ctx.fillStyle = '#3C322A';
  ctx.beginPath();
  ctx.moveTo(-104, 18);
  ctx.lineTo(-66, 62);
  ctx.lineTo(12, 82);
  ctx.lineTo(74, 56);
  ctx.lineTo(104, 18);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#261E19';
  ctx.beginPath();
  ctx.moveTo(-66, 62);
  ctx.lineTo(12, 82);
  ctx.lineTo(8, 34);
  ctx.lineTo(-48, 30);
  ctx.closePath();
  ctx.fill();

  // Real Legacy-Fantasy Mossy Grass Ground Blocks forming the island top!
  drawBaked(ctx, tiles, 0, 0, 80, 64, -104, -6, 76, 56);
  drawBaked(ctx, tiles, 0, 0, 80, 64, -36, -8, 76, 58);
  drawBaked(ctx, tiles, 0, 0, 80, 64, 32, -6, 76, 56);

  // Mossy rock & red mushroom props on island rim
  if (rocks) {
    drawBaked(ctx, rocks, 64, 114, 64, 50, 48, -14, 42, 34);
  }
  drawBaked(ctx, tiles, 256, 246, 32, 26, -78, -8, 24, 20);

  // Real Animated Legacy-Fantasy Hero standing on the island!
  drawLegacyHero(ctx, heroId, -22, 6, {
    walkPhase: phase,
    isWalking: false,
    attackAnim: 0,
    hitFlash: 0,
    scale: 1.15,
  });

  ctx.restore();
  return true;
}


/**
 * Full-Bleed Animated Legacy-Fantasy Home Lobby World Scene!
 * Changes sky, biome trees, lighting, and drifting atmospheric particles per Chapter (1..5),
 * placing the animated Legacy-Fantasy Hero right on a lush mossy forest clearing with
 * background cave entrance, bridge/boulders, mushrooms, and ambient wildlife!
 */
let skipLobbyHero = false;
/** Draw the lobby world as a pure backdrop (no running hero), e.g. behind the heroes hall. */
export function drawLobbyBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, heroId: HeroId, chapter: number): boolean {
  skipLobbyHero = true;
  try {
    return drawLegacyLobbyWorld(ctx, w, h, heroId, chapter, 1.3);
  } finally {
    skipLobbyHero = false;
  }
}

export function drawLegacyLobbyWorld(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  heroId: HeroId,
  chapter: number,
  phase: number,
): boolean {
  const groundY = Math.round(h * 0.69);
  const scrollX = phase * 22;

  const drawRunningDust = (footX: number, footY: number, dustColor: string): void => {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const t = ((phase * 1.9 + i * 0.33) % 1 + 1) % 1;
      const dx = footX - 14 - t * 34;
      const dy = footY - 2 - t * 9 + Math.sin(t * Math.PI * 2 + i) * 1.5;
      const r = (1 - t) * 4.4 + 1.1;
      ctx.globalAlpha = (1 - t) * 0.42;
      ctx.fillStyle = dustColor;
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const { season, biomeIndex: biomeIdx } = getSeasonBiome(chapter);

  // Real Gothicvania Hand-Drawn Parallax World for Seasons 2..5!
  if (season >= 2 && drawGothicBiomeMap(ctx, w, h, scrollX, chapter, phase, true, h)) {
    // Biome ambient hovering creature (Fire-Skull in S3/S5, Flying-Eye in S4, Bee in S2)
    const ambOpts = {
      walkPhase: phase * 1.4,
      isWalking: true,
      attackAnim: 0,
      hitFlash: 0,
      scale: 0.78,
    };
    if (!drawGothicEnemy(ctx, 'imp', chapter, w * 0.78 + Math.sin(phase * 0.9) * 14, groundY - 22, ambOpts)) {
      drawLegacyEnemy(ctx, 'imp', w * 0.78 + Math.sin(phase * 0.9) * 14, groundY - 26, ambOpts);
    }

    // Subtle dust / snow / ember puffs behind running hero's heels!
    const dustColors = ['#E2E8F0', '#E0F2FE', '#FB923C', '#A78BFA', '#FDE047', '#CBD5E1', '#BAE6FD'];
    const walkY = drawLobbyGround(ctx, season, w, h, groundY, scrollX);
    drawRunningDust(w * 0.5, walkY, dustColors[biomeIdx]);

    // Active Playable Hero Front & Center — running briskly to the right!
    const heroOpts = {
      walkPhase: phase * 1.55,
      isWalking: true,
      attackAnim: 0,
      hitFlash: 0,
      scale: 1.25 * heroSizeFix(heroId),
    };
    if (
      !skipLobbyHero &&
    !drawExtraHero(ctx, heroId, w * 0.5, walkY, heroOpts) &&
      !drawGothicHero(ctx, heroId, w * 0.5, walkY, heroOpts) &&
      !drawShadowHero(ctx, heroId, w * 0.5, walkY, heroOpts) &&
      !drawDistinctHero(ctx, heroId, w * 0.5, walkY, heroOpts)
    ) {
      drawLegacyHero(ctx, heroId, w * 0.5, walkY, heroOpts);
    }
    return true;
  }

  const sky = legacyAssets.get('sky');
  const bgTrees = legacyAssets.get('bgTrees');
  const tiles = legacyAssets.get('tiles');
  const rocks = legacyAssets.get('rocks');
  const biomeTree = legacyAssets.get(`tree_${biomeIdx}`) ?? legacyAssets.get('tree_0');

  if (!bgTrees || !tiles) return false;

  const themes = [
    // Ch 1: Yeşil Orman — Sunlit emerald meadow
    { skyTop: '#38A8F5', skyMid: '#8CE0FF', skyBot: '#D7F9FF', ray: 'rgba(255,252,214,0.18)', mote: '#FEF08A', grass: '#6C9A28', roadA: '#C7A976', roadB: '#9E7C4E', bushSy: 0, useSkyPng: true },
    // Ch 2: Buzul Vadi — Crisp snowy winter wonderland!
    { skyTop: '#0C4A6E', skyMid: '#38BDF8', skyBot: '#E0F2FE', ray: 'rgba(255,255,255,0.24)', mote: '#FFFFFF', grass: '#F8FAFC', roadA: '#E2E8F0', roadB: '#94A3B8', bushSy: 104, useSkyPng: false },
    // Ch 3: Cehennem Çukuru — Fiery volcanic hell & molten lava!
    { skyTop: '#160305', skyMid: '#7F1D1D', skyBot: '#EA580C', ray: 'rgba(251,146,60,0.22)', mote: '#FB923C', grass: '#450A0A', roadA: '#2B1618', roadB: '#1A0B0D', bushSy: 52, useSkyPng: false },
    // Ch 4: Karanlık Zindan — Mystical violet twilight
    { skyTop: '#09061A', skyMid: '#2E1065', skyBot: '#6D28D9', ray: 'rgba(196,181,253,0.14)', mote: '#C4B5FD', grass: '#312E81', roadA: '#3B3F54', roadB: '#1E2233', bushSy: 104, useSkyPng: false },
    // Ch 5: Ejderha Zirvesi — Dramatic golden-crimson storm peak
    { skyTop: '#2A0810', skyMid: '#991B1B', skyBot: '#F59E0B', ray: 'rgba(253,186,116,0.18)', mote: '#FDE047', grass: '#7C2D12', roadA: '#522C24', roadB: '#2A1412', bushSy: 52, useSkyPng: false },
  ];
  const th = themes[biomeIdx];

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  // 1. Rich Biome Sky Backdrop
  const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
  skyGrad.addColorStop(0, th.skyTop);
  skyGrad.addColorStop(0.58, th.skyMid);
  skyGrad.addColorStop(1, th.skyBot);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Crisp pixel cloud sky overlay on Ch1 (or tinted clouds on other chapters!)
  if (sky) {
    ctx.save();
    ctx.globalAlpha = th.useSkyPng ? 0.92 : 0.24;
    const drift = ((phase * 5) % w + w) % w;
    drawBaked(ctx, sky, -drift, 0, w + 2, groundY);
    drawBaked(ctx, sky, w - drift, 0, w + 2, groundY);
    ctx.restore();
  }

  // Diagonal Warm Sunbeams / God-Rays streaming from top-left
  ctx.save();
  ctx.fillStyle = th.ray;
  ctx.beginPath();
  ctx.moveTo(w * 0.08, 0);
  ctx.lineTo(w * 0.34, 0);
  ctx.lineTo(w * 0.62, groundY);
  ctx.lineTo(w * 0.28, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w * 0.44, 0);
  ctx.lineTo(w * 0.6, 0);
  ctx.lineTo(w * 0.88, groundY);
  ctx.lineTo(w * 0.68, groundY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 2. Seamless Misty Pine Mountain Silhouettes (Zero vertical rectangular seams!)
  const lobbyRidges = [
    { far: '#4e7e7d', farHi: '#679b99', mid: '#2a5449', midHi: '#386e60' }, // Ch1 Green Forest
    { far: '#6890ad', farHi: '#8eb8d6', mid: '#3a5d7a', midHi: '#517a9b' }, // Ch2 Frost Valley
    { far: '#5c2121', farHi: '#7a2e2e', mid: '#3b1215', midHi: '#521a1e' }, // Ch3 Hell Pit
    { far: '#392859', farHi: '#4e3878', mid: '#22153d', midHi: '#312054' }, // Ch4 Dark Dungeon
    { far: '#6b3820', farHi: '#8a4a2b', mid: '#452012', midHi: '#5e2d1a' }, // Ch5 Dragon Peak
  ][biomeIdx];

  // Full-screen scale: ridges & pines fill the whole sky down to the road
  const LS = Math.max(1, groundY / 380);
  drawSeamlessPineRidge(ctx, w, groundY + 12, scrollX, 0.16, lobbyRidges.far, lobbyRidges.farHi, 52 * LS, 185 * LS, 265 * LS, 2);
  drawSeamlessPineRidge(ctx, w, groundY + 14, scrollX, 0.34, lobbyRidges.mid, lobbyRidges.midHi, 60 * LS, 150 * LS, 224 * LS, 5);

  // 3. Real Legacy-Fantasy Biome Foreground Pines (scrolling smoothly!)
  if (biomeTree) {
    const treeSpan = 240 * LS;
    const tOff = ((scrollX * 0.62) % treeSpan + treeSpan) % treeSpan;
    for (let i = -1; i <= Math.ceil(w / treeSpan) + 1; i++) {
      const tx = i * treeSpan - tOff;
      drawBaked(ctx, biomeTree, 0, 384, 112, 320, tx - 20, groundY + 22 - 332 * LS, 142 * LS, 332 * LS);
      drawBaked(ctx, biomeTree, 0, 720, 96, 208, tx + 114 * LS, groundY + 6 - 202 * LS, 100 * LS, 202 * LS);
    }
  }

  // 4. Rolling Pixel Forest Bushes along clearing edge (scrolling!)
  const bushSpan = 126;
  const bOff = ((scrollX * 0.85) % bushSpan + bushSpan) % bushSpan;
  for (let bx = -bOff - bushSpan; bx < w + bushSpan; bx += bushSpan) {
    drawBaked(ctx, tiles, 272, th.bushSy, 128, 48, bx, groundY - 52, 150, 56);
  }

  // 5. Scenic Fantasy Props (scrolling smoothly with ground!)
  const propSpan = 420;
  const pOff = ((scrollX * 0.9) % propSpan + propSpan) % propSpan;
  for (let px = -pOff - propSpan; px < w + propSpan; px += propSpan) {
    const usedGate =
      (biomeIdx === 2 || biomeIdx === 4) &&
      drawShadowAbyssalGate(ctx, px + 260, groundY - 78, 176, 84);
    if (!usedGate) {
      drawPixelCabin(ctx, px + 286, groundY + 14, 3, phase + px * 0.01);
    }
    if (rocks) {
      drawBaked(ctx, rocks, 64, 114, 64, 50, px + 24, groundY - 40, 62, 48);
      drawBaked(ctx, rocks, 128, 118, 48, 46, px + 220, groundY - 32, 46, 44);
    }
    drawBaked(ctx, tiles, 256, 246, 32, 26, px + 96, groundY - 22, 34, 28);
    if (biomeIdx === 0) {
      pixelFx.drawLoop(ctx, 'campfire', px + 178, groundY + 6, phase * 0.2, 0.46, px * 0.01);
    }
  }

  // 6. Biome Ground Trail & Clean Slate/Snow/Obsidian Base (groundY .. h)
  const earthGrad = ctx.createLinearGradient(0, groundY - 8, 0, h);
  earthGrad.addColorStop(0, th.grass);
  earthGrad.addColorStop(0.14, th.roadA);
  earthGrad.addColorStop(0.42, th.roadB);
  earthGrad.addColorStop(0.56, biomeIdx === 1 ? '#1E3A5F' : biomeIdx === 2 ? '#290B0E' : '#141E2B');
  earthGrad.addColorStop(1, '#0A0F18');
  ctx.fillStyle = earthGrad;
  ctx.fillRect(0, groundY - 8, w, h - groundY + 8);

  // Biome-specific foreground trail accents (Lava fissures in Hell Ch3, Ice crystals in Snow Ch2!)
  const cliffY = groundY + 56;
  if (biomeIdx === 1) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, cliffY - 6, w, 16);
    ctx.fillStyle = '#93C5FD';
    for (let ix = 8; ix < w; ix += 28) {
      ctx.beginPath();
      ctx.moveTo(ix, cliffY + 8);
      ctx.lineTo(ix + 10, cliffY + 8);
      ctx.lineTo(ix + 5, cliffY + 22);
      ctx.closePath();
      ctx.fill();
    }
  } else if (biomeIdx === 2) {
    const pulse = 0.65 + 0.35 * Math.sin(phase * 3.5);
    ctx.strokeStyle = `rgba(249, 115, 22, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(24, groundY + 34);
    ctx.lineTo(118, groundY + 24);
    ctx.lineTo(186, groundY + 42);
    ctx.lineTo(298, groundY + 28);
    ctx.lineTo(410, groundY + 38);
    ctx.stroke();
    ctx.fillStyle = '#2B0D10';
    ctx.fillRect(0, cliffY, w, 16);
    ctx.fillStyle = `rgba(249, 115, 22, ${(pulse * 0.9).toFixed(2)})`;
    ctx.fillRect(0, cliffY, w, 3);
  } else {
    ctx.save();
    if (biomeIdx === 3) ctx.filter = 'hue-rotate(155deg) brightness(0.65)';
    else if (biomeIdx === 4) ctx.filter = 'sepia(0.75) hue-rotate(-35deg) brightness(0.62)';
    const tileSpan = 80;
    const tOff = ((scrollX * 1.0) % tileSpan + tileSpan) % tileSpan;
    for (let tx = -tOff - tileSpan; tx < w + tileSpan; tx += tileSpan) {
      drawBaked(ctx, tiles, 0, 0, 80, 64, Math.floor(tx), cliffY, 80, 64);
    }
    ctx.restore();
  }
  // Dark bottom vignette so the golden SAVAŞ CTA pops effortlessly!
  const botScrim = ctx.createLinearGradient(0, cliffY + 12, 0, h);
  botScrim.addColorStop(0, 'rgba(10, 14, 22, 0)');
  botScrim.addColorStop(0.55, 'rgba(10, 14, 22, 0.62)');
  botScrim.addColorStop(1, 'rgba(8, 12, 20, 0.88)');
  ctx.fillStyle = botScrim;
  ctx.fillRect(0, cliffY + 12, w, h - cliffY);

  // Subtle top sky vignette so chapter title & top bar always pop!
  const topScrim = ctx.createLinearGradient(0, 0, 0, 170);
  topScrim.addColorStop(0, 'rgba(12, 20, 38, 0.44)');
  topScrim.addColorStop(1, 'rgba(12, 20, 38, 0)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, w, 170);

  // 7. Ambient Flying Forest Bee hovering gently in the sunlit clearing!
  drawLegacyEnemy(ctx, 'imp', w * 0.78 + Math.sin(phase * 0.9) * 14, groundY - 26, {
    walkPhase: phase * 1.4,
    isWalking: true,
    attackAnim: 0,
    hitFlash: 0,
    scale: 0.78,
  });

  // 8. HERO FRONT & CENTER ON THE FOREST TRAIL — Running briskly to the right!
  const walkY = drawLobbyGround(ctx, season, w, h, groundY, scrollX);
  drawRunningDust(w * 0.5, walkY, '#E7D4B5');
  const heroOpts = {
    walkPhase: phase * 1.55,
    isWalking: true,
    attackAnim: 0,
    hitFlash: 0,
    scale: 1.25 * heroSizeFix(heroId),
  };
  if (
    !skipLobbyHero &&
    !drawExtraHero(ctx, heroId, w * 0.5, walkY, heroOpts) &&
    !drawGothicHero(ctx, heroId, w * 0.5, walkY, heroOpts) &&
    !drawShadowHero(ctx, heroId, w * 0.5, walkY, heroOpts) &&
    !drawDistinctHero(ctx, heroId, w * 0.5, walkY, heroOpts)
  ) {
    drawLegacyHero(ctx, heroId, w * 0.5, walkY, heroOpts);
  }

  // 9. Drifting Magical Fireflies / Falling Snowflakes / Rising Hell Embers matching chapter biome!
  const moteCount = biomeIdx === 1 ? 26 : biomeIdx === 2 ? 22 : 16;
  for (let i = 0; i < moteCount; i++) {
    const mx = ((i * 67 + phase * (biomeIdx === 1 ? -12 : 10 + (i % 4) * 4)) % (w + 20) + w + 20) % (w + 20) - 10;
    const baseY = ((i * 49) % (groundY + 10));
    const my = biomeIdx === 1
      ? ((baseY + phase * 28) % (groundY + 30))
      : biomeIdx === 2 || biomeIdx === 4
        ? (groundY - ((baseY + phase * 26) % groundY))
        : baseY + Math.sin(phase * 1.1 + i) * 10;
    const a = 0.3 + 0.6 * (0.5 + 0.5 * Math.sin(phase * 1.8 + i * 1.9));
    ctx.fillStyle = th.mote;
    ctx.globalAlpha = a;
    ctx.beginPath();
    ctx.arc(mx, my, 1.8 + (i % 3) * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.restore();
  return true;
}
