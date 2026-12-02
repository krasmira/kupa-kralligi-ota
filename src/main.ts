import { BALL_SKINS } from './game/renderer';
import { ARENA_LEAGUES, ARENA_DAILY_TICKETS, ENDLESS_LEAGUES, MODE_LIST, TOWER_MAX_FLOOR, WB_DAILY_TRIES, WB_GLOBAL_LAYERS, WB_TIERS, leagueFor, msToWeekEnd, weekKey } from './game/modes';
import { fetchWorldBossBoard, submitWorldBossHit } from './game/worldBossCloud';
import { MASTERY_PERKS, S_STONE_COST, canSImbue, cardStars, getAscensionTiers, getSPerk } from './game/progression';
import { getChapterModifiers } from './game/modifiers';
import { HERO_STATUS } from './game/status';
import { getCloudUser, isCloudConfigured, isFreshSave, pullCloudSave, pushCloudSave, restoreSession, signIn, signOutCloud } from './game/cloud';
import { initGuildUi, refreshClanBar } from './ui/guildUi';
import { audio as sfxAudio } from './game/audio';
import { haptics as evHaptics } from './game/haptics';
import { playChestOpening } from './ui/chestOpen';
import { music } from './game/music';
import { getSeasonBiome as musicSeasonOf } from './game/data';
import { CHEST_ART, MERCHANT_PX } from './ui/eventArt';
import { idlePixelChest, openPixelChest } from './ui/pixelChest';
import { getRelic } from './game/relics';
import { HERO_LORE } from './game/heroLore';
import { BEHAVIOUR_INFO } from './game/modifiers';
import { animateEventScene, idleEventScene, setSceneChapter, type SceneKind, type SceneState } from './ui/eventScenes';
import { playEggFind, playHatch } from './ui/eggScene';

/** Hero story sheet (Heroes tab → 📜 Hikâye). */
function openHeroLore(heroId: string): void {
  document.getElementById('loreLayer')?.remove();
  const lore = HERO_LORE[heroId as keyof typeof HERO_LORE];
  if (!lore) return;
  const tr = engine.getSave().lang !== 'en';
  const def = HERO_LIST.find((h) => h.id === heroId);
  const layer = document.createElement('div');
  layer.id = 'loreLayer';
  layer.className = 'mode-layer';
  layer.innerHTML = `<div class="mode-sheet lore-sheet">
    <div class="lore-kicker">${def ? (tr ? def.nameTr : def.nameEn) : ''}</div>
    <div class="mode-title">${tr ? lore.titleTr : lore.titleEn}</div>
    ${(tr ? lore.storyTr : lore.storyEn).map((p) => `<p class="lore-p">${p}</p>`).join('')}
    <button type="button" class="mode-close">${tr ? 'Kapat' : 'Close'}</button>
  </div>`;
  document.body.appendChild(layer);
  const close = (): void => layer.remove();
  layer.querySelector('.mode-close')?.addEventListener('click', close);
  layer.addEventListener('click', (e) => {
    if (e.target === layer) close();
  });
}

/** In-run memory card (wave 3 / wave 7) and the Zefir confrontation line. */
let loreShownKey = '';
function maybeShowLoreMemory(hud: HudSnapshot): void {
  if (hud.gameMode && hud.gameMode !== 'chapters') return;
  if (hud.phase !== 'walk') return;
  const save = engine.getSave();
  const lore = HERO_LORE[save.selectedHero as keyof typeof HERO_LORE];
  if (!lore) return;
  const tr = save.lang !== 'en';
  let text = '';
  if (hud.stage === 3) text = tr ? lore.memTr[0] : lore.memEn[0];
  else if (hud.stage === 7) text = tr ? lore.memTr[1] : lore.memEn[1];
  else if (hud.stage === 10 && hud.chapter === 27 && lore.vsZefirTr) text = tr ? lore.vsZefirTr : lore.vsZefirEn ?? '';
  if (!text) return;
  const key = `${hud.chapter}-${hud.stage}-${save.selectedHero}`;
  if (key === loreShownKey) return;
  loreShownKey = key;
  document.querySelector('.lore-card')?.remove();
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'lore-card';
  card.innerHTML = `<span class="lore-card-tag">${tr ? '✦ ANI' : '✦ MEMORY'}</span><span>${text}</span>`;
  card.addEventListener('click', () => card.remove());
  document.getElementById('battleScreen')?.appendChild(card);
  window.setTimeout(() => card.classList.add('is-out'), 5200);
  window.setTimeout(() => card.remove(), 5800);
}
import { UNIQUES, WEAPON_SLOT_NAMES, uniqueName, weaponArtPrefix, weaponClassOf, type UniqueId } from './game/uniques';

function uniqueBoxHtml(id: string | undefined, tr: boolean): string {
  const u = id ? UNIQUES[id as UniqueId] : undefined;
  if (!u) return '';
  return `<div class="eq-unique-box" style="--uq:${u.color}"><span class="eq-unique-tag">${tr ? '★ EŞSİZ SİLAH' : '★ UNIQUE WEAPON'}</span>
    <span>${tr ? u.passiveTr : u.passiveEn}</span>
    <strong>${tr ? 'ULTİ' : 'ULT'}: ${tr ? u.ultTr : u.ultEn}</strong><em>${tr ? u.ultDescTr : u.ultDescEn}</em></div>`;
}
import { onSaveWritten, overwriteLocalSave } from './game/storage';
import { PETS, PET_COMBAT, drawPet } from './game/pets';
import { getLobbyWalkY } from './game/ground';
import type { WaveEvent } from './game/engine';
import { BOSSES, SPECIES, TRAIT_TEXT, pickBoss } from './game/species';
import { bossBanter, chapterOpening } from './game/chapterTales';
import { isMonsterArt, monsterArtHeight } from './game/monsters';
import './styles/main.css';
import { checkForOtaUpdate, getActiveAppVersion, initOtaUpdater } from './game/ota';
import { rewardedAds } from './game/ads';
import { drawFullBodyEnemy, drawFullBodyHero } from './game/characters';
import { extraHeroAssets } from './game/extraHeroes';
import { gothicAssets } from './game/gothicAssets';
import { drawLegacyLobbyWorld, drawLobbyBackdrop, legacyAssets } from './game/legacyAssets';
import { drawShadowPrincess, drawPrincessPortrait, shadowAssets } from './game/shadowAssets';
import {
  CHAPTERS,
  CHEST_COST_GEMS,
  formatGearRune,
  GEAR_SLOTS,
  GEAR_TIER_TITLES,
  getGearMergeRequiredCount,
  getGearRarityPerk,
  getGearSecondaryStatBonus,
  getGearStatBonus,
  getGearUpgradeCost,
  getHeroCardsForHero,
  getHeroUpgradeCost,
  getRuneRerollCost,
  getText,
  HERO_CARD_MAP,
  HEROES,
  HERO_LIST,
  LOGIN_CALENDAR,
  ACHIEVEMENTS,
  QUEST_DEFS,
  RARITY_META,
  RARITY_ORDER,
  SILVER_CHEST_COST_GOLD,
  SKILL_CARDS,
  TALENT_DEFS,
} from './game/data';
import { EGG_HATCH_MS, EGG_RUSH_GEMS, OriginalCupEngine, PET_MAX_LEVEL, petFoodCost, petGoldCost } from './game/engine';
import { resetSave } from './game/storage';
import { formatStorySpeaker, getChapterStory, type StoryBeat } from './game/story';
import type { EnemyKind, GearSlot, HeroId, HudSnapshot, Lang, Rarity } from './game/types';
import { closeTopLayer, openTopLayer, wireLightDismissDialog } from './ui/dialogs';
import { getSkillCardArtSvg } from './ui/cardArt';
import { gearIconSvg, iconSvg, setWeaponArt, type IconName } from './ui/icons';
import { draw3DVaultChest, drawPixelStonePedestal } from './ui/vaultChest';

initOtaUpdater();

type AppMode = 'lobby' | 'battle';
type LobbyTab = 'chest' | 'gear' | 'play' | 'heroes' | 'talents';

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el as T;
};

/** Compact K / M / B currency formatter (e.g. 3200 -> 3.2K, 3400000 -> 3.4M) */
function formatCompactNum(value: number): string {
  const n = Math.floor(Math.max(0, value));
  if (n < 1000) return String(n);
  const trim = (num: number, suffix: string): string => {
    const fixed = num >= 100 ? Math.round(num).toString() : num.toFixed(1).replace(/\.0$/, '');
    return `${fixed}${suffix}`;
  };
  if (n < 1_000_000) return trim(n / 1_000, 'K');
  if (n < 1_000_000_000) return trim(n / 1_000_000, 'M');
  return trim(n / 1_000_000_000, 'B');
}

// Hydrate all static SVG icon slots (zero OS emojis!)
document.querySelectorAll<HTMLElement>('.ico-slot[data-icon]').forEach((slot) => {
  const name = slot.dataset.icon as IconName | undefined;
  const extraCls = slot.classList.contains('g-ico--xs')
    ? 'g-ico g-ico--xs'
    : slot.classList.contains('g-ico--sm')
      ? 'g-ico g-ico--sm'
      : 'g-ico';
  if (name) slot.innerHTML = iconSvg(name, extraCls);
});

const lobbyScreen = $('lobbyScreen');
const battleScreen = $('battleScreen');

// Lobby elements
const playerLevelBadge = $('playerLevelBadge');
const playerXpFill = $('playerXpFill');
const playerXpText = $('playerXpText');
const lobbyGoldValue = $('lobbyGoldValue');
const lobbyGemsValue = $('lobbyGemsValue');
const leaderboardBtn = $<HTMLButtonElement>('leaderboardBtn');
const leaderboardDialog = $<HTMLDialogElement>('leaderboardDialog');
const battlePassBtn = $<HTMLButtonElement>('battlePassBtn');
const battlePassDialog = $<HTMLDialogElement>('battlePassDialog');
const bpBarFill = $('bpBarFill');
const bpBarText = $('bpBarText');
const bpBarTier = $('bpBarTier');
const bpModalStatus = $('bpModalStatus');
const bpBuyPremiumBtn = $<HTMLButtonElement>('bpBuyPremiumBtn');
const bpTiersList = $('bpTiersList');
const starterPackBtn = $<HTMLButtonElement>('starterPackBtn');
const noAdsPackBtn = $<HTMLButtonElement>('noAdsPackBtn');
const playerNameInput = $<HTMLInputElement>('playerNameInput');
const savePlayerNameBtn = $<HTMLButtonElement>('savePlayerNameBtn');
const lbMySummary = $('lbMySummary');
const leaderboardList = $('leaderboardList');
const lbTabButtons = document.querySelectorAll<HTMLButtonElement>('[data-lb-tab]');
const dailyFreeGiftBtn = $<HTMLButtonElement>('dailyFreeGiftBtn');
const dailyAdGemsBtn = $<HTMLButtonElement>('dailyAdGemsBtn');
const bestiaryBtn = $<HTMLButtonElement>('bestiaryBtn');
const bestiaryDialog = $<HTMLDialogElement>('bestiaryDialog');
const bestiaryGrid = $('bestiaryGrid');
const bestiaryTabButtons = document.querySelectorAll<HTMLButtonElement>('.bestiary-tab[data-bestiary-tab]');
const questsBtn = $<HTMLButtonElement>('questsBtn');
const questsDot = $('questsDot');
const lobbySettingsBtn = $<HTMLButtonElement>('lobbySettingsBtn');

const tabViews: Record<LobbyTab, HTMLElement> = {
  chest: $('tabChest'),
  gear: $('tabGear'),
  play: $('tabPlay'),
  heroes: $('tabHeroes'),
  talents: $('tabTalents'),
};
const tabButtons = document.querySelectorAll<HTMLButtonElement>('.ltab[data-tab]');
const chestDot = $('chestDot');
const gearDot = $('gearDot');

const prevChapterBtn = $<HTMLButtonElement>('prevChapterBtn');
const nextChapterBtn = $<HTMLButtonElement>('nextChapterBtn');
const lobbyChapNum = $('lobbyChapNum');
const lobbyChapName = $('lobbyChapName');
const lobbyDiffLabel = $('lobbyDiffLabel');
const lobbyArenaTint = $('lobbyArenaTint');
const openChapterSelectBtn = $<HTMLButtonElement>('openChapterSelectBtn');
const chapterSelectDialog = $<HTMLDialogElement>('chapterSelectDialog');
const mapSeasonsList = $('mapSeasonsList');
const lobbyHeroCanvas = $<HTMLCanvasElement>('lobbyHeroCanvas');
const lobbyLockOverlay = $('lobbyLockOverlay');
const lobbyHeroSummary = $('lobbyHeroSummary');
const playRunBtn = $<HTMLButtonElement>('playRunBtn');

const vaultChestCanvas = $<HTMLCanvasElement>('vaultChestCanvas');
const chestPityPill = $('chestPityPill');
const heroPedestalCanvas = $<HTMLCanvasElement>('heroPedestalCanvas');
const heroStageBg = document.getElementById('heroStageBg') as HTMLCanvasElement | null;
function drawHeroStageBackdrop(): void {
  if (!heroStageBg) return;
  const r = heroStageBg.getBoundingClientRect();
  const w = Math.max(200, Math.round(r.width || 390));
  const h = Math.max(200, Math.round(r.height || 420));
  if (heroStageBg.width !== w || heroStageBg.height !== h) { heroStageBg.width = w; heroStageBg.height = h; }
  const ctx = heroStageBg.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const save = engine.getSave();
  try { drawLobbyBackdrop(ctx, w, h, save.selectedHero, save.chapter ?? 1); } catch { /* assets loading */ }
}
const loadoutHeroCanvas = $<HTMLCanvasElement>('loadoutHeroCanvas');
const openSilverChestBtn = $<HTMLButtonElement>('openSilverChestBtn');
const openChestBtn = $<HTMLButtonElement>('openChestBtn');
const chestResult = $('chestResult');

// Battle elements
const canvas = $<HTMLCanvasElement>('cupCanvas');
const toastBanner = $('toastBanner');
const pauseBtn = $<HTMLButtonElement>('pauseBtn');
const battleBallValue = $('battleBallValue');
const battleStarValue = $('battleStarValue');
const battleStarPill = $('battleStarPill');
const waveHeaderBox = $('waveHeaderBox');
const stagePill = $('stagePill');
const waveProgressFill = $('waveProgressFill');
const wavePointer = $('wavePointer');
const chapterPill = $('chapterPill');
const battleGoldValue = $('battleGoldValue');
const speedBtn = $<HTMLButtonElement>('speedBtn');

const bossBanner = $('bossBanner');
const bossNameText = $('bossNameText');
const bossHpText = $('bossHpText');
const bossFill = $('bossFill');

const storyDialogue = $('storyDialogue');
const storyPortraitCanvas = $<HTMLCanvasElement>('storyPortraitCanvas');
const ccPortraitCanvas = $<HTMLCanvasElement>('ccPortraitCanvas');
const storySpeaker = $('storySpeaker');
const storySkipHint = $('storySkipHint');
const storyBoxText = $('storyBoxText');
const storySkipBtn = $<HTMLButtonElement>('storySkipBtn');
const ccVictoryQuote = $('ccVictoryQuote');

const battleStatStrip = $('battleStatStrip');
const combatStrikeBar = $('combatStrikeBar');
const strikeTimingWrap = $('strikeTimingWrap');
const strikeCursor = $('strikeCursor');
const strikeBtn = $<HTMLButtonElement>('strikeBtn');
const strikeBtnLabel = $('strikeBtnLabel');
const autoBattleBtn = $<HTMLButtonElement>('autoBattleBtn');
const superBtn = $('superBtn') as HTMLButtonElement;
const combatPad = $('combatPad');
const padAtk = $<HTMLButtonElement>('padAtk');
const padDef = $<HTMLButtonElement>('padDef');
const padAtkLbl = $('padAtkLbl');
const padDefLbl = $('padDefLbl');
const padAtkRing = document.getElementById('padAtkRing') as unknown as SVGCircleElement;
const padDefRing = document.getElementById('padDefRing') as unknown as SVGCircleElement;
// SÜPER + OTO live in the middle of the combat pad now
$('padMid').append(superBtn, autoBattleBtn);
// pointerdown (not click) so the timing feels instant
padAtk.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  engine.triggerPlayerStrike();
});
padDef.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (engine.isParryWindow()) engine.tryParry();
});
const superFill = $('superFill');
const superLbl = $('superLbl');
superBtn.addEventListener('click', () => {
  if (engine.useSuper()) {
    superBtn.classList.remove('is-ready');
  }
});
const bsHpChip = $('bsHpChip');
const bsAtkChip = $('bsAtkChip');
const bsArmChip = $('bsArmChip');
const bsCritChip = $('bsCritChip');
const bsHpFill = $('bsHpFill');
const bsSkillRow = $('bsSkillRow');
const battleGoldHud = $('battleGoldHud');
const battleChapterLabel = $('battleChapterLabel');
$('bsHpIco').innerHTML = iconSvg('heart', 'bs-svg');
$('bsAtkIco').innerHTML = iconSvg('sword', 'bs-svg');
$('bsArmIco').innerHTML = iconSvg('shield', 'bs-svg');
$('bsCritIco').innerHTML = iconSvg('crit', 'bs-svg');
let lastBsSkillKey = '';
const liveSkillsBtn = $<HTMLButtonElement>('liveSkillsBtn');
const liveSkillsCount = $('liveSkillsCount');
const deckDrawerPanel = $('deckDrawerPanel');
const deckDrawerCloseBtn = $<HTMLButtonElement>('deckDrawerCloseBtn');
const deckGrid4x4 = $('deckGrid4x4');
const deckStatSummary = $('deckStatSummary');
const deckDetailsBtn = $<HTMLButtonElement>('deckDetailsBtn');

const shopOverlay = $('shopOverlay');
const shopCardsList = $('shopCardsList');
const getAllBtn = $<HTMLButtonElement>('getAllBtn');
const rerollBtn = $<HTMLButtonElement>('rerollBtn');
const rerollCostText = $('rerollCostText');
const nextWaveBtn = $<HTMLButtonElement>('nextWaveBtn');

const chapterCompleteOverlay = $('chapterCompleteOverlay');
const ccGemsReward = $('ccGemsReward');
const ccGoldReward = $('ccGoldReward');

const pourBtn = $<HTMLButtonElement>('pourBtn');

// Dialogs
const questsDialog = $<HTMLDialogElement>('questsDialog');
const skillsDialog = $<HTMLDialogElement>('skillsDialog');
const settingsDialog = $<HTMLDialogElement>('settingsDialog');
const resultDialog = $<HTMLDialogElement>('resultDialog');

const soundToggleBtn = $<HTMLButtonElement>('soundToggleBtn');
const hapticsToggleBtn = $<HTMLButtonElement>('hapticsToggleBtn');
const battlePauseActions = $('battlePauseActions');
const restartChapterBtn = $<HTMLButtonElement>('restartChapterBtn');
const backToLobbyBtn = $<HTMLButtonElement>('backToLobbyBtn');
const resultLobbyBtn = $<HTMLButtonElement>('resultLobbyBtn');
const resultPrimaryBtn = $<HTMLButtonElement>('resultPrimaryBtn');
const resultReviveBtn = $<HTMLButtonElement>('resultReviveBtn');

let appMode: AppMode = 'lobby';
let activeTab: LobbyTab = 'play';
let lobbyChapter = 1;
let toastTimer: number | null = null;
let storyTimer: number | null = null;
let storyQueue: StoryBeat[] = [];
let lastOpeningKey = '';
/** Story beats only play in the main chapter mode (not endless / rush / arena). */
function isStoryChapterRun(): boolean {
  return engine.getGameMode() === 'chapters';
}
let lastBossWarnKey = '';
let lastIntroRenderKey = '';
let deckDrawerOpen = false;
let lastLang: Lang | null = null;
let lastResultPhase: string | null = null;
let lastShopKey = '';
let lastLiveSkillsKey = '';
let previewHeroId: HeroId = 'woodie';
let heroSubtab: 'roster' | 'cards' = 'roster';
let selectedGearSlot: GearSlot = 'weapon';
let lastHud: HudSnapshot | null = null;
let lobbyRafId: number | null = null;
let chestBurst = 0;
let lastLobbyFrameTs = 0;

function showToast(msg: string): void {
  toastBanner.textContent = msg;
  toastBanner.hidden = false;
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastBanner.hidden = true;
  }, 2100);
}

function drawHeroOnCanvas(targetCanvas: HTMLCanvasElement, heroId: HeroId, scaleRatio: number, phase = 0): void {
  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = targetCanvas.clientWidth || targetCanvas.width;
  const h = targetCanvas.clientHeight || targetCanvas.height;
  if (w === 0 || h === 0) return;
  if (targetCanvas.width !== Math.round(w * dpr) || targetCanvas.height !== Math.round(h * dpr)) {
    targetCanvas.width = Math.round(w * dpr);
    targetCanvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const footY = scaleRatio > 1 ? h * 0.86 : h * 0.89;
  const fitScale = scaleRatio > 1 ? Math.min(scaleRatio, (h * 0.72) / 68) : scaleRatio;
  if (scaleRatio > 1) {
    const def = HEROES[heroId];
    drawPixelStonePedestal(ctx, w * 0.5, footY + 4, Math.round(48 * (fitScale / 1.2)), def?.accentColor ?? '#FACC15');
  }

  drawFullBodyHero(ctx, heroId, w * 0.5, footY, {
    walkPhase: phase,
    isWalking: false,
    attackAnim: 0,
    hitFlash: 0,
    scale: fitScale,
  });
}

/**
 * Zoomed-in Face / Bust Portrait for Hero Roster Tiles!
 * Frames each hero's head & upper shoulders cleanly inside a crisp portrait card.
 */
function drawHeroFacePortrait(targetCanvas: HTMLCanvasElement, heroId: HeroId): void {
  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = targetCanvas.clientWidth || targetCanvas.width || 64;
  const h = targetCanvas.clientHeight || targetCanvas.height || 64;
  if (w === 0 || h === 0) return;
  if (targetCanvas.width !== Math.round(w * dpr) || targetCanvas.height !== Math.round(h * dpr)) {
    targetCanvas.width = Math.round(w * dpr);
    targetCanvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const def = HEROES[heroId];
  const accent = def?.accentColor ?? '#38bdf8';

  // Rich radial portrait backdrop tinted softly with the hero's accent color
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.34, 4, w * 0.5, h * 0.55, w * 0.72);
  bg.addColorStop(0, `${accent}42`);
  bg.addColorStop(0.58, '#132234');
  bg.addColorStop(1, '#08101a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Per-hero face/bust framing tuned to each sprite sheet's proportions
  const framing: Record<HeroId, { xMul: number; yMul: number; sc: number }> = {
    woodie: { xMul: 0.5, yMul: 2.15, sc: 1.98 },
    barbarian: { xMul: 0.52, yMul: 2.02, sc: 1.95 },
    knight: { xMul: 0.54, yMul: 2.12, sc: 2.05 },
    rogue: { xMul: 0.36, yMul: 1.92, sc: 1.82 },
    mage: { xMul: 0.5, yMul: 1.44, sc: 1.56 },
    heroine: { xMul: 0.5, yMul: 2.16, sc: 2.04 },
    dark_knight: { xMul: 0.36, yMul: 1.88, sc: 1.88 },
    werewolf: { xMul: 0.2, yMul: 1.72, sc: 1.58 },
    reaper: { xMul: 0.42, yMul: 1.7, sc: 1.95 },
    toad: { xMul: 0.35, yMul: 1.25, sc: 1.4 },
    nightmare: { xMul: -0.18, yMul: 1.3, sc: 1.3 },
    dancer: { xMul: 0.5, yMul: 2.3, sc: 1.85 },
    sorcerer: { xMul: 0.5, yMul: 2.2, sc: 1.6 },
    witch: { xMul: 0.5, yMul: 2.2, sc: 1.6 },
  };
  const f = framing[heroId];
  const ratio = w / 68;

  if (AUTO_BUST.has(heroId) && drawHeroBust(ctx, heroId, 0, 0, w, h)) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  drawFullBodyHero(ctx, heroId, w * f.xMul, h * f.yMul, {
    walkPhase: 0,
    isWalking: false,
    attackAnim: 0,
    hitFlash: 0,
    scale: f.sc * ratio,
  });
  ctx.restore();
}

/** Heroes whose sprites don't fit the fixed bust framing: crop their head automatically. */
const AUTO_BUST = new Set<HeroId>(['werewolf', 'nightmare', 'sorcerer', 'witch']);
let bustCanvas: HTMLCanvasElement | null = null;

/**
 * Draw a hero's head & shoulders: render the full sprite off-screen, find where the
 * pixels are, locate the head (the highest part of the silhouette) and zoom on it.
 */
function drawHeroBust(ctx: CanvasRenderingContext2D, heroId: HeroId, dx: number, dy: number, dw: number, dh: number): boolean {
  const S = 320;
  if (!bustCanvas) {
    bustCanvas = document.createElement('canvas');
    bustCanvas.width = S;
    bustCanvas.height = S;
  }
  const oc = bustCanvas.getContext('2d', { willReadFrequently: true });
  if (!oc) return false;
  oc.setTransform(1, 0, 0, 1, 0, 0);
  oc.clearRect(0, 0, S, S);
  oc.imageSmoothingEnabled = false;
  drawFullBodyHero(oc, heroId, S / 2, S - 24, { walkPhase: 0, isWalking: false, attackAnim: 0, hitFlash: 0, scale: 2.4 });
  const data = oc.getImageData(0, 0, S, S).data;
  let x0 = S, y0 = S, x1 = -1, y1 = -1;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      if (data[(y * S + x) * 4 + 3] > 40) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return false; // sprite not loaded yet
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  // Head = where the top 30% of the silhouette sits
  const headRows = Math.max(4, Math.round(bh * 0.3));
  let sx = 0, n = 0;
  for (let y = y0; y < y0 + headRows; y++) {
    for (let x = x0; x <= x1; x++) {
      if (data[(y * S + x) * 4 + 3] > 40) {
        sx += x;
        n++;
      }
    }
  }
  const headX = n ? sx / n : (x0 + x1) / 2;
  const tall = bh >= bw * 0.9;
  const side = tall ? Math.max(bh * 0.5, bw * 0.55) : bh * 0.92;
  let cx = headX;
  cx = Math.max(x0 + side / 2 - side * 0.15, Math.min(x1 - side / 2 + side * 0.15, cx));
  const top = y0 - side * 0.08;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(bustCanvas, cx - side / 2, top, side, side, dx, dy, dw, dh);
  ctx.restore();
  return true;
}

const engine = new OriginalCupEngine(canvas, {
  onHud: (hud) => syncHud(hud),
  onToast: (msg) => showToast(msg),
  onWaveEvent: (ev) => showWaveEvent(ev),
  onEgg: (pet) => {
    if (!pet) return;
    const tr = engine.getSave().lang !== 'en';
    window.setTimeout(() => {
      playEggFind(engine.getSave().selectedHero, tr, (a) => {
        if (a === 'rush') {
          if (engine.hatchEgg(pet, true)) {
            const def = PETS.find((p) => p.id === pet);
            playHatch(pet, tr, def ? (tr ? def.nameTr : def.nameEn) : pet, () => refreshLobbyHeaderBadges());
          } else showToast(tr ? 'Yeterli elmasın yok — yumurta kuluçkada.' : 'Not enough gems — the egg is incubating.');
        }
      }, EGG_RUSH_GEMS, Math.round(EGG_HATCH_MS / 60000));
    }, 600);
  },
});
// Open the lobby on the furthest chapter reached (the one after the last cleared).
lobbyChapter = Math.max(1, Math.min(CHAPTERS.length, engine.getSave().bestChapter ?? 1));

/**
 * Full-Bleed Animated Legacy-Fantasy Biome World behind the Home Lobby!
 */
function drawLobbyPlayScene(heroId: HeroId, phase: number): void {
  const ctx = lobbyHeroCanvas.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = lobbyHeroCanvas.clientWidth || lobbyHeroCanvas.width;
  const h = lobbyHeroCanvas.clientHeight || lobbyHeroCanvas.height;
  if (w === 0 || h === 0) return;
  if (lobbyHeroCanvas.width !== Math.round(w * dpr) || lobbyHeroCanvas.height !== Math.round(h * dpr)) {
    lobbyHeroCanvas.width = Math.round(w * dpr);
    lobbyHeroCanvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  if (drawLegacyLobbyWorld(ctx, w, h, heroId, lobbyChapter, phase)) {
    const pet = engine.getSave().activePet;
    if (pet) drawPet(ctx, pet, w * 0.5 - 70, (getLobbyWalkY() ?? Math.round(h * 0.69) + 28) + 2, performance.now() / 1000, 2.4);
    return;
  }

  // Fallback gradient while PNGs decode on first frame
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#38A8F5');
  g.addColorStop(1, '#1A110C');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  drawFullBodyHero(ctx, heroId, w * 0.5, h * 0.72, {
    walkPhase: phase,
    isWalking: false,
    attackAnim: 0,
    hitFlash: 0,
    scale: 1.5,
  });
}

function drawVaultChestCanvas(timeSec: number): void {
  const ctx = vaultChestCanvas.getContext('2d');
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const w = vaultChestCanvas.clientWidth || vaultChestCanvas.width;
  const h = vaultChestCanvas.clientHeight || vaultChestCanvas.height;
  if (w === 0 || h === 0) return;
  if (vaultChestCanvas.width !== Math.round(w * dpr) || vaultChestCanvas.height !== Math.round(h * dpr)) {
    vaultChestCanvas.width = Math.round(w * dpr);
    vaultChestCanvas.height = Math.round(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw3DVaultChest(ctx, w, h, timeSec, chestBurst);
}

const isCoarseMobile = window.matchMedia?.('(pointer: coarse)').matches ?? false;
const LOBBY_FRAME_MIN_MS = isCoarseMobile ? 33 : 16;

function startLobbyAnimLoop(): void {
  if (lobbyRafId !== null) return;
  lastLobbyFrameTs = performance.now();
  const tick = (ts: number) => {
    if (appMode !== 'lobby') {
      lobbyRafId = null;
      return;
    }
    if (document.hidden) {
      lobbyRafId = null;
      return;
    }
    const elapsedMs = ts - lastLobbyFrameTs;
    if (elapsedMs < LOBBY_FRAME_MIN_MS) {
      lobbyRafId = requestAnimationFrame(tick);
      return;
    }
    const dt = Math.min(0.05, Math.max(0, elapsedMs / 1000));
    lastLobbyFrameTs = ts;
    if (chestBurst > 0) chestBurst = Math.max(0, chestBurst - dt * 2.4);

    // Perf: a full-screen menu covers the lobby scene — skip redrawing it underneath
    if (document.querySelector('dialog[open]')) {
      lobbyRafId = requestAnimationFrame(tick);
      return;
    }
    const phase = ts * 0.005;
    const save = engine.getSave();
    if (activeTab === 'play') {
      drawLobbyPlayScene(save.selectedHero, phase);
    } else if (activeTab === 'heroes') {
      drawHeroStageBackdrop();
      drawHeroOnCanvas(heroPedestalCanvas, previewHeroId, 1.48, phase);
    } else if (activeTab === 'gear') {
      drawHeroOnCanvas(loadoutHeroCanvas, save.selectedHero, 1.46, phase);
    } else if (activeTab === 'chest') {
      drawVaultChestCanvas(ts * 0.001);
    }
    lobbyRafId = requestAnimationFrame(tick);
  };
  lobbyRafId = requestAnimationFrame(tick);
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && appMode === 'lobby') {
    startLobbyAnimLoop();
  }
});

function syncStaticText(lang: Lang): void {
  if (lastLang === lang) return;
  lastLang = lang;
  const t = getText(lang);
  document.documentElement.lang = lang;

  $('chestNavLabel').textContent = t.chestNav;
  $('gearNavLabel').textContent = t.gearNav;
  $('playNavLabel').textContent = lang === 'tr' ? 'SAVAŞ' : 'FIGHT';
  $('heroesNavLabel').textContent = t.heroesNav;
  $('talentsNavLabel').textContent = t.talentsNav;
  $('playBtnLabel').textContent = lang === 'tr' ? 'SAVAŞ' : 'FIGHT';

  $('getAllLabel').textContent = lang === 'tr' ? 'HEPSİNİ AL' : 'GET ALL';
  $('getAllAdTag').textContent = lang === 'tr' ? 'REKLAM' : 'AD';
  $('rerollLabel').textContent = lang === 'tr' ? 'YENİLE' : 'REFRESH';
  $('deckDetailsBtn').textContent = lang === 'tr' ? 'Detaylar' : 'Details';
  $('ccTitle').textContent = lang === 'tr' ? 'BÖLÜM TAMAMLANDI' : 'CHAPTER COMPLETE';
  $('ccRewardsLabel').textContent = lang === 'tr' ? 'ÖDÜLLER' : 'REWARDS';
  $('ccTapHint').textContent = lang === 'tr' ? 'Devam etmek için dokun' : 'Tap anywhere to continue';

  $('chestTabTitle').textContent = lang === 'tr' ? 'HAZİNE SANDIĞI' : 'TREASURE CHEST';
  $('gearTabTitle').textContent = lang === 'tr' ? 'EKİPMAN' : 'EQUIPMENT';
  $('heroesTabTitle').textContent = lang === 'tr' ? 'KAHRAMANLAR' : 'HEROES';
  $('talentsTabTitle').textContent = lang === 'tr' ? 'YETENEK AĞACI' : 'TALENT TREE';

  $('questsTitle').textContent = lang === 'tr' ? 'GÖREVLER' : 'QUESTS';
  $('skillsTitle').textContent = lang === 'tr' ? 'AKTİF BECERİLER' : 'ACTIVE SKILLS';
  $('pickedSkillsTitle').textContent = lang === 'tr' ? 'Bu Turda Aldığın Kartlar' : 'Picked Cards This Run';
  $('chestSub').textContent = t.chestSub;
  $('silverChestTag').textContent = lang === 'tr' ? 'ALTIN İLE' : 'FOR GOLD';
  $('goldChestTag').textContent = lang === 'tr' ? 'ELMAS İLE' : 'FOR GEMS';
  $('silverChestTitle').textContent = lang === 'tr' ? 'Gümüş Sandık' : 'Silver Chest';
  $('silverChestDesc').textContent = lang === 'tr' ? '+1 Ekipman Seviye • +1 Kart' : '+1 Gear Level • +1 Card';
  $('goldChestTitle').textContent = lang === 'tr' ? 'Altın Sandık' : 'Golden Chest';
  $('goldChestDesc').textContent = lang === 'tr' ? 'Garanti Nadir+ • +2 Kart • Altın' : 'Rare+ Guaranteed • +2 Cards';
  openSilverChestBtn.innerHTML = `${iconSvg('coin', 'g-ico g-ico--sm')} <span>${SILVER_CHEST_COST_GOLD}</span>`;
  openChestBtn.innerHTML = `${iconSvg('gem', 'g-ico g-ico--sm')} <span>${CHEST_COST_GEMS}</span>`;

  $('settingsTitle').textContent = lang === 'tr' ? 'AYARLAR' : 'SETTINGS';
  $('langLabel').textContent = t.language;
  $('soundLabel').textContent = t.sound;
  $('hapticsLabel').textContent = t.haptics;
  restartChapterBtn.textContent = lang === 'tr' ? 'Bölümü Yenile' : 'Restart';
  backToLobbyBtn.textContent = lang === 'tr' ? 'Ana Menü' : 'Main Menu';
  $('settingsCloseBtn').textContent = lang === 'tr' ? 'Devam Et' : 'Resume';
  resultLobbyBtn.textContent = lang === 'tr' ? 'Ana Menü' : 'Main Menu';
  $('resetSaveLabel').textContent = lang === 'tr' ? 'Oyunu Sıfırla' : 'Reset Progress';
  const resetBtnEl = document.getElementById('resetSaveBtn');
  if (resetBtnEl && resetBtnEl.dataset.armed !== '1') resetBtnEl.textContent = lang === 'tr' ? 'Sıfırla' : 'Reset';
  const versionEl = document.getElementById('appVersionLabel');
  if (versionEl) versionEl.textContent = versionEl.textContent!.replace(/^(Sürüm|Version):/, lang === 'tr' ? 'Sürüm:' : 'Version:');
  const updateBtnEl = document.getElementById('checkUpdateBtn') as HTMLButtonElement | null;
  if (updateBtnEl && !updateBtnEl.disabled) updateBtnEl.textContent = lang === 'tr' ? 'Kontrol Et' : 'Check';
  document.querySelectorAll<HTMLElement>('.cup-pass-badge').forEach((el) => {
    el.textContent = lang === 'tr' ? 'Kupa Bileti' : 'Cup Pass';
  });
  battlePassBtn.setAttribute('aria-label', lang === 'tr' ? 'Kupa Bileti' : 'Cup Pass');
  const isTrLang = lang === 'tr';
  const setText = (sel: string, tr: string, en: string): void => {
    document.querySelectorAll<HTMLElement>(sel).forEach((el) => {
      el.textContent = isTrLang ? tr : en;
    });
  };
  setText('#chapterSelectTitle', 'HARİTA SEÇİMİ', 'MAP SELECT');
  setText('#bpTitle', 'KUPA BİLETİ • SEZON 1', 'CUP PASS • SEASON 1');
  setText('.bp-season-pill', '50 SEVİYE • 28 GÜN', '50 TIERS • 28 DAYS');
  setText('#bpModalSub', 'Düşman yenerek ve bölüm geçerek ödülleri aç!', 'Defeat enemies and clear chapters to unlock rewards!');
  setText('.bp-track-headers > span:nth-child(1)', 'SEVİYE', 'TIER');
  setText('.bp-track-headers > span:nth-child(2)', 'ÜCRETSİZ YOL', 'FREE TRACK');
  setText('.bp-prem-col-head', 'KRALİYET (PREMIUM)', 'ROYAL (PREMIUM)');
  setText('#leaderboardTitle', 'PROFİL', 'PROFILE');
  setText('.pf-power-lbl', 'Savaş Gücü', 'Battle Power');
  document.querySelectorAll<HTMLElement>('.pf-power-hint').forEach((el) => {
    el.innerHTML = isTrLang
      ? 'Seviye atlayarak <b>mavi yıldız</b> topla, gücünü artır ve yeni özellikleri aç'
      : 'Level up to collect <b>blue stars</b>, boost your power and unlock new features';
  });
  setText('.lb-name-label', 'Kullanıcı Adı', 'Username');
  setText('#savePlayerNameBtn', 'Kaydet', 'Save');
  playerNameInput.placeholder = isTrLang ? 'Adını yaz...' : 'Enter your name...';
  setText('#rankDialogTitle', '🏆 SIRALAMA', '🏆 RANKING');
  setText('[data-lb-tab="global"]', 'Küresel Top 20', 'Global Top 20');
  setText('[data-lb-tab="tr"]', 'Türkiye Ligi', 'Turkey League');
  setText('#bestiaryTitle', 'DÜŞMAN & KARAKTER ANSİKLOPEDİSİ', 'ENEMY & HERO ENCYCLOPEDIA');
  setText('[data-bestiary-tab="enemies"]', `Düşmanlar (${SPECIES.length})`, `Enemies (${SPECIES.length})`);
  setText('[data-bestiary-tab="bosses"]', `Bosslar (${BOSSES.length})`, `Bosses (${BOSSES.length})`);
  setText('[data-bestiary-tab="heroes"]', 'Kahramanlar', 'Heroes');
  setText('#loginCalendarLbl', 'Takvim', 'Calendar');
  setText('#achievementsLbl', 'Başarım', 'Awards');
  setText('#statsLbl', 'İstatistik', 'Stats');

  document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((b) => {
    b.classList.toggle('is-selected', b.dataset.lang === lang);
  });
}

let storyBoss: (typeof BOSSES)[number] | null = null;
function renderZoomedPortrait(canvasEl: HTMLCanvasElement, speaker: 'hero' | 'princess' | 'boss', heroId: HeroId): void {
  const ctx = canvasEl.getContext('2d');
  if (!ctx) return;
  const w = canvasEl.width;
  const h = canvasEl.height;
  ctx.clearRect(0, 0, w, h);

  // Subtle dark-fantasy radial portrait backdrop
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 4, w * 0.5, h * 0.5, w * 0.68);
  if (speaker === 'boss') {
    bg.addColorStop(0, '#5b1a1a');
    bg.addColorStop(0.65, '#2a0d10');
    bg.addColorStop(1, '#120608');
  } else if (speaker === 'princess') {
    bg.addColorStop(0, '#1e4e68');
    bg.addColorStop(0.65, '#11293c');
    bg.addColorStop(1, '#09141f');
  } else {
    bg.addColorStop(0, '#234a3c');
    bg.addColorStop(0.65, '#122621');
    bg.addColorStop(1, '#091211');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const ratio = w / 76;
  if (speaker === 'boss') {
    const b = storyBoss;
    if (b) {
      const hgt = isMonsterArt(b.look.art) ? monsterArtHeight(b.look.art) : 70;
      drawFullBodyEnemy(ctx, b.look.kind, w * 0.46, h * 1.18, {
        walkPhase: 0.3,
        isWalking: false,
        attackAnim: 0,
        hitFlash: 0,
        scale: (h * 1.25) / Math.max(30, hgt),
        eliteAura: false,
        chapter: b.look.chapter,
        tint: b.tint,
        art: b.look.art,
      });
    }
  } else if (speaker === 'princess') {
    // Zoom right in on SHADOW Princess Alana's hooded face, crown & shoulders!
    if (!drawPrincessPortrait(ctx, w, h)) drawShadowPrincess(ctx, w * 0.54, h * 2.18, 0, 2.28 * ratio, false);
  } else if ((AUTO_BUST.has(heroId) || heroId === 'toad') && drawHeroBust(ctx, heroId, w * 0.04, h * 0.04, w * 0.92, h * 0.92)) {
    // auto-framed head for creature-shaped heroes
  } else {
    // Zoom right in on whichever hero is currently active!
    const yMul = heroId === 'mage' ? 1.85 : heroId === 'rogue' ? 2.02 : heroId === 'barbarian' ? 1.98 : 2.15;
    const sc = heroId === 'mage' ? 1.65 : heroId === 'rogue' ? 1.85 : 2.25;
    drawFullBodyHero(ctx, heroId, w * 0.5, h * yMul, {
      walkPhase: 0,
      isWalking: false,
      attackAnim: 0,
      hitFlash: 0,
      scale: sc * ratio,
    });
  }
  ctx.restore();
}

function renderStoryCard(beat: StoryBeat, hintText: string): void {
  const save = engine.getSave();
  const heroDef = HEROES[save.selectedHero];
  const lang = save.lang;

  renderZoomedPortrait(storyPortraitCanvas, beat.speaker, save.selectedHero);
  storySpeaker.textContent = formatStorySpeaker(beat, heroDef.nameTr, heroDef.nameEn, lang).toLocaleUpperCase(
    lang === 'tr' ? 'tr-TR' : 'en-US',
  );
  storyDialogue.classList.toggle('is-princess', beat.speaker === 'princess');
  storyDialogue.classList.toggle('is-boss', beat.speaker === 'boss');
  storySkipHint.textContent = hintText;
  storyBoxText.textContent = lang === 'tr' ? beat.textTr : beat.textEn;
  storyDialogue.hidden = false;
}

function renderCurrentStoryBeat(): void {
  if (storyTimer !== null) {
    window.clearTimeout(storyTimer);
    storyTimer = null;
  }
  const beat = storyQueue.shift();
  if (!beat) {
    storyDialogue.hidden = true;
    return;
  }
  const lang = engine.getSave().lang;
  renderStoryCard(
    beat,
    storyQueue.length > 0 ? (lang === 'tr' ? 'Devam ▶' : 'Next ▶') : lang === 'tr' ? 'Kapat ✕' : 'Close ✕',
  );
  storyTimer = window.setTimeout(() => {
    renderCurrentStoryBeat();
  }, 3100);
}

function playStorySequence(beats: StoryBeat[]): void {
  // The stage toast sits in the same top band as the dialogue box; hide it so they never overlap.
  toastBanner.hidden = true;
  storyQueue = [...beats];
  renderCurrentStoryBeat();
}

function setDeckDrawerOpen(open: boolean): void {
  deckDrawerOpen = open;
  deckDrawerPanel.hidden = !open;
}

function enterLobby(tab: LobbyTab = 'play'): void {
  appMode = 'lobby';
  setDeckDrawerOpen(false);
  chapterCompleteOverlay.hidden = true;
  storyQueue = [];
  storyDialogue.hidden = true;
  storySkipBtn.hidden = true;
  lastIntroRenderKey = '';
  engine.pauseForLobby();
  lobbyScreen.hidden = false;
  battleScreen.hidden = true;
  battlePauseActions.hidden = true;
  lobbyChapter = Math.max(1, Math.min(CHAPTERS.length, engine.getSave().bestChapter ?? engine.getSave().chapter));
  setLobbyTab(tab);
  refreshLobbyUI();
  startLobbyAnimLoop();
}

function startBattleFromLobby(): void {
  const save = engine.getSave();
  if (lobbyChapter > save.bestChapter) return;
  appMode = 'battle';
  setDeckDrawerOpen(false);
  chapterCompleteOverlay.hidden = true;
  lastBossWarnKey = '';
  lastIntroRenderKey = '';
  lastOpeningKey = '';
  lobbyScreen.hidden = true;
  battleScreen.hidden = false;
  battlePauseActions.hidden = false;
  engine.resizeCanvas();
  engine.startChapter(lobbyChapter);
  engine.renderNow();
}

function setLobbyTab(tab: LobbyTab): void {
  activeTab = tab;
  lobbyScreen.dataset.tab = tab;
  (Object.keys(tabViews) as LobbyTab[]).forEach((k) => {
    tabViews[k].hidden = k !== tab;
  });
  tabButtons.forEach((b) => {
    b.classList.toggle('is-active', b.dataset.tab === tab);
  });

  if (tab === 'play') renderPlayTab();
  else if (tab === 'heroes') {
    previewHeroId = engine.getSave().selectedHero;
    renderHeroesScreen();
  } else if (tab === 'gear') renderGearScreen();
  else if (tab === 'talents') renderTalentsScreen();
  else if (tab === 'chest') {
    chestResult.hidden = true;
    refreshLobbyHeaderBadges();
    drawVaultChestCanvas(performance.now() * 0.001);
  }
}

function getAccountLevel(): { level: number; xpInLevel: number } {
  const save = engine.getSave();
  const totalXp = (save.stats.kills ?? 0) * 5 + (save.stats.cards ?? 0) * 8 + (save.bestChapter - 1) * 50;
  return { level: Math.floor(totalXp / 50) + 1, xpInLevel: totalXp % 50 };
}

// ── UX juice: currency count-up + reward icons flying into the top bar ──
let lastPointerX = window.innerWidth / 2;
let lastPointerY = window.innerHeight / 2;
window.addEventListener(
  'pointerdown',
  (e) => {
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
  },
  { passive: true, capture: true },
);
const shownCurrency: Record<'gold' | 'gems', number | null> = { gold: null, gems: null };
const currencyTween: Record<'gold' | 'gems', number | null> = { gold: null, gems: null };

let flyLayer: HTMLDivElement | null = null;
/** Full-screen popover layer: always above open dialogs (top layer), never blocks taps. */
function getFlyLayer(): HTMLElement {
  if (!flyLayer) {
    flyLayer = document.createElement('div');
    flyLayer.className = 'ui-fly-layer';
    if ('popover' in HTMLElement.prototype) flyLayer.setAttribute('popover', 'manual');
    document.body.appendChild(flyLayer);
  }
  if (flyLayer.hasAttribute('popover')) {
    try {
      if (flyLayer.matches(':popover-open')) flyLayer.hidePopover();
      flyLayer.showPopover();
    } catch {
      /* ignore */
    }
  }
  return flyLayer;
}

function flyRewardIcons(kind: 'gold' | 'gems', target: HTMLElement, amount: number): void {
  const tr = target.getBoundingClientRect();
  if (tr.width === 0) return;
  const tx = tr.left + 14;
  const ty = tr.top + tr.height / 2;
  const count = Math.max(4, Math.min(10, Math.round(Math.log10(Math.max(10, amount)) * 3)));
  for (let i = 0; i < count; i++) {
    const el = document.createElement('div');
    el.className = `ui-fly ui-fly--${kind}`;
    el.innerHTML = iconSvg(kind === 'gold' ? 'coin' : 'gem', 'ui-fly-svg');
    const sx = lastPointerX + (Math.random() - 0.5) * 70;
    const sy = lastPointerY + (Math.random() - 0.5) * 50;
    el.style.left = `${sx}px`;
    el.style.top = `${sy}px`;
    getFlyLayer().appendChild(el);
    const anim = el.animate(
      [
        { transform: 'translate(-50%,-50%) scale(0.4)', opacity: 0 },
        { transform: 'translate(-50%,-50%) scale(1.15)', opacity: 1, offset: 0.25 },
        { transform: `translate(calc(-50% + ${tx - sx}px), calc(-50% + ${ty - sy}px)) scale(0.7)`, opacity: 0.9 },
      ],
      { duration: 620 + i * 45, delay: i * 35, easing: 'cubic-bezier(.5,-0.2,.7,1)', fill: 'forwards' },
    );
    anim.onfinish = () => el.remove();
  }
}

function setCurrencyValue(kind: 'gold' | 'gems', el: HTMLElement, value: number): void {
  const prev = shownCurrency[kind];
  shownCurrency[kind] = value;
  if (prev === null || value <= prev || appMode !== 'lobby') {
    if (currencyTween[kind] !== null) cancelAnimationFrame(currencyTween[kind]!);
    currencyTween[kind] = null;
    el.textContent = formatCompactNum(value);
    return;
  }
  const pill = el.closest<HTMLElement>('.res-pill');
  if (pill) {
    flyRewardIcons(kind, pill, value - prev);
    pill.classList.remove('ui-pop');
    void pill.offsetWidth;
    window.setTimeout(() => pill.classList.add('ui-pop'), 560);
  }
  if (currencyTween[kind] !== null) cancelAnimationFrame(currencyTween[kind]!);
  const start = performance.now();
  const from = prev;
  const step = (now: number) => {
    const t = Math.min(1, (now - start - 420) / 650);
    const k = t <= 0 ? 0 : 1 - Math.pow(1 - t, 3);
    el.textContent = formatCompactNum(Math.round(from + (value - from) * k));
    currencyTween[kind] = t < 1 ? requestAnimationFrame(step) : null;
  };
  currencyTween[kind] = requestAnimationFrame(step);
}

function refreshLobbyHeaderBadges(): void {
  const save = engine.getSave();
  syncStaticText(save.lang);
  setCurrencyValue('gold', lobbyGoldValue, save.gold);
  setCurrencyValue('gems', lobbyGemsValue, save.gems);

  // Rainbow Star Player Level + XP Progress Bar (Screenshot 1!)
  const { level, xpInLevel } = getAccountLevel();
  playerLevelBadge.textContent = String(level);
  playerXpText.textContent = `${xpInLevel} / 50`;
  playerXpFill.style.width = `${Math.max(8, (xpInLevel / 50) * 100)}%`;

  refreshSideRailDots();
  const claimable = engine.getClaimableQuestsCount();
  questsDot.hidden = claimable <= 0;
  questsDot.textContent = String(claimable);

  chestDot.hidden = save.gems < CHEST_COST_GEMS && save.gold < SILVER_CHEST_COST_GOLD;
  openSilverChestBtn.disabled = save.gold < SILVER_CHEST_COST_GOLD;
  openChestBtn.disabled = save.gems < CHEST_COST_GEMS;

  const pityProgress = (save.stats.chests ?? 0) % 5;
  chestPityPill.textContent =
    save.lang === 'tr' ? `Epik+ Garanti: ${pityProgress} / 5` : `Epic+ Guarantee: ${pityProgress} / 5`;
  const pityPipsEl = document.getElementById('chestPityPips');
  if (pityPipsEl) {
    pityPipsEl.innerHTML = Array.from({ length: 5 }, (_, i) =>
      `<span class="pity-pip${i < pityProgress ? ' is-filled' : ''}"></span>`,
    ).join('');
  }

  const canAnyGearEvolve =
    GEAR_SLOTS.some((g) => {
      const it = save.gear[g.slot];
      if (!it || it.equipped === false) return false;
      const req = getGearMergeRequiredCount(it.rarity);
      if (req <= 0) return false;
      return engine.getMatchingBagCount(g.slot, it.rarity) >= req - 1 || it.cards >= req;
    }) ||
    (() => {
      const counts = new Map<string, number>();
      for (const b of save.gearBag ?? []) {
        const req = getGearMergeRequiredCount(b.rarity);
        if (req <= 0) continue;
        const k = `${b.slot}:${b.rarity}`;
        const n = (counts.get(k) ?? 0) + 1;
        if (n >= req) return true;
        counts.set(k, n);
      }
      return false;
    })();
  gearDot.hidden = !canAnyGearEvolve;

  const t = getText(save.lang);
  soundToggleBtn.setAttribute('aria-pressed', String(save.soundEnabled));
  soundToggleBtn.textContent = save.soundEnabled ? t.on : t.off;
  hapticsToggleBtn.setAttribute('aria-pressed', String(save.hapticsEnabled));
  hapticsToggleBtn.textContent = save.hapticsEnabled ? t.on : t.off;
}

function refreshLobbyUI(): void {
  refreshLobbyHeaderBadges();
  if (activeTab === 'play') renderPlayTab();
  else if (activeTab === 'heroes') renderHeroesScreen();
  else if (activeTab === 'gear') renderGearScreen();
  else if (activeTab === 'talents') renderTalentsScreen();
  maybePromptUsernameForChapter5();
}

function trChapterAccusative(n: number): string {
  const last = n % 10;
  if (last === 1 || last === 5 || last === 8) return `${n}'i`;
  if (last === 2 || last === 7) return `${n}'yi`;
  if (last === 3 || last === 4) return `${n}'ü`;
  if (last === 6) return `${n}'yı`;
  if (last === 9) return `${n}'u`;
  return `${n}'u`;
}

function renderPlayTab(): void {
  const save = engine.getSave();
  const lang = save.lang;
  const ch = CHAPTERS[(lobbyChapter - 1) % CHAPTERS.length];
  const unlocked = ch.id <= save.bestChapter;

  prevChapterBtn.disabled = lobbyChapter <= 1;
  nextChapterBtn.disabled = lobbyChapter >= CHAPTERS.length;

  lobbyChapNum.textContent =
    lang === 'tr'
      ? ch.isSeasonFinal
        ? `SEZON ${ch.season} · FİNAL ${ch.seasonChapter}/15`
        : `SEZON ${ch.season} · BÖLÜM ${ch.seasonChapter}/15`
      : ch.isSeasonFinal
        ? `SEASON ${ch.season} · FINAL ${ch.seasonChapter}/15`
        : `SEASON ${ch.season} · CH ${ch.seasonChapter}/15`;
  lobbyChapName.textContent = (lang === 'tr' ? ch.nameTr : ch.nameEn).toLocaleUpperCase(lang === 'tr' ? 'tr-TR' : 'en-US');
  const diffTr = ch.isSeasonFinal ? 'SEZON FİNALİ' : ch.seasonChapter <= 5 ? 'KOLAY' : ch.seasonChapter <= 10 ? 'ORTA' : 'ZOR';
  const diffEn = ch.isSeasonFinal ? 'SEASON FINAL' : ch.seasonChapter <= 5 ? 'EASY' : ch.seasonChapter <= 10 ? 'MEDIUM' : 'HARD';
  lobbyDiffLabel.textContent = lang === 'tr' ? diffTr : diffEn;
  lobbyDiffLabel.style.color = ch.isSeasonFinal ? '#FACC15' : ch.season === 1 ? '#4ADE80' : ch.season === 2 ? '#7DD3FC' : ch.season === 3 ? '#FB923C' : ch.season === 4 ? '#C084FC' : ch.season === 6 ? '#CBD5E1' : ch.season === 7 ? '#22D3EE' : ch.season === 8 ? '#FBBF24' : '#FACC15';
  {
    const rulesEl = document.getElementById('lobbyChapRules');
    if (rulesEl) {
      const mods = getChapterModifiers(ch.id);
      rulesEl.hidden = mods.length === 0;
      rulesEl.innerHTML = mods
        .map((m) => `<span class="chap-rule${m.positive ? ' is-good' : ''}"><b>${lang === 'tr' ? m.nameTr : m.nameEn}</b> ${lang === 'tr' ? m.descTr : m.descEn}</span>`)
        .join('');
    }
  }
  lobbyArenaTint.style.background = 'transparent';
  const crestCard = lobbyChapName.closest<HTMLElement>('.chapter-crest-card');
  if (crestCard) crestCard.dataset.biome = String(ch.season);

  // Never cover the hero with a floating center box — integrate the locked state cleanly into the CTA button!
  lobbyLockOverlay.hidden = true;
  playRunBtn.disabled = !unlocked;
  playRunBtn.classList.toggle('is-locked', !unlocked);

  const playBtnIcon = $('playBtnIcon');
  const playBtnLabel = $('playBtnLabel');
  if (unlocked) {
    playBtnIcon.innerHTML = `<img class="play-btn-swords-ico" src="./assets/ui/dobo/icons/adventure_icon_128px.png" alt="" />`;
    playBtnLabel.textContent = lang === 'tr' ? 'SAVAŞ' : 'FIGHT';
  } else {
    const prevCh = CHAPTERS[Math.max(0, ch.id - 2)];
    playBtnIcon.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
    playBtnLabel.textContent =
      lang === 'tr'
        ? `S${prevCh.season} BÖLÜM ${trChapterAccusative(prevCh.seasonChapter).toLocaleUpperCase('tr-TR')} TAMAMLA`
        : `CLEAR S${prevCh.season} CH ${prevCh.seasonChapter}`;
  }

  const stats = engine.getHeroPreviewStats(save.selectedHero);
  lobbyHeroSummary.innerHTML = `
    <span class="lobby-stat-chip">${iconSvg('heart', 'g-ico g-ico--sm')} ${stats.maxHp}</span>
    <span class="lobby-stat-chip">${iconSvg('sword', 'g-ico g-ico--sm')} ${stats.atk}</span>
    <span class="lobby-stat-chip">${iconSvg('shield', 'g-ico g-ico--sm')} %${Math.round(stats.armorPct * 100)}</span>
    <span class="lobby-stat-chip">${iconSvg('ball', 'g-ico g-ico--sm')} +${5 + stats.bonusBalls}</span>
  `;

  drawLobbyPlayScene(save.selectedHero, 0);
  const brand = lang === 'tr' ? 'KUPA KRALLIĞI' : 'CUP KINGDOM';
  document.title = `${brand} — ${lang === 'tr' ? ch.nameTr : ch.nameEn}`;
}

function renderLiveSkillsStrip(hud: HudSnapshot): void {
  const b = hud.build;
  const entries = Object.entries(hud.pickedSkills);
  const key = `${hud.heroAtk}|${b.armorPct}|${b.cardsBought}|${entries.map(([k, v]) => `${k}:${v}`).join(',')}`;
  if (key === lastLiveSkillsKey) return;
  lastLiveSkillsKey = key;

  liveSkillsCount.hidden = b.cardsBought <= 0;
  liveSkillsCount.textContent = String(b.cardsBought);

  // Populate 1:1 Cup Heroes 4x4 Wooden Skill Inventory Grid (16 slots — Screenshot 6!)
  deckGrid4x4.innerHTML = '';
  for (let i = 0; i < 16; i++) {
    const slot = document.createElement('div');
    const entry = entries[i];
    if (entry) {
      const [id, count] = entry;
      const def = SKILL_CARDS.find((c) => c.id === id);
      const rarity = def?.rarity ?? 'rare';
      slot.className = `deck-slot deck-slot--filled deck-slot--${rarity}`;
      slot.title = def ? (hud.lang === 'tr' ? def.nameTr : def.nameEn) : id;
      slot.innerHTML = `${getSkillCardArtSvg(id)}${count > 1 ? `<span class="deck-slot-qty">×${count}</span>` : ''}`;
    } else {
      slot.className = 'deck-slot';
    }
    deckGrid4x4.appendChild(slot);
  }

  deckStatSummary.textContent = `ATK ${hud.heroAtk} • ZIRH %${Math.round(b.armorPct * 100)} • ATIŞ ×${1 + b.extraShots}`;
}

function renderSkillsSheet(hud: HudSnapshot): void {
  const lang = hud.lang;
  const b = hud.build;
  const rows: Array<{ icon: IconName; name: string; val: string }> = [
    { icon: 'sword', name: lang === 'tr' ? 'Saldırı Gücü' : 'Attack Power', val: `${hud.heroAtk}` },
    { icon: 'heart', name: lang === 'tr' ? 'Can (HP)' : 'Health (HP)', val: `${Math.ceil(hud.heroHp)}/${Math.ceil(hud.heroMaxHp)}` },
    { icon: 'shield', name: lang === 'tr' ? 'Zırh Azaltma' : 'Armor Reduction', val: `%${Math.round(b.armorPct * 100)}` },
    { icon: 'lifesteal', name: lang === 'tr' ? 'Can Çalma' : 'Lifesteal', val: `%${Math.round(b.lifestealPct * 100)}` },
    { icon: 'multishot', name: lang === 'tr' ? 'Tur Başı Atış' : 'Shots / Turn', val: `${1 + b.extraShots}` },
    { icon: 'crit', name: lang === 'tr' ? 'Kritik Şansı' : 'Crit Chance', val: `%${Math.round(b.critChance * 100)}` },
    { icon: 'ricochet', name: lang === 'tr' ? 'Sekme (Ricochet)' : 'Ricochet', val: `${b.ricochetCount}` },
    { icon: 'headshot', name: lang === 'tr' ? 'Tek Atma' : 'Headshot', val: `%${Math.round(b.headshotChance * 100)}` },
    { icon: 'freeze', name: lang === 'tr' ? 'Dondurma' : 'Freeze', val: `%${Math.round(b.freezeChance * 100)}` },
    { icon: 'dodge', name: lang === 'tr' ? 'Kaçınma' : 'Dodge', val: `%${Math.round(b.dodgeChance * 100)}` },
    { icon: 'thorns', name: lang === 'tr' ? 'Dikenli Zırh' : 'Thorns', val: `%${Math.round(b.thornsPct * 100)}` },
    { icon: 'burn', name: lang === 'tr' ? 'Alev Yakma' : 'Flame Burn', val: `%${Math.round(b.burnDamagePct * 100)}` },
    { icon: 'goldDrop', name: lang === 'tr' ? 'Altın Bonusu' : 'Gold Bonus', val: `+%${Math.round(b.goldBonusPct * 100)}` },
    { icon: 'gateBoost', name: lang === 'tr' ? 'Süper Kapılar' : 'Super Gates', val: `+${b.gateBoost}` },
    { icon: 'ballsOnHit', name: lang === 'tr' ? 'Vuruşta Top' : 'Balls on Hit', val: `+${b.ballsOnHit}` },
    { icon: 'bonusCup', name: lang === 'tr' ? 'Ekstra Kupa Topu' : 'Bonus Cup Balls', val: `+${b.bonusCupBalls}` },
  ];

  $('liveStatsGrid').innerHTML = rows
    .map(
      (r) => `
      <div class="live-stat-tile">
        <span class="live-stat-left">${iconSvg(r.icon, 'g-ico g-ico--sm')}<span>${r.name}</span></span>
        <span class="live-stat-val">${r.val}</span>
      </div>`,
    )
    .join('');

  const pickedGrid = $('pickedSkillsGrid');
  const entries = Object.entries(hud.pickedSkills);
  if (entries.length === 0) {
    pickedGrid.innerHTML = `<p class="modal-sub" style="grid-column:1/-1;text-align:center">${
      lang === 'tr' ? 'Aşamayı temizleyip kupayı dökünce yetenek kartları burada birikir!' : 'Clear a stage and pour balls to pick skill cards!'
    }</p>`;
    return;
  }

  pickedGrid.innerHTML = entries
    .map(([id, count]) => {
      const def = SKILL_CARDS.find((c) => c.id === id);
      if (!def) return '';
      return `
        <div class="picked-badge">
          <span class="picked-stack">×${count}</span>
          ${iconSvg(def.icon, 'g-ico g-ico--lg')}
          <strong>${lang === 'tr' ? def.nameTr : def.nameEn}</strong>
        </div>`;
    })
    .join('');
}

function renderQuestsScreen(): void {
  const save = engine.getSave();
  const lang = save.lang;
  $('questsGemPill').innerHTML = `${iconSvg('gem', 'g-ico g-ico--sm')} ${formatCompactNum(save.gems)}`;

  const list = $('questsList');
  list.innerHTML = '';

  for (const q of QUEST_DEFS) {
    const stage = save.questStage[q.id] ?? 0;
    const doneAll = stage >= q.targets.length;
    const current = save.stats[q.id] ?? 0;
    const target = doneAll ? q.targets[q.targets.length - 1] : q.targets[stage];
    const reward = doneAll ? 0 : q.gemRewards[stage];
    const ready = !doneAll && current >= target;
    const pct = Math.min(100, Math.round((current / Math.max(1, target)) * 100));

    const card = document.createElement('div');
    card.className = `quest-card${ready ? ' is-ready' : ''}`;
    card.innerHTML = `
      <div class="quest-left">
        ${iconSvg(q.icon, 'g-ico g-ico--lg')}
        <div class="quest-body">
          <strong>${lang === 'tr' ? q.nameTr : q.nameEn}</strong>
          <div class="quest-bar">
            <div class="quest-bar-fill" style="inline-size:${doneAll ? 100 : pct}%"></div>
            <span class="quest-bar-label">${doneAll ? 'MAX' : `${Math.min(current, target)} / ${target}`}</span>
          </div>
        </div>
      </div>
    `;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = ready ? 'btn-3d btn-3d--green' : 'btn-3d btn-3d--blue';
    btn.disabled = !ready;
    btn.innerHTML = doneAll
      ? `${iconSvg('check', 'g-ico g-ico--sm')} <span>${lang === 'tr' ? 'BİTTİ' : 'DONE'}</span>`
      : `${iconSvg('gem', 'g-ico g-ico--sm')} <span>+${reward}</span>`;
    btn.addEventListener('click', () => {
      const gained = engine.claimQuest(q.id);
      if (gained > 0) {
        renderQuestsScreen();
        refreshLobbyHeaderBadges();
      }
    });
    card.appendChild(btn);
    list.appendChild(card);
  }
}

function renderTalentsScreen(): void {
  const save = engine.getSave();
  const lang = save.lang;
  refreshLobbyHeaderBadges();

  const totalLv = TALENT_DEFS.reduce((acc, d) => acc + (save.talents[d.id] ?? 0), 0);
  const maxTotal = TALENT_DEFS.reduce((acc, d) => acc + d.maxLevel, 0);
  $('talentsTotalPill').textContent =
    lang === 'tr' ? `Toplam Seviye: ${totalLv} / ${maxTotal}` : `Total Level: ${totalLv} / ${maxTotal}`;

  const grid = $('talentsGrid');
  grid.innerHTML = '';

  for (const def of TALENT_DEFS) {
    const lv = save.talents[def.id] ?? 0;
    const maxed = lv >= def.maxLevel;
    const cost = engine.getTalentCost(def.id);
    const pct = Math.round((lv / def.maxLevel) * 100);

    const card = document.createElement('div');
    card.className = `talent-card${maxed ? ' is-maxed' : ''}`;
    card.innerHTML = `
      <div class="talent-icon-box">
        ${iconSvg(def.icon, 'g-ico g-ico--lg')}
        <span class="talent-lv-tag">Lv.${lv}/${def.maxLevel}</span>
      </div>
      <div class="talent-main">
        <div class="talent-head-row">
          <strong class="talent-title">${lang === 'tr' ? def.nameTr : def.nameEn}</strong>
          <span class="talent-desc">${lang === 'tr' ? def.descTr(lv + (maxed ? 0 : 1)) : def.descEn(lv + (maxed ? 0 : 1))}</span>
        </div>
        <div class="talent-bar">
          <div class="talent-bar-fill" style="inline-size:${pct}%"></div>
        </div>
      </div>
    `;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = maxed ? 'btn-3d btn-3d--blue talent-buy-btn' : 'btn-3d btn-3d--green talent-buy-btn';
    btn.disabled = maxed || save.gold < cost;
    btn.innerHTML = maxed
      ? `${iconSvg('check', 'g-ico g-ico--sm')} <span>MAX</span>`
      : `${iconSvg('coin', 'g-ico g-ico--sm')} <span>${formatCompactNum(cost)}</span>`;
    btn.addEventListener('click', () => {
      if (engine.upgradeTalent(def.id)) renderTalentsScreen();
    });
    card.appendChild(btn);
    grid.appendChild(card);
  }
}

function renderHeroesScreen(): void {
  const save = engine.getSave();
  const lang = save.lang;
  const t = getText(lang);
  refreshLobbyHeaderBadges();

  const def = HEROES[previewHeroId];
  const unlocked = save.unlockedHeroes.includes(previewHeroId);
  const active = save.selectedHero === previewHeroId;
  const lv = save.heroLevels[previewHeroId] ?? 1;
  const upCost = getHeroUpgradeCost(lv);
  const stats = engine.getHeroPreviewStats(previewHeroId);

  drawHeroOnCanvas(heroPedestalCanvas, previewHeroId, 1.48);
  $('showcaseName').textContent = lang === 'tr' ? def.nameTr : def.nameEn;
  $('showcaseRole').textContent = lang === 'tr' ? def.roleTr : def.roleEn;
  $('showcaseLv').textContent = `Lv.${lv}`;
  {
    const kit = HERO_STATUS[def.id as HeroId];
    const base = lang === 'tr' ? def.passiveTr : def.passiveEn;
    $('showcasePassive').textContent = kit ? `${base} • ${lang === 'tr' ? kit.titleTr : kit.titleEn}: ${lang === 'tr' ? kit.descTr : kit.descEn}` : base;
  }
  $('showcaseStats').innerHTML = `
    <span class="mini-stat">${iconSvg('heart', 'g-ico g-ico--sm')} <em>${lang === 'tr' ? 'CAN' : 'HP'}</em> <strong>${stats.maxHp}</strong></span>
    <span class="mini-stat">${iconSvg('sword', 'g-ico g-ico--sm')} <em>${lang === 'tr' ? 'HASAR' : 'ATK'}</em> <strong>${stats.atk}</strong></span>
    <span class="mini-stat">${iconSvg('shield', 'g-ico g-ico--sm')} <em>${lang === 'tr' ? 'ZIRH' : 'DEF'}</em> <strong>%${Math.round(stats.armorPct * 100)}</strong></span>
  `;

  // Render hero-specific Stat & Ability Cards + Subtab sync
  const cardsHost = $('showcaseHeroCards');
  const ownedCards = save.heroCards ?? {};
  const heroCards = getHeroCardsForHero(previewHeroId);
  const ownedCount = heroCards.reduce((sum, c) => sum + ((ownedCards[c.id] ?? 0) > 0 ? 1 : 0), 0);

  const subtabRoster = $('heroSubtabRoster');
  const subtabCards = $('heroSubtabCards');
  const panelRoster = $('heroPanelRoster');
  const panelCards = $('heroPanelCards');
  subtabRoster.textContent = lang === 'tr' ? `Kahramanlar (${HERO_LIST.length})` : `Heroes (${HERO_LIST.length})`;
  subtabCards.textContent =
    lang === 'tr' ? `Kartlar & Bilgi (${ownedCount}/${heroCards.length})` : `Cards & Info (${ownedCount}/${heroCards.length})`;
  subtabRoster.classList.toggle('is-active', heroSubtab === 'roster');
  subtabCards.classList.toggle('is-active', heroSubtab === 'cards');
  subtabRoster.setAttribute('aria-selected', String(heroSubtab === 'roster'));
  subtabCards.setAttribute('aria-selected', String(heroSubtab === 'cards'));
  panelRoster.hidden = heroSubtab !== 'roster';
  panelCards.hidden = heroSubtab !== 'cards';
  $('showcasePassiveLabel').textContent = lang === 'tr' ? 'PASİF YETENEK' : 'PASSIVE SKILL';

  const ascTier = save.ascension?.[previewHeroId] ?? 0;
  const ascTiers = getAscensionTiers(previewHeroId);
  const heroLv = save.heroLevels[previewHeroId] ?? 1;
  const mastery = engine.getHeroMasteryStars(previewHeroId);
  const ascRows = ascTiers
    .map((t, i) => {
      const done = ascTier > i;
      const isNext = ascTier === i;
      const ready = isNext && unlocked && heroLv >= t.reqLevel && save.gems >= t.gems && (save.sStones ?? 0) >= (t.stones ?? 0);
      const status = done
        ? `<span class="asc-done">${lang === 'tr' ? 'UYANDI' : 'AWAKENED'}</span>`
        : isNext
          ? `<button type="button" class="asc-btn" data-asc="${i}" ${ready ? '' : 'disabled'}>${iconSvg('gem', 'g-ico g-ico--sm')} ${t.gems}${t.stones ? ` · S ${t.stones}` : ''}</button>`
          : `<span class="asc-lock">🔒</span>`;
      return `<div class="asc-row${done ? ' is-done' : ''}">
        <div class="asc-badge${i >= 2 ? ' asc-badge--star' : ''}"${t.aura ? ` style="--asc-rgb:${t.aura}"` : ''}>${['I', 'II', 'III', 'IV', 'V'][i]}</div>
        <div class="asc-text"><strong>${lang === 'tr' ? t.nameTr : t.nameEn}</strong>
          <span>${lang === 'tr' ? t.descTr : t.descEn}</span>
          <em>${lang === 'tr' ? `Gerekli: Kahraman Sv.${t.reqLevel}${t.stones ? ` · ${t.stones} S-Taşı` : ''}` : `Requires hero Lv.${t.reqLevel}${t.stones ? ` · ${t.stones} S-Stones` : ''}`}</em></div>
        ${status}
      </div>`;
    })
    .join('');
  const masteryRows = MASTERY_PERKS.map(
    (m) => `<li class="${mastery >= m.stars ? 'is-on' : ''}"><b>★${m.stars}</b> ${lang === 'tr' ? m.tr : m.en}</li>`,
  ).join('');
  cardsHost.innerHTML = `
    <div class="asc-panel">
      <div class="hero-cards-head"><span class="hero-cards-title">${lang === 'tr' ? 'UYANIŞ' : 'ASCENSION'}</span>
      <span class="hero-cards-hint">${lang === 'tr' ? 'Kahramanını yeni bir forma taşı' : 'Take your hero to a new form'}</span></div>
      ${ascRows}
    </div>
    <div class="mastery-panel">
      <div class="hero-cards-head"><span class="hero-cards-title">${lang === 'tr' ? 'USTALIK' : 'MASTERY'} ★${mastery}</span>
      <span class="hero-cards-hint">${lang === 'tr' ? 'Kart yıldızlarını topla' : 'Collect card stars'}</span></div>
      <ul class="mastery-list">${masteryRows}</ul>
    </div>
    <div class="hero-cards-head">
      <span class="hero-cards-title">${lang === 'tr' ? 'KAHRAMAN KARTLARI' : 'HERO CARDS'} (${ownedCount}/${heroCards.length})</span>
      <span class="hero-cards-hint">${lang === 'tr' ? 'Bölüm kazanarak açılır' : 'Earned on victory'}</span>
    </div>
    <div class="hero-cards-grid"></div>
  `;
  const cardsGrid = cardsHost.querySelector('.hero-cards-grid') as HTMLElement;
  for (const card of heroCards) {
    const cLv = ownedCards[card.id] ?? 0;
    const isOwned = cLv > 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `hero-card-chip rarity--${card.rarity}${isOwned ? ' is-owned' : ' is-unowned'}`;
    const kindLabel =
      card.kind === 'skill'
        ? lang === 'tr'
          ? 'YETENEK'
          : 'SKILL'
        : 'STAT';
    const stars = cardStars(cLv);
    const lvLabel = isOwned
      ? `<span class="hc-stars">${'★'.repeat(stars)}${'☆'.repeat(4 - stars)}</span> Lv.${cLv}`
      : lang === 'tr' ? 'Kilitli' : 'Locked';
    btn.innerHTML = `
      <div class="hc-top">
        <span class="hc-kind hc-kind--${card.kind}">${kindLabel}</span>
        <span class="hc-lv">${lvLabel}</span>
      </div>
      <div class="hc-icon-row">
        ${iconSvg(card.icon, 'g-ico g-ico--sm')}
        <strong class="hc-name">${lang === 'tr' ? card.nameTr : card.nameEn}</strong>
      </div>
      <span class="hc-desc">${lang === 'tr' ? card.descTr(Math.max(1, cLv)) : card.descEn(Math.max(1, cLv))}</span>
    `;
    btn.addEventListener('click', () => {
      const msg = isOwned
        ? lang === 'tr'
          ? `${card.nameTr} (Lv.${cLv}): ${card.descTr(cLv)} — Bu kahramanla bölüm kazanarak yükselt!`
          : `${card.nameEn} (Lv.${cLv}): ${card.descEn(cLv)} — Win chapters with this hero to upgrade!`
        : lang === 'tr'
          ? `${card.nameTr}: ${def.nameTr} ile bölüm kazanarak bu kartı aç!`
          : `${card.nameEn}: Clear a chapter with ${def.nameEn} to unlock!`;
      showToast(msg);
    });
    cardsGrid.appendChild(btn);
  }

  cardsHost.querySelectorAll<HTMLButtonElement>('.asc-btn').forEach((b) =>
    b.addEventListener('click', () => {
      if (engine.ascendHero(previewHeroId)) {
        const t2 = ascTiers[(engine.getSave().ascension?.[previewHeroId] ?? 1) - 1];
        showToast(lang === 'tr' ? `UYANIŞ! ${t2.nameTr} açıldı.` : `ASCENDED! ${t2.nameEn} unlocked.`);
        renderHeroesScreen();
      }
    }),
  );

  const cta = $('showcaseCtaRow');
  cta.innerHTML = '';
  if (!unlocked) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn-3d btn-3d--gold';
    btn.disabled = save.gems < def.unlockGems;
    btn.innerHTML = `${iconSvg('gem', 'g-ico g-ico--sm')} <span>${t.unlock} (${formatCompactNum(def.unlockGems)})</span>`;
    btn.addEventListener('click', () => {
      if (engine.selectOrUnlockHero(previewHeroId)) {
        engine.pauseForLobby();
        renderHeroesScreen();
      }
    });
    cta.appendChild(btn);
  } else {
    const upBtn = document.createElement('button');
    upBtn.type = 'button';
    upBtn.className = 'btn-3d btn-3d--green';
    upBtn.disabled = save.gold < upCost;
    upBtn.innerHTML = `${iconSvg('coin', 'g-ico g-ico--sm')} <span>${t.levelUp} (${formatCompactNum(upCost)})</span>`;
    upBtn.addEventListener('click', () => {
      if (engine.upgradeHeroLevel(previewHeroId)) renderHeroesScreen();
    });
    cta.appendChild(upBtn);

    const selBtn = document.createElement('button');
    selBtn.type = 'button';
    selBtn.className = 'btn-3d btn-3d--blue';
    selBtn.disabled = active;
    selBtn.textContent = active ? t.selected : t.select;
    selBtn.addEventListener('click', () => {
      engine.selectOrUnlockHero(previewHeroId);
      engine.pauseForLobby();
      renderHeroesScreen();
    });
    cta.appendChild(selBtn);
  }

  const grid = $('heroTilesGrid');
  grid.innerHTML = '';
  for (const h of HERO_LIST) {
    const isUnl = save.unlockedHeroes.includes(h.id);
    const isEq = save.selectedHero === h.id;
    const hLv = save.heroLevels[h.id] ?? 1;
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = `hero-tile${h.id === previewHeroId ? ' is-viewing' : ''}${!isUnl ? ' is-locked' : ''}`;
    tile.style.setProperty('--hero-accent', h.accentColor);

    const lvTag = document.createElement('small');
    lvTag.className = 'hero-tile-lv';
    lvTag.textContent = isUnl ? `Lv.${hLv}` : `${h.unlockGems}`;

    const c = document.createElement('canvas');
    c.width = 68;
    c.height = 68;
    c.className = 'hero-portrait-canvas';
    const lbl = document.createElement('span');
    lbl.textContent = lang === 'tr' ? h.nameTr : h.nameEn;

    tile.appendChild(lvTag);
    tile.appendChild(c);
    tile.appendChild(lbl);
    if (isEq) {
      const dot = document.createElement('span');
      dot.className = 'tile-equipped-dot';
      dot.innerHTML = iconSvg('check', 'g-ico g-ico--sm');
      tile.appendChild(dot);
    }

    tile.addEventListener('click', () => {
      previewHeroId = h.id;
      renderHeroesScreen();
    });
    grid.appendChild(tile);
    drawHeroFacePortrait(c, h.id);
  }
}

let gearSubtab: 'detail' | 'bag' = 'detail';
let gearSubtabsBound = false;
let selectedBagItemUid: string | null = null;

function renderGearScreen(): void {
  applyWeaponClass(engine.getSave().selectedHero);
  const save = engine.getSave();
  const lang = save.lang;
  refreshLobbyHeaderBadges();

  const gearSubDetailBtn = $<HTMLButtonElement>('gearSubDetailBtn');
  const gearSubBagBtn = $<HTMLButtonElement>('gearSubBagBtn');
  const insp = $('gearInspector');
  const bagPanel = $('gearBagPanel');
  const bagGrid = $('gearBagGrid');
  const bagDetail = $('gearBagDetail');

  if (!gearSubtabsBound) {
    gearSubtabsBound = true;
    gearSubDetailBtn.addEventListener('click', () => {
      gearSubtab = 'detail';
      renderGearScreen();
    });
    gearSubBagBtn.addEventListener('click', () => {
      gearSubtab = 'bag';
      renderGearScreen();
    });
  }

  const selSlotDef = GEAR_SLOTS.find((g) => g.slot === selectedGearSlot)!;
  const selSlotName = lang === 'tr' ? selSlotDef.nameTr : selSlotDef.nameEn;
  const bag = save.gearBag ?? [];
  const slotBag = bag.filter((x) => x.slot === selectedGearSlot);
  if (selectedBagItemUid && !slotBag.some((x) => x.uid === selectedBagItemUid)) {
    selectedBagItemUid = null;
  }

  gearSubDetailBtn.textContent = lang === 'tr' ? 'Detay & Rün' : 'Detail & Rune';
  gearSubBagBtn.textContent =
    lang === 'tr' ? `${selSlotName} Çantası (${slotBag.length})` : `${selSlotName} Bag (${slotBag.length})`;
  gearSubDetailBtn.classList.toggle('is-active', gearSubtab === 'detail');
  gearSubBagBtn.classList.toggle('is-active', gearSubtab === 'bag');
  gearSubDetailBtn.setAttribute('aria-selected', String(gearSubtab === 'detail'));
  gearSubBagBtn.setAttribute('aria-selected', String(gearSubtab === 'bag'));
  insp.hidden = gearSubtab !== 'detail';
  bagPanel.hidden = gearSubtab !== 'bag';

  const stats = engine.getHeroPreviewStats(save.selectedHero);
  drawHeroOnCanvas(loadoutHeroCanvas, save.selectedHero, 1.46);
  $('loadoutPowerTag').innerHTML = `
    <span class="eq-top-stat-pill">${iconSvg('sword', 'g-ico g-ico--sm')} <strong>+${stats.atk} ATK</strong></span>
    <span class="eq-top-stat-pill">${iconSvg('heart', 'g-ico g-ico--sm')} <strong>+${stats.maxHp} ${lang === 'tr' ? 'CAN' : 'HP'}</strong></span>
  `;

  const leftCol = $('gearColLeft');
  const rightCol = $('gearColRight');
  leftCol.innerHTML = '';
  rightCol.innerHTML = '';

  const pipColors = ['eq-dot--gold', 'eq-dot--green', 'eq-dot--blue', 'eq-dot--gold', 'eq-dot--green'];

  GEAR_SLOTS.forEach((def, idx) => {
    const item = save.gear[def.slot];
    const isEquipped = item.equipped !== false;
    const rMeta = RARITY_META[item.rarity];
    const req = getGearMergeRequiredCount(item.rarity);
    const matchInBag = isEquipped ? engine.getMatchingBagCount(def.slot, item.rarity) : 0;
    const ownedTotal = isEquipped ? 1 + matchInBag : 0;
    const canEvolve = isEquipped && req > 0 && (ownedTotal >= req || item.cards >= req);
    const pipTotal = req > 0 ? req : 5;
    const filledDots = isEquipped ? Math.min(pipTotal, req > 0 ? ownedTotal : 5) : 0;
    const pipsHtml = Array.from({ length: pipTotal }, (_, i) =>
      `<i class="gear-pip ${i < filledDots ? pipColors[i % pipColors.length] : 'eq-dot--off'}"></i>`,
    ).join('');
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = [
      'gear-slot-tile',
      selectedGearSlot === def.slot ? 'is-selected' : '',
      !isEquipped ? 'is-empty' : '',
    ]
      .filter(Boolean)
      .join(' ');
    tile.dataset.rarity = isEquipped ? item.rarity : 'empty';
    tile.style.setProperty('--gear-color', isEquipped ? rMeta.color : '#475569');
    const slotTag = isEquipped
      ? (lang === 'tr' ? rMeta.nameTr : rMeta.nameEn).toUpperCase()
      : (lang === 'tr' ? def.nameTr : def.nameEn).toUpperCase();
    const starsStr = isEquipped ? '★'.repeat(rMeta.stars) : (lang === 'tr' ? 'BOŞ' : 'EMPTY');
    tile.innerHTML = `
      <span class="gear-slot-head">
        <span class="gear-slot-name">${slotTag}</span>
        <span class="gear-slot-stars">${starsStr}</span>
      </span>
      <span class="gear-slot-art">${gearIconSvg(def.slot, isEquipped ? item.rarity : 'common', 'g-ico g-ico--lg')}</span>
      <span class="gear-slot-foot">
        <span class="gear-slot-lv">${isEquipped ? `Lv.${item.level}` : '—'}</span>
        <span class="gear-slot-pips${canEvolve ? ' is-ready' : ''}" title="${isEquipped ? (req > 0 ? `${Math.min(req, ownedTotal)}/${req}` : 'MAX') : '0'}">${pipsHtml}</span>
      </span>
    `;
    tile.addEventListener('click', () => {
      if (selectedGearSlot !== def.slot) {
        selectedGearSlot = def.slot;
        selectedBagItemUid = null;
      }
      renderGearScreen();
    });
    if (idx < 3) leftCol.appendChild(tile);
    else rightCol.appendChild(tile);
  });

  // Render Slot-Filtered Compact Square Bag Grid + Tap-to-Inspect Stats
  if (gearSubtab === 'bag') {
    bagGrid.innerHTML = '';
    bagDetail.innerHTML = '';
    if (slotBag.length === 0) {
      bagDetail.hidden = true;
      bagGrid.classList.add('is-empty');
      bagGrid.innerHTML = `
        <div class="gear-bag-empty">
          <strong>${lang === 'tr' ? `Yedek ${selSlotName} Yok` : `No Spare ${selSlotName}`}</strong>
          <span>${lang === 'tr' ? `Bölüm kazanarak, sandık açarak veya üstündeki ${selSlotName.toLowerCase()} eşyasını çıkararak burada görebilirsin.` : `Win chapters, open chests, or unequip your ${selSlotName.toLowerCase()} to see it here.`}</span>
        </div>
      `;
      return;
    }

    bagGrid.classList.remove('is-empty');
    const sortedBag = [...slotBag].sort((a, b) => {
      const rDiff = RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity);
      if (rDiff !== 0) return rDiff;
      return b.level - a.level;
    });

    for (const bItem of sortedBag) {
      const bMeta = RARITY_META[bItem.rarity];
      const req = getGearMergeRequiredCount(bItem.rarity);
      const sameInBagCount = slotBag.filter((x) => x.rarity === bItem.rarity).length;
      const eqCur = save.gear[bItem.slot];
      const canMerge =
        req > 0 &&
        (sameInBagCount >= req ||
          (eqCur && eqCur.equipped !== false && eqCur.rarity === bItem.rarity && 1 + sameInBagCount >= req));

      const sq = document.createElement('button');
      sq.type = 'button';
      sq.className = [
        'gear-bag-tile',
        selectedBagItemUid === bItem.uid ? 'is-selected' : '',
        canMerge ? 'is-mergeable' : '',
      ]
        .filter(Boolean)
        .join(' ');
      sq.dataset.rarity = bItem.rarity;
      sq.style.setProperty('--gear-color', bMeta.color);
      sq.innerHTML = `
        <span class="gear-bag-tile-stars">${'★'.repeat(bMeta.stars)}</span>
        <span class="gear-bag-tile-ico">${gearIconSvg(bItem.slot, bItem.rarity, 'g-ico g-ico--md')}</span>
        <span class="gear-bag-tile-lv">Lv.${bItem.level}</span>
        ${canMerge ? '<span class="gear-bag-tile-dot" aria-hidden="true">▲</span>' : ''}
      `;
      sq.addEventListener('click', () => {
        selectedBagItemUid = bItem.uid;
        renderGearScreen();
      });
      bagGrid.appendChild(sq);
    }

    bagDetail.hidden = false;
    const picked = sortedBag.find((x) => x.uid === selectedBagItemUid) ?? null;
    if (!picked) {
      bagDetail.innerHTML = `
        <div class="gear-bag-hint">${lang === 'tr' ? `Statlarını ve rününü görmek için bir ${selSlotName.toLowerCase()} karesine dokun` : `Tap any ${selSlotName.toLowerCase()} tile to inspect its stats & rune`}</div>
      `;
      return;
    }

    const pMeta = RARITY_META[picked.rarity];
    const pTitleObj = GEAR_TIER_TITLES[picked.slot][picked.rarity];
    const pTitle = lang === 'tr' ? pTitleObj.tr : pTitleObj.en;
    const fakeGear = { slot: picked.slot, rarity: picked.rarity, level: picked.level, cards: 0, rune: picked.rune };
    const pPrimary = getGearStatBonus(fakeGear);
    const pSec = getGearSecondaryStatBonus(fakeGear);
    const pPrimaryStr =
      selSlotDef.statType === 'atk'
        ? `+${pPrimary} ${lang === 'tr' ? 'Hasar' : 'ATK'}`
        : selSlotDef.statType === 'hp'
          ? `+${pPrimary} ${lang === 'tr' ? 'Can' : 'HP'}`
          : selSlotDef.statType === 'armor'
            ? `+%${pPrimary} ${lang === 'tr' ? 'Zırh' : 'Armor'}`
            : `+${pPrimary} ${lang === 'tr' ? 'Top' : 'Balls'}`;
    const isAtkPrim = selSlotDef.statType === 'atk' || selSlotDef.statType === 'balls';
    const pSecStr = `+${pSec} ${isAtkPrim ? (lang === 'tr' ? 'Can' : 'HP') : 'ATK'}`;
    const pRuneStr = formatGearRune(picked.rune, lang);

    const req = getGearMergeRequiredCount(picked.rarity);
    const sameInBagCount = slotBag.filter((x) => x.rarity === picked.rarity).length;
    const eqCur = save.gear[picked.slot];
    const canMergeWithEquipped =
      req > 0 && eqCur && eqCur.equipped !== false && eqCur.rarity === picked.rarity && 1 + sameInBagCount >= req;
    const canMergeInBag = req > 0 && sameInBagCount >= req;

    bagDetail.innerHTML = `
      <div class="gear-bag-detail-head">
        <div class="gear-bag-detail-title">
          <strong style="color:${pMeta.color}">${pTitle}</strong>
          <span>${lang === 'tr' ? pMeta.nameTr : pMeta.nameEn} • Lv.${picked.level}</span>
        </div>
        <div class="gear-bag-detail-actions">
          <button type="button" class="gear-bag-btn gear-bag-btn--equip" id="bagPickedEquipBtn">${lang === 'tr' ? 'Kuşan' : 'Equip'}</button>
          ${canMergeInBag || canMergeWithEquipped ? `<button type="button" class="gear-bag-btn gear-bag-btn--merge" id="bagPickedMergeBtn">${lang === 'tr' ? `Birleştir (${req}×)` : `Merge (${req}×)`}</button>` : ''}
        </div>
      </div>
      <div class="gear-bag-detail-stats">
        <span class="gear-bag-stat-chip">${pPrimaryStr}</span>
        <span class="gear-bag-stat-chip">${pSecStr}</span>
        <span class="gear-bag-stat-chip gear-bag-stat-chip--rune">✦ ${pRuneStr}</span>
      </div>
    `;

    bagDetail.querySelector<HTMLButtonElement>('#bagPickedEquipBtn')?.addEventListener('click', () => {
      if (engine.equipBagItem(picked.uid)) {
        selectedBagItemUid = null;
        renderGearScreen();
        showToast(lang === 'tr' ? `${selSlotDef.nameTr} kuşanıldı!` : `${selSlotDef.nameEn} equipped!`);
      }
    });

    bagDetail.querySelector<HTMLButtonElement>('#bagPickedMergeBtn')?.addEventListener('click', () => {
      const merged = canMergeWithEquipped
        ? engine.evolveGear(picked.slot)
        : engine.mergeBagPair(picked.uid);
      if (merged) {
        selectedBagItemUid = null;
        renderGearScreen();
        showToast(
          lang === 'tr'
            ? `${req}× ${selSlotDef.nameTr} birleştirilip yükseltildi!`
            : `${req}× ${selSlotDef.nameEn} merged to next tier!`,
        );
      }
    });
    return;
  }

  // Render Detail & Rune Inspector
  const selDef = GEAR_SLOTS.find((g) => g.slot === selectedGearSlot)!;
  const selItem = save.gear[selectedGearSlot];

  if (selItem.equipped === false) {
    const slotBagCount = bag.filter((x) => x.slot === selectedGearSlot).length;
    insp.innerHTML = `
      <div class="eq-empty-slot">
        <div class="eq-empty-ico">${gearIconSvg(selDef.slot, 'common', 'g-ico g-ico--lg')}</div>
        <div class="eq-empty-copy">
          <strong>${(lang === 'tr' ? selDef.nameTr : selDef.nameEn).toUpperCase()} • ${lang === 'tr' ? 'BOŞ YUVA' : 'EMPTY SLOT'}</strong>
          <span>${lang === 'tr' ? `Çantada ${slotBagCount} adet ${selDef.nameTr.toLowerCase()} var.` : `${slotBagCount} ${selDef.nameEn.toLowerCase()} in your bag.`}</span>
        </div>
        <button type="button" class="eq-action-btn eq-action-btn--green eq-empty-pick-btn">
          <span class="eq-btn-lbl">${lang === 'tr' ? 'ÇANTADAN SEÇ' : 'PICK FROM BAG'}</span>
        </button>
      </div>
    `;
    insp.querySelector<HTMLButtonElement>('.eq-empty-pick-btn')?.addEventListener('click', () => {
      gearSubtab = 'bag';
      renderGearScreen();
    });
    return;
  }

  const rMeta = RARITY_META[selItem.rarity];
  const curIdx = RARITY_ORDER.indexOf(selItem.rarity);
  const nextRarity = curIdx >= 0 && curIdx < RARITY_ORDER.length - 1 ? RARITY_ORDER[curIdx + 1] : null;
  const nextMeta = nextRarity ? RARITY_META[nextRarity] : null;

  const bonus = getGearStatBonus(selItem);
  const nextBonus = getGearStatBonus({ ...selItem, level: selItem.level + 1 });
  const nextTierBonus = nextRarity ? getGearStatBonus({ ...selItem, rarity: nextRarity }) : bonus;
  const cost = getGearUpgradeCost(selItem);
  const mergeReq = getGearMergeRequiredCount(selItem.rarity);
  const matchInBag = engine.getMatchingBagCount(selectedGearSlot, selItem.rarity);
  const ownedTotal = 1 + matchInBag;
  const canEvolve = mergeReq > 0 && (ownedTotal >= mergeReq || selItem.cards >= mergeReq) && nextRarity !== null;
  const mergeCountText = mergeReq > 0 ? `${Math.min(mergeReq, ownedTotal)}/${mergeReq}` : 'MAKS';
  const runeCost = getRuneRerollCost(selItem.rarity);
  const runeText = selItem.rune ? formatGearRune(selItem.rune, lang) : '—';

  const isAtkPrimary = selDef.statType === 'atk' || selDef.statType === 'balls';
  const primaryBarText =
    selDef.statType === 'armor'
      ? `+%${bonus} ➔ +%${nextBonus}`
      : `+${bonus} ➔ +${nextBonus}`;
  const primaryLabel =
    selDef.statType === 'atk'
      ? lang === 'tr' ? 'HASAR' : 'DAMAGE'
      : selDef.statType === 'hp'
        ? lang === 'tr' ? 'MAKS. CAN' : 'MAX HP'
        : selDef.statType === 'armor'
          ? lang === 'tr' ? 'ZIRH KORUMASI' : 'ARMOR'
          : lang === 'tr' ? 'BAŞLANGIÇ TOPU' : 'START BALLS';

  const secNow = getGearSecondaryStatBonus(selItem);
  const secNext = getGearSecondaryStatBonus({ ...selItem, level: selItem.level + 1 });
  const secIcon = isAtkPrimary ? 'heart' : 'sword';
  const secUnit = isAtkPrimary ? (lang === 'tr' ? 'CAN' : 'HP') : (lang === 'tr' ? 'ATK' : 'ATK');
  const barFillPct = Math.min(94, 42 + (curIdx + 1) * 10);

  const tierTitleObj = GEAR_TIER_TITLES[selDef.slot][selItem.rarity];
  const tierCustomTitle = lang === 'tr' ? tierTitleObj.tr : tierTitleObj.en;
  const perk = getGearRarityPerk(selDef.slot, selItem.rarity, lang);
  const starsStr = '★'.repeat(rMeta.stars);
  const nextTierJumpHtml = nextMeta
    ? `<span class="eq-tier-jump">${lang === 'tr' ? `${nextMeta.nameTr.toUpperCase()}:` : `${nextMeta.nameEn.toUpperCase()}:`} <strong>+${nextTierBonus}</strong></span>`
    : `<span class="eq-tier-jump eq-tier-jump--max">${lang === 'tr' ? '★ MAKS (9.5x)' : '★ MAX (9.5x)'}</span>`;

  insp.innerHTML = `
    <div class="eq-card-left">
      <div class="eq-showcase-box" data-rarity="${selItem.rarity}" style="--gear-color:${rMeta.color}">
        <span class="eq-showcase-title">${(uniqueName(selItem.unique, save.selectedHero, lang === 'tr') ?? (lang === 'tr' ? selDef.nameTr : selDef.nameEn)).toLocaleUpperCase(lang === 'tr' ? 'tr-TR' : 'en-US')} • Lv.${selItem.level}</span>
        <span class="eq-showcase-stars">${starsStr} <em>${rMeta.powerMultLabel}</em></span>
        <span class="eq-showcase-art">${gearIconSvg(selDef.slot, selItem.rarity, 'g-ico g-ico--xl')}</span>
        <div class="eq-showcase-tiers">
          <span class="eq-tier-cur">${(lang === 'tr' ? rMeta.nameTr : rMeta.nameEn).toUpperCase()}</span>
          ${nextMeta ? `<span class="eq-tier-next">➔ ${(lang === 'tr' ? nextMeta.nameTr : nextMeta.nameEn).toUpperCase()}</span>` : ''}
        </div>
      </div>
      <div class="eq-left-footer">
        <span class="eq-merge-pill${canEvolve ? ' is-ready' : ''}">${mergeCountText}</span>
        <button type="button" class="eq-unequip-btn" id="gearUnequipBtn">${lang === 'tr' ? 'Çıkar' : 'Remove'}</button>
      </div>
    </div>

    <div class="eq-stats-well">
      <div class="eq-unique-title-row">
        <strong class="eq-unique-name" style="color:${rMeta.color}">${tierCustomTitle}</strong>
      </div>
      <div class="eq-dmg-track">
        <div class="eq-dmg-fill" style="width:${barFillPct}%"></div>
        <span class="eq-dmg-text">${primaryBarText}</span>
      </div>
      <div class="eq-dmg-subrow">
        <span class="eq-dmg-caption">${primaryLabel}</span>
        ${nextTierJumpHtml}
      </div>
      <div class="eq-hp-row">
        ${iconSvg(secIcon, 'g-ico g-ico--xs')}
        <span class="eq-hp-now">+${secNow}</span>
        <span class="eq-hp-arrow">➔</span>
        <span class="eq-hp-next">+${secNext}</span>
        <span class="eq-hp-unit">${secUnit}</span>
      </div>
      ${uniqueBoxHtml(selItem.unique, lang === 'tr')}
      <div class="eq-rune-box">
        <span class="eq-rune-tag">${lang === 'tr' ? '✦ RÜN' : '✦ RUNE'}</span>
        <strong class="eq-rune-val">${runeText}</strong>
      </div>
      <div class="eq-perk-banner eq-perk-banner--${selItem.rarity}">
        <span>${perk.badge}</span>
      </div>
    </div>
  `;

  insp.querySelector<HTMLButtonElement>('#gearUnequipBtn')?.addEventListener('click', () => {
    if (engine.unequipGear(selectedGearSlot)) {
      renderGearScreen();
      showToast(lang === 'tr' ? `${selDef.nameTr} çıkarılıp çantaya kondu.` : `${selDef.nameEn} moved to bag.`);
    }
  });

  const actions = document.createElement('div');
  actions.className = 'eq-actions-grid';

  // 1. Top-Left Green Button: YÜKSELT (Cost)
  const upBtn = document.createElement('button');
  upBtn.type = 'button';
  upBtn.className = 'eq-action-btn eq-action-btn--green';
  upBtn.disabled = save.gold < cost;
  upBtn.innerHTML = `
    <span class="eq-btn-ico">${iconSvg('coin', 'g-ico g-ico--sm')}</span>
    <span class="eq-btn-lbl">${lang === 'tr' ? 'YÜKSELT' : 'UPGRADE'}</span>
    <span class="eq-btn-sub">(${formatCompactNum(cost)})</span>
  `;
  upBtn.addEventListener('click', () => {
    if (engine.upgradeGear(selectedGearSlot)) renderGearScreen();
  });
  actions.appendChild(upBtn);

  // 2. Top-Right Pink/Magenta Button: BÜYÜ: NADİR (Gems)
  const enchBtn = document.createElement('button');
  enchBtn.type = 'button';
  enchBtn.className = 'eq-action-btn eq-action-btn--pink';
  if (nextMeta) {
    enchBtn.disabled = save.gems < nextMeta.enchantGems;
    const nextTierUpper = (lang === 'tr' ? nextMeta.nameTr : nextMeta.nameEn).toUpperCase();
    enchBtn.innerHTML = `
      <span class="eq-btn-ico">${iconSvg('gem', 'g-ico g-ico--sm')}</span>
      <span class="eq-btn-lbl">${lang === 'tr' ? `BÜYÜ: ${nextTierUpper}` : `ENCHANT: ${nextTierUpper}`}</span>
      <span class="eq-btn-sub">(${nextMeta.enchantGems})</span>
    `;
    enchBtn.addEventListener('click', () => {
      if (engine.enchantGear(selectedGearSlot)) {
        renderGearScreen();
        showToast(
          lang === 'tr'
            ? `${selDef.nameTr} → ${nextMeta.nameTr} büyüsü basıldı!`
            : `${selDef.nameEn} enchanted to ${nextMeta.nameEn}!`,
        );
      }
    });
  } else {
    enchBtn.disabled = true;
    enchBtn.innerHTML = `
      <span class="eq-btn-ico">${iconSvg('gem', 'g-ico g-ico--sm')}</span>
      <span class="eq-btn-lbl">${lang === 'tr' ? 'MAKS. SEVİYE' : 'MAX TIER'}</span>
      <span class="eq-btn-sub">(★)</span>
    `;
  }
  actions.appendChild(enchBtn);

  // S-Gear imbue (legendary / mythic only)
  {
    const selGear = save.gear[selectedGearSlot];
    if (canSImbue(selGear)) {
      const perk = getSPerk(selGear?.sPerk);
      const sBtn = document.createElement('button');
      sBtn.type = 'button';
      sBtn.className = 'eq-action-btn eq-action-btn--s';
      sBtn.disabled = (save.sStones ?? 0) < S_STONE_COST;
      sBtn.innerHTML = `
        <span class="eq-btn-ico s-ico">S</span>
        <span class="eq-btn-lbl">${perk ? (lang === 'tr' ? 'S-EFSUN YENİLE' : 'RE-IMBUE S') : lang === 'tr' ? 'S-EFSUN' : 'S-IMBUE'}</span>
        <span class="eq-btn-sub">(${S_STONE_COST} ${lang === 'tr' ? 'S-Taşı' : 'S-Stone'} · ${save.sStones ?? 0})</span>
      `;
      sBtn.addEventListener('click', () => {
        if (engine.sImbueGear(selectedGearSlot)) {
          const np = getSPerk(engine.getSave().gear[selectedGearSlot]?.sPerk);
          showToast(np ? (lang === 'tr' ? `S-Efsun: ${np.tr}` : `S-Imbue: ${np.en}`) : 'S!');
          renderGearScreen();
        }
      });
      actions.appendChild(sBtn);
      if (perk) {
        const tag = document.createElement('div');
        tag.className = 'eq-sperk';
        tag.innerHTML = `<b>S</b> ${lang === 'tr' ? perk.tr : perk.en}`;
        insp.appendChild(tag);
      }
    }
  }

  // 3. Bottom-Left Orange Button: BİRLEŞTİR (Anvil — merges with duplicates in Bag!)
  const evoBtn = document.createElement('button');
  evoBtn.type = 'button';
  evoBtn.className = 'eq-action-btn eq-action-btn--orange';
  evoBtn.disabled = !canEvolve;
  evoBtn.innerHTML = `
    <span class="eq-btn-ico">${iconSvg('anvil', 'g-ico g-ico--sm')}</span>
    <span class="eq-btn-lbl">${lang === 'tr' ? 'BİRLEŞTİR' : 'MERGE'}</span>
    <span class="eq-btn-sub">(${mergeCountText})</span>
  `;
  evoBtn.addEventListener('click', () => {
    if (engine.evolveGear(selectedGearSlot)) {
      renderGearScreen();
      showToast(
        lang === 'tr'
          ? `${mergeReq}× ${selDef.nameTr} birleştirilip yükseltildi!`
          : `${mergeReq}× ${selDef.nameEn} merged!`,
      );
    }
  });
  actions.appendChild(evoBtn);

  // 4. Bottom-Right Cyan/Gold Button: RÜN DEĞİŞTİR (Gold Stat Reroll!)
  const rerollRuneBtn = document.createElement('button');
  rerollRuneBtn.type = 'button';
  rerollRuneBtn.className = 'eq-action-btn eq-action-btn--rune';
  rerollRuneBtn.disabled = save.gold < runeCost;
  rerollRuneBtn.innerHTML = `
    <span class="eq-btn-ico">${iconSvg('coin', 'g-ico g-ico--sm')}</span>
    <span class="eq-btn-lbl">${lang === 'tr' ? 'RÜN DEĞİŞ' : 'REROLL'}</span>
    <span class="eq-btn-sub">(${formatCompactNum(runeCost)})</span>
  `;
  rerollRuneBtn.addEventListener('click', () => {
    const rolled = engine.rerollGearRune(selectedGearSlot);
    if (rolled) {
      renderGearScreen();
      showToast(
        lang === 'tr'
          ? `Yeni Rün: ${formatGearRune(rolled, lang)}!`
          : `New Rune: ${formatGearRune(rolled, lang)}!`,
      );
    }
  });
  actions.appendChild(rerollRuneBtn);

  insp.appendChild(actions);
}

/** Only touch the DOM when the text actually changed (avoids layout thrash at 10 Hz). */
function setTextIfChanged(el: HTMLElement, value: string): void {
  if (el.textContent !== value) el.textContent = value;
}

let musicChapter = 1;
let weaponClassHero = '';
/** Weapon slot name + art follow the selected hero (Silah / Oklar / Mana Kristali). */
function applyWeaponClass(heroId: string): void {
  if (heroId === weaponClassHero) return;
  weaponClassHero = heroId;
  const cls = weaponClassOf(heroId);
  const w = GEAR_SLOTS.find((g) => g.slot === 'weapon');
  if (w) {
    w.nameTr = WEAPON_SLOT_NAMES[cls][0];
    w.nameEn = WEAPON_SLOT_NAMES[cls][1];
  }
  setWeaponArt(weaponArtPrefix(cls));
}

/** First time a creature trait icon shows up, explain what it means. */
let bhSeen: string[] | null = null;
function maybeExplainBehaviours(hud: HudSnapshot): void {
  if (hud.phase !== 'combat') return;
  if (!bhSeen) {
    try {
      bhSeen = JSON.parse(localStorage.getItem('kk_bh_seen') || '[]') as string[];
    } catch {
      bhSeen = [];
    }
  }
  const fresh = engine.getVisibleBehaviours().filter((b) => !bhSeen!.includes(b));
  if (!fresh.length || document.querySelector('.bh-card')) return;
  const tr = engine.getSave().lang !== 'en';
  bhSeen.push(...fresh);
  try {
    localStorage.setItem('kk_bh_seen', JSON.stringify(bhSeen));
  } catch {
    /* ignore */
  }
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'lore-card bh-card';
  card.innerHTML = `<span class="lore-card-tag">${tr ? '✦ DÜŞMANIN ALTINDAKİ SİMGELER' : '✦ ICONS UNDER THE ENEMY'}</span>${fresh
    .map((b) => {
      const info = BEHAVIOUR_INFO[b as keyof typeof BEHAVIOUR_INFO];
      return info ? `<span class="bh-line"><i style="background:${info.color}">${info.glyph}</i>${tr ? info.tr : info.en}</span>` : '';
    })
    .join('')}`;
  card.addEventListener('click', () => card.remove());
  document.getElementById('battleScreen')?.appendChild(card);
  window.setTimeout(() => card.classList.add('is-out'), 6500);
  window.setTimeout(() => card.remove(), 7100);
}

function syncHud(hud: HudSnapshot): void {
  applyWeaponClass(engine.getSave().selectedHero);
  if (appMode === 'battle') maybeExplainBehaviours(hud);
  if (appMode === 'battle') maybeShowLoreMemory(hud);
  musicChapter = hud.chapter;
  lastHud = hud;
  const t = getText(hud.lang);
  syncStaticText(hud.lang);

  if (appMode === 'lobby') {
    refreshLobbyHeaderBadges();
    if (questsDialog.open) renderQuestsScreen();
    return;
  }

  const chapterInfo = CHAPTERS[(hud.chapter - 1) % CHAPTERS.length];
  const stageCode = `S${chapterInfo.season} B${chapterInfo.seasonChapter}-${hud.stage}`;
  setTextIfChanged(chapterPill, hud.lang === 'tr'
      ? `S${chapterInfo.season} B${chapterInfo.seasonChapter} • ${chapterInfo.nameTr}`
      : `S${chapterInfo.season} C${chapterInfo.seasonChapter} • ${chapterInfo.nameEn}`);
  const brand = hud.lang === 'tr' ? 'KUPA KRALLIĞI' : 'CUP KINGDOM';
  if (document.title !== `${brand} — ${stageCode}`) document.title = `${brand} — ${stageCode}`;

  // 1:1 Cup Heroes Battle Top HUD
  setTextIfChanged(battleBallValue, String(hud.cupBalls));
  setTextIfChanged(battleStarValue, String(hud.gems));
  battleStarPill.hidden = true;
  waveHeaderBox.hidden = hud.phase === 'pour' || hud.phase === 'intro_story';

  // Live Interactive Princess & Boss Kidnapping Cutscene!
  if (hud.phase === 'intro_story') {
    storySkipBtn.hidden = false;
    setTextIfChanged($('storySkipBtnLabel'), hud.lang === 'tr' ? 'Geç' : 'Skip');
    const key = `${hud.chapter}|${hud.introBeat}|${hud.lang}`;
    if (key !== lastIntroRenderKey) {
      lastIntroRenderKey = key;
      const introBeats = getChapterStory(hud.chapter).intro;
      const beat = introBeats[hud.introBeat];
      if (beat) {
        const isLast = hud.introBeat >= introBeats.length - 1;
        renderStoryCard(
          beat,
          isLast ? (hud.lang === 'tr' ? 'Savaşa Başla ▶' : 'Fight ▶') : hud.lang === 'tr' ? 'Devam ▶' : 'Next ▶',
        );
      }
    }
  } else {
    storySkipBtn.hidden = true;
    if (lastIntroRenderKey !== '') {
      lastIntroRenderKey = '';
      storyDialogue.hidden = true;
    }
  }

  const displayWave = hud.phase === 'shop' ? Math.min(hud.maxStages, hud.stage + 1) : hud.stage;
  {
    const tr = hud.lang === 'tr';
    let label = tr ? `DALGA ${displayWave}/${hud.maxStages}` : `WAVE ${displayWave}/${hud.maxStages}`;
    if (hud.gameMode === 'endless') label = tr ? `DALGA ${displayWave}` : `WAVE ${displayWave}`;
    else if (hud.gameMode === 'rush') label = tr ? `AŞAMA ${Math.ceil(displayWave / 5)} · ${((displayWave - 1) % 5) + 1}/5` : `STAGE ${Math.ceil(displayWave / 5)} · ${((displayWave - 1) % 5) + 1}/5`;
    else if (hud.gameMode === 'arena') label = tr ? `TUR ${displayWave}/3` : `ROUND ${displayWave}/3`;
    else if (hud.modeLabel) label = hud.modeLabel;
    if (hud.subWaveTotal && hud.subWaveTotal > 1 && hud.phase !== 'shop') label += ` · ${hud.subWave ?? 1}/2`;
    setTextIfChanged(stagePill, label);
  }
  const towerFloor = hud.gameMode === 'tower' && hud.modeLabel ? Number((hud.modeLabel.match(/\d+/) ?? ['0'])[0]) : 0;
  const pct = hud.gameMode === 'worldboss' ? 100 : towerFloor ? Math.max(8, Math.round((towerFloor / TOWER_MAX_FLOOR) * 100)) : Math.max(8, Math.min(100, Math.round((displayWave / hud.maxStages) * 100)));
  waveProgressFill.style.width = `${pct}%`;
  wavePointer.style.left = `${pct}%`;
  renderWaveSegments(hud, displayWave);
  tutorialTick(hud);

  setTextIfChanged(battleGoldValue, formatCompactNum(hud.gold));
  setTextIfChanged(battleGoldHud, formatCompactNum(hud.gold));
  if (hud.gameMode && hud.gameMode !== 'chapters') {
    const mi = MODE_LIST.find((m) => m.id === hud.gameMode);
    setTextIfChanged(battleChapterLabel, mi ? (hud.lang === 'tr' ? mi.tr : mi.en) : '');
  } else setTextIfChanged(battleChapterLabel, hud.lang === 'tr'
      ? `${chapterInfo.nameTr} • ${chapterInfo.season}-${chapterInfo.seasonChapter}`
      : `${chapterInfo.nameEn} • ${chapterInfo.season}-${chapterInfo.seasonChapter}`);
  waveHeaderBox.classList.toggle('is-boss', hud.stage === hud.maxStages || hud.stage === Math.ceil(hud.maxStages / 2));
  setTextIfChanged(speedBtn, `x${hud.speedMultiplier} ▶▶`);
  speedBtn.classList.toggle('is-on', hud.speedMultiplier >= 2);

  if (hud.boss && (hud.phase === 'combat' || hud.phase === 'walk')) {
    bossBanner.hidden = false;
    setTextIfChanged(bossNameText, hud.lang === 'tr' ? hud.boss.nameTr : hud.boss.nameEn);
    setTextIfChanged(bossHpText, `${hud.boss.hp}/${hud.boss.maxHp}`);
    bossFill.style.inlineSize = `${Math.max(2, (hud.boss.hp / hud.boss.maxHp) * 100)}%`;
    const bossWarnKey = `${hud.chapter}-${hud.stage}`;
    // Princess warning names the chapter's guardian, so only play it for the final-wave boss
    // (wave 5 is the Troll King mini-boss).
    if (bossWarnKey !== lastBossWarnKey && (hud.stage === hud.maxStages || hud.stage === Math.ceil(hud.maxStages / 2)) && isStoryChapterRun()) {
      lastBossWarnKey = bossWarnKey;
      const isFinal = hud.stage === hud.maxStages;
      storyBoss = pickBoss(hud.chapter, isFinal);
      const banter = bossBanter(hud.chapter, hud.stage, engine.getSave().selectedHero, hud.boss.nameTr, hud.boss.nameEn);
      playStorySequence(isFinal ? [getChapterStory(hud.chapter).bossWarn, ...banter] : banter);
    }
  } else {
    bossBanner.hidden = true;
  }

  // Per-chapter opening exchange (season openers already have the full cutscene)
  if (hud.phase === 'walk' && hud.stage === 1 && (hud.chapter - 1) % 15 !== 0 && isStoryChapterRun()) {
    const openKey = `${hud.chapter}`;
    if (openKey !== lastOpeningKey) {
      lastOpeningKey = openKey;
      playStorySequence(chapterOpening(hud.chapter));
    }
  }

  const showDeckToggle = hud.phase === 'walk' || hud.phase === 'combat';
  liveSkillsBtn.hidden = !showDeckToggle || deckDrawerOpen;
  const relicCount = engine.getRunRelics().length;
  relicBagBtn.hidden = !(showDeckToggle || hud.phase === 'shop') || deckDrawerOpen || relicCount === 0;
  const rbc = document.getElementById('relicBagCount');
  if (rbc) rbc.textContent = String(relicCount);
  if (!showDeckToggle && deckDrawerOpen) setDeckDrawerOpen(false);
  if (showDeckToggle) renderLiveSkillsStrip(hud);

  const showStatStrip = (hud.phase === 'walk' || hud.phase === 'combat') && !deckDrawerOpen;
  if (hud.bestChapter >= 5 && hud.phase === 'walk' && hud.stage === 1) {
    maybePromptUsernameForChapter5();
  }
  battleStatStrip.hidden = !showStatStrip;
  if (showStatStrip) {
    const hpNow = Math.max(0, Math.ceil(hud.heroHp));
    const hpMax = Math.max(1, Math.ceil(hud.heroMaxHp));
    const hpPct = Math.max(0, Math.min(100, (hpNow / hpMax) * 100));
    setTextIfChanged(bsHpChip, `${hpNow} / ${hpMax}`);
    bsHpFill.style.width = `${hpPct}%`;
    battleStatStrip.classList.toggle('is-low', hpPct <= 30);
    battleStatStrip.classList.toggle('is-combat', hud.phase === 'combat');
    setTextIfChanged(bsAtkChip, formatCompactNum(Math.round(hud.heroAtk * hud.build.atkMult)));
    setTextIfChanged(bsArmChip, `%${Math.round(hud.heroArmorPct * 100)}`);
    setTextIfChanged(bsCritChip, `%${Math.round(hud.build.critChance * 100)}`);
    const skillEntries = Object.entries(hud.pickedSkills);
    const skillKey = skillEntries.map(([k, v]) => `${k}:${v}`).join(',');
    if (skillKey !== lastBsSkillKey) {
      lastBsSkillKey = skillKey;
      const maxShown = 7;
      bsSkillRow.innerHTML =
        skillEntries
          .slice(0, maxShown)
          .map(([id, count]) => {
            const def = SKILL_CARDS.find((c) => c.id === id);
            const rarity = def?.rarity ?? 'rare';
            return `<span class="bs-skill bs-skill--${rarity}">${getSkillCardArtSvg(id)}${
              count > 1 ? `<i>${count}</i>` : ''
            }</span>`;
          })
          .join('') +
        (skillEntries.length > maxShown ? `<span class="bs-skill bs-skill--more">+${skillEntries.length - maxShown}</span>` : '');
      bsSkillRow.hidden = skillEntries.length === 0;
    }
  }

  // Combat pad: SAVUN on the hero's side, VUR on the enemy's side (old bottom bar stays hidden)
  const showStrikeBar = hud.phase === 'combat' && !deckDrawerOpen;
  combatStrikeBar.hidden = true;
  combatPad.hidden = !showStrikeBar;
  if (showStrikeBar) {
    const isTr = hud.lang === 'tr';
    const atkOn = hud.waitingForStrike;
    const defOn = !hud.autoBattle && hud.combatTurn === 'enemy';
    padAtk.classList.toggle('is-on', atkOn);
    padDef.classList.toggle('is-on', defOn);
    combatPad.classList.toggle('is-auto', hud.autoBattle);
    setTextIfChanged(padAtkLbl, hud.autoBattle ? (isTr ? 'OTO' : 'AUTO') : atkOn ? (isTr ? 'VUR!' : 'STRIKE!') : isTr ? 'BEKLE' : 'WAIT');
    setTextIfChanged(padDefLbl, hud.autoBattle ? (isTr ? 'OTO' : 'AUTO') : isTr ? 'SAVUN' : 'BLOCK');
    ensurePadLoop();
  }
  if (showStrikeBar) {
    const isTr = hud.lang === 'tr';
    const ready = hud.waitingForStrike;
    strikeTimingWrap.classList.toggle('is-dim', !ready);
    const canParry = !ready && !hud.autoBattle && hud.combatTurn === 'enemy';
    strikeBtn.disabled = !ready && !canParry;
    strikeBtn.classList.toggle('is-ready', ready);
    strikeBtn.classList.toggle('is-parry', canParry);
    setTextIfChanged(strikeBtnLabel, ready
      ? isTr
        ? 'VUR!'
        : 'STRIKE!'
      : canParry
        ? isTr
          ? 'SAVUŞTUR!'
          : 'PARRY!'
      : hud.autoBattle
        ? isTr
          ? 'OTO SAVAŞ'
          : 'AUTO BATTLE'
        : hud.combatTurn === 'enemy'
          ? isTr
            ? 'DÜŞMAN SIRASI'
            : 'ENEMY TURN'
          : isTr
            ? 'SALDIRIYOR...'
            : 'STRIKING...');
    setTextIfChanged(autoBattleBtn, hud.autoBattle ? (isTr ? 'OTO: AÇIK' : 'AUTO: ON') : isTr ? 'OTO' : 'AUTO');
    autoBattleBtn.classList.toggle('is-on', hud.autoBattle);
    autoBattleBtn.setAttribute('aria-pressed', String(hud.autoBattle));
    if (ready) ensureStrikeCursorLoop();
    const se = Math.max(0, Math.min(100, hud.superEnergy ?? 0));
    const full = se >= 100;
    superFill.style.height = `${se}%`;
    superBtn.disabled = !full;
    superBtn.classList.toggle('is-ready', full);
    const uqId = engine.getEquippedUnique();
    const uqDef = uqId ? UNIQUES[uqId] : null;
    setTextIfChanged(superLbl, full ? (uqDef ? `★ ${isTr ? 'ULTİ!' : 'ULT!'}` : isTr ? '⚡ SÜPER!' : '⚡ SUPER!') : `${uqDef ? '★' : '⚡'} ${se}%`);
    superBtn.style.setProperty('--uq', uqDef?.color ?? '');
    superBtn.classList.toggle('is-unique', !!uqDef);
  }

  if (hud.phase === 'pour') {
    storyDialogue.hidden = true;
  }

  if (hud.phase === 'shop') {
    shopOverlay.hidden = false;
    const anyBought = hud.shopOffers.some((o) => o.bought);
    const pickedSig = Object.entries(hud.pickedSkills)
      .map(([k, v]) => `${k}:${v}`)
      .join(',');
    const shopKey = `${hud.lang}|${hud.chapter}-${hud.stage}|${hud.cupBalls}|${hud.rerollCost}|${anyBought ? 1 : 0}|${pickedSig}|${hud.shopOffers
      .map((o) => `${o.offerId}:${o.bought ? 1 : 0}:${o.cost}`)
      .join(',')}`;
    if (shopKey !== lastShopKey) {
      lastShopKey = shopKey;
      setTextIfChanged(rerollCostText, String(hud.rerollCost));
      rerollBtn.disabled = anyBought || hud.cupBalls < hud.rerollCost;
      getAllBtn.disabled = anyBought;
      getAllBtn.hidden = !hud.getAllOffered;
      setTextIfChanged(nextWaveBtn, hud.lang === 'tr' ? (anyBought ? 'DEVAM ▶' : 'GEÇ ▶') : anyBought ? 'NEXT ▶' : 'SKIP ▶');
      renderShopCards(hud);
    }
  } else {
    shopOverlay.hidden = true;
    lastShopKey = '';
  }

  if ((hud.phase === 'chapter_clear' || hud.phase === 'defeat') && hud.gameMode && hud.gameMode !== 'chapters') {
    if (lastResultPhase !== hud.phase) {
      lastResultPhase = hud.phase;
      showModeResult();
    }
  } else if ((hud.phase === 'chapter_clear' || hud.phase === 'defeat') && hud.runSummary) {
    if (lastResultPhase !== hud.phase) {
      lastResultPhase = hud.phase;
      if (hud.phase === 'chapter_clear') {
        const vBeat = getChapterStory(hud.chapter).victory;
        renderZoomedPortrait(ccPortraitCanvas, 'princess', hud.heroId);
        setTextIfChanged(ccVictoryQuote, `“${hud.lang === 'tr' ? vBeat.textTr : vBeat.textEn}”`);
        setTextIfChanged(ccGemsReward, `+${formatCompactNum(hud.runSummary.gemsEarned)}`);
        setTextIfChanged(ccGoldReward, `+${formatCompactNum(hud.runSummary.goldEarned)}`);
        const ccGearEl = $('ccGearDropReward');
        const gDrop = hud.runSummary.gearDropWon;
        if (gDrop) {
          const slotDef = GEAR_SLOTS.find((g) => g.slot === gDrop.slot)!;
          const rMeta = RARITY_META[gDrop.rarity];
          ccGearEl.style.setProperty('--drop-color', rMeta.color);
          ccGearEl.innerHTML = `
            <span class="cc-drop-icon">${iconSvg(slotDef.icon, 'g-ico g-ico--md')}</span>
            <div class="cc-drop-text">
              <div class="cc-drop-row">
                <strong>${hud.lang === 'tr' ? slotDef.nameTr : slotDef.nameEn}</strong>
                <span class="cc-drop-rarity" style="background:${rMeta.color}">${hud.lang === 'tr' ? rMeta.nameTr : rMeta.nameEn}</span>
              </div>
              <span class="cc-drop-sub">${
                gDrop.autoUpgraded
                  ? hud.lang === 'tr'
                    ? 'Daha yüksek nadirlik otomatik kuşanıldı!'
                    : 'Higher rarity auto-equipped!'
                  : hud.lang === 'tr'
                    ? '+1 Kopya • 2 aynı parça birleşince üst büyü açılır!'
                    : '+1 Copy • Merge 2 matching items to upgrade tier!'
              }</span>
            </div>
          `;
          ccGearEl.hidden = false;
        } else {
          ccGearEl.hidden = true;
        }
        const ccCardEl = $('ccCardReward');
        const won = hud.runSummary.heroCardWon;
        const wonDef = won ? HERO_CARD_MAP[won.cardId] : null;
        if (won && wonDef) {
          const kindTxt =
            wonDef.kind === 'skill'
              ? hud.lang === 'tr'
                ? 'YETENEK KARTI'
                : 'SKILL CARD'
              : hud.lang === 'tr'
                ? 'STAT KARTI'
                : 'STAT CARD';
          ccCardEl.innerHTML = `
            <span class="cc-card-badge cc-card-badge--${wonDef.kind}">${kindTxt}</span>
            <div class="cc-card-main">
              ${iconSvg(wonDef.icon, 'g-ico g-ico--sm')}
              <strong>${hud.lang === 'tr' ? wonDef.nameTr : wonDef.nameEn}</strong>
              <span class="cc-card-lv">Lv.${won.newLevel}</span>
            </div>
            <span class="cc-card-desc">${hud.lang === 'tr' ? wonDef.descTr(won.newLevel) : wonDef.descEn(won.newLevel)}</span>
          `;
          ccCardEl.hidden = false;
        } else {
          ccCardEl.hidden = true;
        }
        chapterCompleteOverlay.hidden = false;
      } else {
        setTextIfChanged($('resultTitle'), hud.lang === 'tr' ? 'YENİLDİN!' : 'DEFEATED!');
        setTextIfChanged($('resultWavePill'), hud.lang === 'tr'
            ? `BÖLÜM ${hud.chapter} • DALGA ${hud.stage}/${hud.maxStages}`
            : `CHAPTER ${hud.chapter} • WAVE ${hud.stage}/${hud.maxStages}`);
        setTextIfChanged($('resultSub'), t.defeatSub);
        $('resultGoldBox').innerHTML = `${iconSvg('coin', 'g-ico')} <div class="drt-meta"><span class="drt-lbl">${hud.lang === 'tr' ? 'ALTIN' : 'GOLD'}</span><strong>+${formatCompactNum(hud.runSummary.goldEarned)}</strong></div>`;
        $('resultGemsBox').innerHTML = `${iconSvg('gem', 'g-ico')} <div class="drt-meta"><span class="drt-lbl">${hud.lang === 'tr' ? 'ELMAS' : 'GEMS'}</span><strong>+${formatCompactNum(hud.runSummary.gemsEarned)}</strong></div>`;
        setTextIfChanged(resultPrimaryBtn, hud.lang === 'tr' ? 'TEKRAR DENE' : 'TRY AGAIN');
        const revivesLeft = hud.runSummary.revivesLeft ?? (hud.runSummary.canRevive ? 1 : 0);
        setTextIfChanged($('resultReviveLabel'), hud.lang === 'tr'
            ? `REKLAMLA DEVAM ET (${revivesLeft} Hak)`
            : `REVIVE WITH AD (${revivesLeft} Left)`);
        setTextIfChanged($('resultReviveAdTag'), hud.lang === 'tr' ? 'REKLAM' : 'AD');
        setTextIfChanged($('resultReviveHint'), hud.lang === 'tr' ? 'Tam can + 15 Top ile kaldığın dalgadan devam et' : 'Full HP + 15 Balls from this wave');
        resultReviveBtn.hidden = !hud.runSummary.canRevive;
        resultReviveBtn.disabled = !hud.runSummary.canRevive;
        {
          let gb = document.getElementById('resultGemReviveBtn') as HTMLButtonElement | null;
          if (!gb) {
            gb = document.createElement('button');
            gb.type = 'button';
            gb.id = 'resultGemReviveBtn';
            gb.className = 'btn-3d gem-revive-btn';
            resultReviveBtn.insertAdjacentElement('afterend', gb);
            gb.addEventListener('click', () => {
              const lang2 = engine.getSave().lang;
              if (engine.getSave().gems < GEM_REVIVE_COST) {
                showToast(lang2 === 'tr' ? 'Yeterli elmas yok!' : 'Not enough gems!');
                return;
              }
              void closeTopLayer(resultDialog).then(() => {
                lastResultPhase = null;
                if (engine.reviveWithGems(GEM_REVIVE_COST)) showToast(lang2 === 'tr' ? 'Elmasla dirildin!' : 'Revived with gems!');
              });
            });
          }
          gb.hidden = hud.phase !== 'defeat' || !hud.runSummary.canRevive;
          gb.innerHTML = `${iconSvg('gem', 'g-ico g-ico--sm')} <span>${hud.lang === 'tr' ? `${GEM_REVIVE_COST} ELMASLA DİRİL` : `REVIVE FOR ${GEM_REVIVE_COST}`}</span>`;
        }
        openTopLayer(resultDialog);
      }
    }
  } else {
    lastResultPhase = null;
    chapterCompleteOverlay.hidden = true;
  }

  const save = engine.getSave();
  soundToggleBtn.setAttribute('aria-pressed', String(save.soundEnabled));
  setTextIfChanged(soundToggleBtn, save.soundEnabled ? t.on : t.off);
  hapticsToggleBtn.setAttribute('aria-pressed', String(save.hapticsEnabled));
  setTextIfChanged(hapticsToggleBtn, save.hapticsEnabled ? t.on : t.off);

  if (skillsDialog.open) renderSkillsSheet(hud);
}

/** 1:1 Authentic Cup Heroes 3-Card Shop (Pick 1 card normally, OR Watch Rewarded Ad for ALL 3!) */
function renderShopCards(hud: HudSnapshot): void {
  const t = getText(hud.lang);
  const anyBought = hud.shopOffers.some((o) => o.bought);
  shopCardsList.innerHTML = '';

  for (const offer of hud.shopOffers) {
    const col = document.createElement('div');
    col.className = 'ch-card-col';

    const canPick = !anyBought && !offer.bought && hud.cupBalls >= offer.cost;
    const currentStars = Math.min(5, hud.pickedSkills[offer.def.id] ?? 0);
    const starsHtml = Array.from({ length: 5 }, (_, idx) => {
      if (idx < currentStars) {
        return `<span class="ch-star is-filled${offer.bought && idx === currentStars - 1 ? ' is-just-earned' : ''}">★</span>`;
      }
      if (!offer.bought && !anyBought && idx === currentStars) {
        return `<span class="ch-star is-next">★</span>`;
      }
      return `<span class="ch-star is-empty">★</span>`;
    }).join('');

    const lvBadgeText = offer.bought
      ? `★${currentStars}/5`
      : currentStars === 0
        ? hud.lang === 'tr'
          ? 'YENİ → ★1'
          : 'NEW → ★1'
        : `★${currentStars} → ★${Math.min(5, currentStars + 1)}`;

    const heroSpecificDef = offer.def.heroOnly ? HEROES[offer.def.heroOnly] : null;
    const specialTagHtml = heroSpecificDef
      ? `<span class="ch-card-spec-tag ch-card-spec-tag--hero" style="--spec-color:${heroSpecificDef.accentColor}">★ ${(hud.lang === 'tr' ? heroSpecificDef.nameTr : heroSpecificDef.nameEn).toLocaleUpperCase(hud.lang === 'tr' ? 'tr-TR' : 'en-US')} ÖZEL</span>`
      : offer.def.classOnly === 'melee'
        ? `<span class="ch-card-spec-tag ch-card-spec-tag--melee">⚔ ${hud.lang === 'tr' ? 'YAKINCI ÖZEL' : 'MELEE ONLY'}</span>`
        : offer.def.classOnly === 'ranged'
          ? `<span class="ch-card-spec-tag ch-card-spec-tag--ranged">🏹 ${hud.lang === 'tr' ? 'MENZİLLİ ÖZEL' : 'RANGED ONLY'}</span>`
          : '';

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `ch-skill-card ch-skill-card--${offer.def.rarity}${offer.def.heroOnly ? ' is-hero-signature' : offer.def.classOnly ? ' is-class-special' : ''}${offer.bought ? ' is-picked' : anyBought ? ' is-bought' : ''}`;
    card.disabled = !canPick;
    card.innerHTML = `
      <div class="ch-card-art">
        ${getSkillCardArtSvg(offer.def.id)}
        ${specialTagHtml}
        <span class="ch-card-lv-pill${currentStars > 0 ? ' is-upgraded' : ''}">${lvBadgeText}</span>
      </div>
      <div class="ch-card-body">
        <span class="ch-card-name">${(hud.lang === 'tr' ? offer.def.nameTr : offer.def.nameEn).toLocaleUpperCase(hud.lang === 'tr' ? 'tr-TR' : 'en-US')}</span>
        <div class="ch-card-stars" aria-label="${currentStars} / 5 Yıldız">${starsHtml}</div>
      </div>
    `;
    card.addEventListener('click', () => engine.buyShopCard(offer.offerId));

    const priceBtn = document.createElement('button');
    priceBtn.type = 'button';
    priceBtn.className = 'ch-price-pill';
    priceBtn.disabled = !canPick;
    if (offer.bought) {
      priceBtn.innerHTML = `<span>✓ ${t.bought}</span>`;
    } else if (offer.cost === 0) {
      priceBtn.innerHTML = `<span class="ch-ball-dot ch-ball-dot--sm"></span><span>${hud.lang === 'tr' ? 'ÜCRETSİZ' : 'FREE'}</span>`;
    } else {
      priceBtn.innerHTML = `<span class="ch-ball-dot ch-ball-dot--sm"></span><span>${offer.cost}</span>`;
    }
    priceBtn.addEventListener('click', () => engine.buyShopCard(offer.offerId));

    col.appendChild(card);
    col.appendChild(priceBtn);
    // Can't afford it? Offer it for a rewarded ad (only while nothing is picked yet)
    if (!offer.bought && !anyBought && offer.cost > 0 && hud.cupBalls < offer.cost) {
      const adBtn = document.createElement('button');
      adBtn.type = 'button';
      adBtn.className = 'ch-ad-pill';
      adBtn.innerHTML = `<span class="ch-ad-play">▶</span><span>${hud.lang === 'tr' ? 'REKLAMLA AL' : 'WATCH AD'}</span>`;
      adBtn.addEventListener('click', () => {
        const lang = engine.getSave().lang;
        engine.setPaused(true);
        void rewardedAds.showRewardedAd('shop_card', lang).then((ok) => {
          engine.setPaused(false);
          if (ok) engine.buyShopCardWithAd(offer.offerId);
          else showToast(lang === 'tr' ? 'Kartı almak için reklamı sonuna kadar izle!' : 'Watch the full ad to get the card!');
        });
      });
      col.appendChild(adBtn);
    }
    shopCardsList.appendChild(col);
  }
}

// =========================================================
// EVENT WIRING
// =========================================================

// Lobby Tabs
tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab as LobbyTab | undefined;
    if (tab) setLobbyTab(tab);
  });
});

prevChapterBtn.addEventListener('click', () => {
  if (lobbyChapter > 1) {
    lobbyChapter -= 1;
    renderPlayTab();
  }
});

nextChapterBtn.addEventListener('click', () => {
  if (lobbyChapter < CHAPTERS.length) {
    lobbyChapter += 1;
    renderPlayTab();
  }
});

const mapThumbCache = new Map<string, string>();
/** Renders a real in-game snapshot of a season's world (with the player's hero) for the world map. */
function getCachedSeasonMapThumb(season: number): string | null {
  return mapThumbCache.get(`${season}|${engine.getSave().selectedHero}`) ?? null;
}

/** Thumbnails are rendered one per idle slot (never all at once) so opening the map never stalls. */
const thumbQueue: number[] = [];
let thumbPumping = false;
function scheduleSeasonThumb(season: number): void {
  if (!thumbQueue.includes(season)) thumbQueue.push(season);
  if (thumbPumping) return;
  thumbPumping = true;
  const run = () => {
    const next = thumbQueue.shift();
    if (next === undefined) {
      thumbPumping = false;
      return;
    }
    const url = getSeasonMapThumb(next);
    if (url) {
      const holder = mapSeasonsList.querySelector<HTMLElement>(`.map-season--${next} .msc-thumb`);
      const svg = holder?.querySelector('svg');
      if (holder && svg) {
        const img = document.createElement('img');
        img.className = 'msc-thumb-img';
        img.src = url;
        img.alt = '';
        img.draggable = false;
        svg.replaceWith(img);
      }
    }
    setTimeout(run, 120);
  };
  setTimeout(run, 280);
}

function getSeasonMapThumb(season: number): string | null {
  const heroId = engine.getSave().selectedHero;
  const key = `${season}|${heroId}`;
  const cached = mapThumbCache.get(key);
  if (cached) return cached;
  try {
    const W = 360;
    const H = 520;
    const src = document.createElement('canvas');
    src.width = W;
    src.height = H;
    const sctx = src.getContext('2d');
    if (!sctx) return null;
    const chapter = (season - 1) * 15 + 1;
    if (!drawLegacyLobbyWorld(sctx, W, H, heroId, chapter, 1.3)) return null;
    const out = document.createElement('canvas');
    out.width = 168;
    out.height = 168;
    const octx = out.getContext('2d');
    if (!octx) return null;
    octx.imageSmoothingEnabled = true;
    // Square crop centred on the hero standing on the road
    const groundY = Math.round(H * 0.69);
    const side = 300;
    octx.drawImage(src, (W - side) / 2, groundY + 70 - side, side, side, 0, 0, 168, 168);
    const url = out.toDataURL('image/png');
    if (gothicAssets.allSettled()) mapThumbCache.set(key, url);
    return url;
  } catch {
    return null;
  }
}

function getBiomeMiniSceneSvg(season: number): string {
  switch (season) {
    case 1:
      // Yeşil Orman: Sunlit Emerald Pines & Grass Road
      return `<svg viewBox="0 0 64 64" fill="none">
        <rect width="64" height="64" rx="14" fill="url(#m1s)"/>
        <circle cx="48" cy="15" r="7" fill="#FEF08A" opacity="0.9"/>
        <path d="M8 46L20 22l12 24H8z" fill="#15803D"/>
        <path d="M22 46L35 16l13 30H22z" fill="#22C55E"/>
        <path d="M38 46L49 24l11 22H38z" fill="#16A34A"/>
        <rect y="44" width="64" height="8" fill="#84CC16"/>
        <rect y="50" width="64" height="14" fill="#92400E"/>
        <defs><linearGradient id="m1s" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop stop-color="#38BDF8"/><stop offset="1" stop-color="#BAE6FD"/></linearGradient></defs>
      </svg>`;
    case 2:
      // Buzul Vadi: Snowy Alpine Peaks & Crystal Ice Road
      return `<svg viewBox="0 0 64 64" fill="none">
        <rect width="64" height="64" rx="14" fill="url(#m2s)"/>
        <circle cx="17" cy="15" r="6" fill="#E0F2FE" opacity="0.85"/>
        <path d="M4 46L22 16l18 30H4z" fill="#3B82F6"/>
        <path d="M22 16l-6 10h12l-6-10z" fill="#FFFFFF"/>
        <path d="M26 46L44 18l18 28H26z" fill="#1D4ED8"/>
        <path d="M44 18l-6 10h12l-6-10z" fill="#E0F2FE"/>
        <rect y="44" width="64" height="7" fill="#F8FAFC"/>
        <rect y="51" width="64" height="13" fill="#0284C7"/>
        <defs><linearGradient id="m2s" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop stop-color="#0C4A6E"/><stop offset="1" stop-color="#7DD3FC"/></linearGradient></defs>
      </svg>`;
    case 3:
      // Cehennem Çukuru: Volcano Peaks & Glowing Lava River
      return `<svg viewBox="0 0 64 64" fill="none">
        <rect width="64" height="64" rx="14" fill="url(#m3s)"/>
        <path d="M4 46L20 18l16 28H4z" fill="#450A0A"/>
        <path d="M26 46L44 14l16 32H26z" fill="#7F1D1D"/>
        <path d="M41 14h6l3 9-6-3-3-6z" fill="#FB923C"/>
        <rect y="44" width="64" height="8" fill="#260B0E"/>
        <rect y="51" width="64" height="13" fill="#EA580C"/>
        <path d="M6 56h18M34 58h22" stroke="#FEF08A" stroke-width="2.5" stroke-linecap="round"/>
        <defs><linearGradient id="m3s" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop stop-color="#180406"/><stop offset="1" stop-color="#9A3412"/></linearGradient></defs>
      </svg>`;
    case 4:
      // Karanlık Zindan: Full Violet Moon, Gothic Cathedral Spire & Haunted Forest
      return `<svg viewBox="0 0 64 64" fill="none">
        <rect width="64" height="64" rx="14" fill="url(#m4s)"/>
        <circle cx="46" cy="17" r="9" fill="#F3E8FF" opacity="0.9"/>
        <path d="M16 46V24l7-12 7 12v22H16z" fill="#1E1B4B"/>
        <rect x="21" y="27" width="4" height="8" rx="2" fill="#FDE047"/>
        <path d="M36 46l7-18 7 18H36z" fill="#312E81"/>
        <rect y="44" width="64" height="8" fill="#4C1D95"/>
        <rect y="52" width="64" height="12" fill="#1E1B4B"/>
        <defs><linearGradient id="m4s" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop stop-color="#090518"/><stop offset="1" stop-color="#6D28D9"/></linearGradient></defs>
      </svg>`;
    case 6:
      // Sisli Orman: Pale fog, giant misty tree & mossy ground
      return `<svg viewBox="0 0 64 64" fill="none">
        <rect width="64" height="64" rx="14" fill="url(#m6s)"/>
        <path d="M6 46L16 24l10 22H6zM40 46l10-20 10 20H40z" fill="#64748B" opacity="0.7"/>
        <rect x="29" y="26" width="6" height="20" fill="#3F3F46"/>
        <circle cx="32" cy="22" r="13" fill="#4D7C6F"/>
        <circle cx="25" cy="27" r="7" fill="#5F9483"/>
        <rect y="38" width="64" height="7" fill="#E2E8F0" opacity="0.55"/>
        <rect y="45" width="64" height="6" fill="#3F6212"/>
        <rect y="51" width="64" height="13" fill="#1F2937"/>
        <defs><linearGradient id="m6s" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop stop-color="#94A3B8"/><stop offset="1" stop-color="#CBD5E1"/></linearGradient></defs>
      </svg>`;
    case 7:
      // Batık Deniz: Deep blue water, light rays & a sunken ship
      return `<svg viewBox="0 0 64 64" fill="none">
        <rect width="64" height="64" rx="14" fill="url(#m7s)"/>
        <path d="M22 0l-8 40M34 0l2 40M46 0l10 38" stroke="#7DD3FC" stroke-width="3" opacity="0.35"/>
        <path d="M14 44l6-8h24l6 8H14z" fill="#78350F"/>
        <rect x="30" y="22" width="3" height="16" fill="#92400E"/>
        <path d="M33 24l10 6-10 4z" fill="#E2E8F0" opacity="0.7"/>
        <rect y="44" width="64" height="8" fill="#FDE68A" opacity="0.85"/>
        <rect y="52" width="64" height="12" fill="#0C4A6E"/>
        <defs><linearGradient id="m7s" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop stop-color="#082F49"/><stop offset="1" stop-color="#0E7490"/></linearGradient></defs>
      </svg>`;
    default:
      // Ejderha Zirvesi: Golden Sun, Stone Arch & Gleaming Gold Treasure Hoard
      return `<svg viewBox="0 0 64 64" fill="none">
        <rect width="64" height="64" rx="14" fill="url(#m5s)"/>
        <circle cx="32" cy="20" r="11" fill="#FEF08A" opacity="0.9"/>
        <path d="M8 46L22 20l14 26H8zM30 46l14-24 14 24H30z" fill="#7C2D12"/>
        <path d="M12 46c6-9 18-9 24 0h20c-5-8-14-8-20 0H12z" fill="#FACC15"/>
        <rect y="45" width="64" height="7" fill="#FDE047"/>
        <rect y="52" width="64" height="12" fill="#78350F"/>
        <defs><linearGradient id="m5s" x1="0" y1="0" x2="0" y2="64" gradientUnits="userSpaceOnUse"><stop stop-color="#450A0A"/><stop offset="0.6" stop-color="#EA580C"/><stop offset="1" stop-color="#FACC15"/></linearGradient></defs>
      </svg>`;
  }
}

function renderChapterSelectModal(): void {
  const save = engine.getSave();
  const lang = save.lang;
  const currentCh = CHAPTERS[(lobbyChapter - 1) % CHAPTERS.length];
  $('chapterSelectTitle').textContent = lang === 'tr' ? 'DÜNYA HARİTASI' : 'WORLD MAP';

  const seasons = [
    {
      season: 1,
      nameTr: 'Yeşil Orman',
      nameEn: 'Greenwood Trail',
      diffTr: 'KOLAY',
      diffEn: 'EASY',
      diffClass: 'msc-diff--easy',
      bossTr: 'Boss: Karanlık Golem',
      bossEn: 'Boss: Dark Golem',
    },
    {
      season: 2,
      nameTr: 'Buzul Vadi',
      nameEn: 'Frostpeak Pass',
      diffTr: 'ORTA',
      diffEn: 'MEDIUM',
      diffClass: 'msc-diff--med',
      bossTr: 'Boss: Buzul Kralı',
      bossEn: 'Boss: Frost King',
    },
    {
      season: 3,
      nameTr: 'Cehennem Çukuru',
      nameEn: 'Inferno Abyss',
      diffTr: 'ZOR',
      diffEn: 'HARD',
      diffClass: 'msc-diff--hard',
      bossTr: 'Boss: Alev Lordu',
      bossEn: 'Boss: Inferno Lord',
    },
    {
      season: 4,
      nameTr: 'Karanlık Zindan',
      nameEn: 'Shadow Crypt',
      diffTr: 'ÇOK ZOR',
      diffEn: 'VERY HARD',
      diffClass: 'msc-diff--vhard',
      bossTr: 'Boss: Kemik Lordu',
      bossEn: 'Boss: Bone Overlord',
    },
    {
      season: 5,
      nameTr: 'Ejderha Zirvesi',
      nameEn: 'Dragon Spire',
      diffTr: 'EFSANEVİ',
      diffEn: 'LEGENDARY',
      diffClass: 'msc-diff--leg',
      bossTr: 'Boss: Kızıl Ejder',
      bossEn: 'Boss: Crimson Wyrm',
    },
    {
      season: 6,
      nameTr: 'Sisli Orman',
      nameEn: 'Mistwood Hollow',
      diffTr: 'KABUS',
      diffEn: 'NIGHTMARE',
      diffClass: 'msc-diff--leg',
      bossTr: 'Boss: Sis Canavarı',
      bossEn: 'Boss: Mist Behemoth',
    },
    {
      season: 7,
      nameTr: 'Batık Deniz',
      nameEn: 'Sunken Sea',
      diffTr: 'MİTİK',
      diffEn: 'MYTHIC',
      diffClass: 'msc-diff--leg',
      bossTr: 'Boss: Cevuto',
      bossEn: 'Boss: Cevuto',
    },
  ];

  mapSeasonsList.innerHTML = '';
  for (const s of seasons) {
    const firstCh = (s.season - 1) * 15 + 1;
    const lastCh = s.season * 15;
    const isActive = currentCh.season === s.season;
    const isUnlocked = save.bestChapter >= firstCh;
    const unlockedCount = isUnlocked ? Math.max(1, Math.min(15, save.bestChapter - firstCh + 1)) : 0;
    const pct = Math.round((unlockedCount / 15) * 100);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `map-season-card map-season--${s.season}${isActive ? ' is-active' : ''}${!isUnlocked ? ' is-locked' : ''}`;
    btn.innerHTML = `
      <div class="msc-thumb" aria-hidden="true">
        ${(() => {
          const thumb = getCachedSeasonMapThumb(s.season);
          if (thumb) return `<img class="msc-thumb-img" src="${thumb}" alt="" draggable="false" />`;
          scheduleSeasonThumb(s.season);
          return getBiomeMiniSceneSvg(s.season);
        })()}
        ${!isUnlocked ? '<span class="msc-lock" aria-hidden="true">🔒</span>' : ''}
        <span class="msc-season-num">S${s.season}</span>
      </div>
      <div class="msc-center">
        <div class="msc-head-row">
          <span class="msc-eyebrow">${lang === 'tr' ? `SEZON ${s.season} • BÖLÜM ${firstCh}–${lastCh}` : `SEASON ${s.season} • CH ${firstCh}–${lastCh}`}</span>
          <span class="msc-diff-pill ${s.diffClass}">${lang === 'tr' ? s.diffTr : s.diffEn}</span>
        </div>
        <strong class="msc-name">${lang === 'tr' ? s.nameTr : s.nameEn}</strong>
        <div class="msc-prog-row">
          <div class="msc-prog-track">
            <div class="msc-prog-fill" style="width:${isUnlocked ? Math.max(12, pct) : 0}%"></div>
            <span class="msc-prog-txt">${
              isUnlocked
                ? lang === 'tr'
                  ? `${unlockedCount} / 15 BÖLÜM`
                  : `${unlockedCount} / 15 STAGES`
                : lang === 'tr'
                  ? `ÖNİZLE • ${s.bossTr}`
                  : `PREVIEW • ${s.bossEn}`
            }</span>
          </div>
        </div>
      </div>
      <div class="msc-right">
        <span class="msc-action-badge ${isActive ? 'is-current' : isUnlocked ? 'is-open' : 'is-preview'}">
          ${
            isActive
              ? lang === 'tr'
                ? 'SEÇİLİ'
                : 'ACTIVE'
              : isUnlocked
                ? lang === 'tr'
                  ? 'OYNA ▶'
                  : 'PLAY ▶'
                : lang === 'tr'
                  ? 'İNCELE 👁'
                  : 'VIEW 👁'
          }
        </span>
      </div>
    `;
    btn.addEventListener('click', () => {
      if (save.bestChapter >= firstCh && save.bestChapter <= lastCh) {
        lobbyChapter = save.bestChapter;
      } else {
        lobbyChapter = firstCh;
      }
      renderPlayTab();
      void closeTopLayer(chapterSelectDialog);
    });
    mapSeasonsList.appendChild(btn);
  }
}

wireLightDismissDialog(chapterSelectDialog);
openChapterSelectBtn.addEventListener('click', () => {
  renderChapterSelectModal();
  openTopLayer(chapterSelectDialog);
});

playRunBtn.addEventListener('click', () => startBattleFromLobby());
document.getElementById('heroLoreBtn')?.addEventListener('click', () => openHeroLore(previewHeroId));

questsBtn.addEventListener('click', () => {
  renderQuestsScreen();
  openTopLayer(questsDialog);
});

lobbySettingsBtn.addEventListener('click', () => {
  openTopLayer(settingsDialog);
});

function showChestOpening(kind: 'silver' | 'gold', res: { slot: GearSlot; rarity: Rarity; cardsAdded: number; bonusGold?: number }): void {
  const lang = engine.getSave().lang;
  const tr = lang === 'tr';
  const slotMeta = GEAR_SLOTS.find((s) => s.slot === res.slot)!;
  const rarMeta = RARITY_META[res.rarity];
  refreshLobbyHeaderBadges();
  void playChestOpening({
    kind,
    slot: res.slot,
    rarity: res.rarity as 'common' | 'rare' | 'epic' | 'legendary',
    itemName: uniqueName(engine.getSave().gearBag?.[0]?.unique, engine.getSave().selectedHero, tr) ?? `${tr ? rarMeta.nameTr : rarMeta.nameEn} ${tr ? slotMeta.nameTr : slotMeta.nameEn}`,
    rarityName: tr ? rarMeta.nameTr : rarMeta.nameEn,
    color: rarMeta.color,
    cardsAdded: res.cardsAdded,
    bonusGold: res.bonusGold,
    stars: rarMeta.stars,
    lang: tr ? 'tr' : 'en',
  }).then(() => {
    chestBurst = 1;
    chestResult.hidden = false;
    chestResult.style.borderColor = rarMeta.color;
    chestResult.innerHTML = `${iconSvg(slotMeta.icon, 'g-ico')} <span>${tr ? rarMeta.nameTr : rarMeta.nameEn} ${tr ? slotMeta.nameTr : slotMeta.nameEn} (+${res.cardsAdded} ${tr ? 'Kart' : 'Cards'}${res.bonusGold ? `, +${res.bonusGold}` : ''})</span>${res.bonusGold ? ` ${iconSvg('coin', 'g-ico g-ico--sm')}` : ''}`;
    refreshLobbyHeaderBadges();
  });
}

openSilverChestBtn.addEventListener('click', () => {
  const res = engine.openSilverChest();
  if (!res) return;
  showChestOpening('silver', res);
});

openChestBtn.addEventListener('click', () => {
  const res = engine.openGearChest();
  if (!res) return;
  showChestOpening('gold', res);
});

// Battle Tap-to-Stop OR Drag-to-Aim & Release-to-Pour on Canvas (Authentic Cup Heroes feel!)
let activePointer: number | null = null;
let pointerDownX = 0;
let pointerDragged = false;

canvas.addEventListener('pointerdown', (e) => {
  if (appMode !== 'battle') return;
  const phase = engine.getHudSnapshot().phase;
  if (phase === 'intro_story') {
    engine.advanceIntroStory();
    return;
  }
  if (phase !== 'pour') return;
  activePointer = e.pointerId;
  pointerDownX = e.clientX;
  pointerDragged = false;
  engine.setPourAimFromClientX(e.clientX);
  engine.archeryAim(e.clientX, e.clientY);
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (appMode !== 'battle') return;
  const hud = engine.getHudSnapshot();
  if (hud.phase !== 'pour') return;
  if (activePointer === e.pointerId) {
    if (!pointerDragged && Math.abs(e.clientX - pointerDownX) > 10) {
      pointerDragged = true;
    }
    engine.setPourAimFromClientX(e.clientX);
    engine.archeryAim(e.clientX, e.clientY);
  } else if (hud.pourStarted && e.pointerType === 'mouse') {
    engine.setPourAimFromClientX(e.clientX);
  }
});

canvas.addEventListener('pointerup', (e) => {
  if (activePointer === e.pointerId) {
    if (engine.getArchery()) {
      engine.archeryAim(e.clientX, e.clientY);
      engine.archeryRelease();
      activePointer = null;
      pointerDragged = false;
      return;
    }
    engine.setPourAimFromClientX(e.clientX);
    if (!pointerDragged || !engine.getHudSnapshot().pourStarted) {
      engine.triggerPourDrop();
    }
    activePointer = null;
    pointerDragged = false;
  }
});

canvas.addEventListener('pointercancel', (e) => {
  if (activePointer === e.pointerId) {
    activePointer = null;
    pointerDragged = false;
  }
});

canvas.addEventListener('lostpointercapture', () => {
  activePointer = null;
  pointerDragged = false;
});

pourBtn.addEventListener('click', () => engine.triggerPourDrop());
getAllBtn.addEventListener('click', () => {
  if (getAllBtn.disabled) return;
  const lang = engine.getSave().lang;
  engine.setPaused(true);
  void rewardedAds.showRewardedAd('shop_get_all', lang).then((rewarded) => {
    engine.setPaused(false);
    if (rewarded) {
      engine.claimAllShopCardsFromAd();
    } else {
      showToast(lang === 'tr' ? 'Ödül için reklamı sonuna kadar izle!' : 'Watch the full ad to claim all 3 cards!');
    }
  });
});
rerollBtn.addEventListener('click', () => engine.rerollShop());
nextWaveBtn.addEventListener('click', () => engine.advanceAfterShop());
speedBtn.addEventListener('click', () => engine.toggleSpeed());

let strikeCursorRaf: number | null = null;
// Run inventory (Envanter): relics picked up this run — take off / put on
const relicBagBtn = document.createElement('button');
relicBagBtn.type = 'button';
relicBagBtn.className = 'relic-bag-btn';
relicBagBtn.hidden = true;
relicBagBtn.innerHTML = '<span aria-hidden="true">🎒</span><b id="relicBagCount">0</b>';
document.getElementById('battleScreen')?.appendChild(relicBagBtn);
function openRelicBag(): void {
  document.getElementById('relicLayer')?.remove();
  const tr = engine.getSave().lang !== 'en';
  const layer = document.createElement('div');
  layer.id = 'relicLayer';
  layer.className = 'mode-layer';
  const render = (): void => {
    const list = engine.getRunRelics();
    layer.innerHTML = `<div class="mode-sheet relic-sheet">
      <div class="mode-title">${tr ? 'ENVANTER' : 'INVENTORY'}</div>
      <div class="relic-hint">${tr ? 'Bu koşuda bulduğun eşyalar. Çıkarabilir, sonra tekrar takabilirsin (düşman saldırırken değil).' : 'Items found this run. Take them off and put them back on any time (not during an enemy attack).'}</div>
      ${
        list.length
          ? list
              .map(({ id, on }) => {
                const rd = getRelic(id);
                if (!rd) return '';
                return `<div class="relic-row${on ? ' is-on' : ''}">
                  <img src="./assets/gear/${rd.icon}.png" alt="" style="filter:hue-rotate(${rd.hue}deg)${on ? '' : ' grayscale(.85) brightness(.7)'}" />
                  <div class="relic-info"><strong>${tr ? rd.nameTr : rd.nameEn}</strong>
                    <span class="relic-plus">▲ ${tr ? rd.plusTr : rd.plusEn}</span><span class="relic-minus">▼ ${tr ? rd.minusTr : rd.minusEn}</span></div>
                  <button type="button" class="relic-toggle" data-relic="${id}">${on ? (tr ? 'Çıkar' : 'Remove') : tr ? 'Tak' : 'Equip'}</button>
                </div>`;
              })
              .join('')
          : `<div class="relic-empty">${tr ? 'Henüz eşya bulmadın. Eşya düşmeleri ve Gizli Tüccar’ı kolla!' : 'No items yet. Watch for item drops and the Secret Merchant!'}</div>`
      }
      <button type="button" class="mode-close">${tr ? 'Kapat' : 'Close'}</button>
    </div>`;
    layer.querySelector('.mode-close')?.addEventListener('click', () => {
      layer.remove();
      engine.setPaused(false);
    });
    layer.querySelectorAll<HTMLButtonElement>('.relic-toggle').forEach((b) =>
      b.addEventListener('click', () => {
        if (engine.toggleRelic(b.dataset.relic!)) render();
        else showToast(tr ? 'Düşman saldırırken olmaz!' : 'Not during an enemy attack!');
      }),
    );
  };
  render();
  layer.addEventListener('click', (e) => {
    if (e.target === layer) {
      layer.remove();
      engine.setPaused(false);
    }
  });
  engine.setPaused(true);
  document.body.appendChild(layer);
}
relicBagBtn.addEventListener('click', openRelicBag);

// Swooping flyer: a ZIPLA! button pops up at a random spot during the walk
const qteBtn = document.createElement('button');
qteBtn.type = 'button';
qteBtn.className = 'qte-btn';
qteBtn.hidden = true;
qteBtn.innerHTML = '<svg viewBox="-50 -50 100 100" aria-hidden="true"><circle class="qte-track" r="44"/><circle class="qte-timer" id="qteTimer" r="44"/></svg><span class="qte-bat">🦇</span><b>ZIPLA!</b>';
qteBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (engine.resolveQte()) {
    qteBtn.classList.add('is-hit');
    window.setTimeout(() => {
      qteBtn.hidden = true;
      qteBtn.classList.remove('is-hit');
    }, 260);
  }
});
document.getElementById('battleScreen')?.appendChild(qteBtn);
let qteShownAt = 0;
window.setInterval(() => {
  const q = appMode === 'battle' ? engine.getQte() : null;
  if (!q) {
    if (!qteBtn.classList.contains('is-hit')) qteBtn.hidden = true;
    qteShownAt = 0;
    return;
  }
  if (qteBtn.hidden) {
    qteShownAt = performance.now();
    qteBtn.style.left = `${q.x * 100}%`;
    qteBtn.style.top = `${q.y * 100}%`;
    qteBtn.querySelector('b')!.textContent = engine.getSave().lang === 'en' ? 'JUMP!' : 'ZIPLA!';
    qteBtn.hidden = false;
  }
  const frac = Math.max(0, Math.min(1, q.left / 1.5));
  (qteBtn.querySelector('#qteTimer') as SVGCircleElement).style.strokeDashoffset = String(276.5 * (1 - frac));
  void qteShownAt;
}, 40);

let padRaf = 0;
/** Rings around VUR / SAVUN: the white ring shrinks onto the gold (perfect) and green (good) bands. */
function ensurePadLoop(): void {
  if (padRaf) return;
  const R = 36.4; // button core radius in svg units (gold band = R..1.18R, green = 1.18R..1.45R, ring max = 1.9R)
  const tick = (): void => {
    if (combatPad.hidden) {
      padRaf = 0;
      return;
    }
    if (engine.isWaitingForStrike()) {
      const dist = Math.abs(engine.getStrikeBarPos() - 0.5);
      padAtkRing.setAttribute('r', (R * (1 + dist * 1.8)).toFixed(1));
      padAtkRing.classList.toggle('is-perfect', dist <= 0.1);
      padAtkRing.classList.toggle('is-good', dist > 0.1 && dist <= 0.25);
      padAtkRing.style.opacity = '1';
    } else padAtkRing.style.opacity = '0';
    const cue = engine.getParryCue();
    if (cue !== null && engine.isParryWindow()) {
      padDefRing.setAttribute('r', (R * (1 + cue * 0.9)).toFixed(1));
      padDefRing.classList.toggle('is-perfect', cue <= 0.2);
      padDefRing.classList.toggle('is-good', cue > 0.2 && cue <= 0.5);
      padDefRing.style.opacity = '1';
    } else padDefRing.style.opacity = '0';
    padRaf = requestAnimationFrame(tick);
  };
  padRaf = requestAnimationFrame(tick);
}

function ensureStrikeCursorLoop(): void {
  if (strikeCursorRaf !== null) return;
  // Move the cursor with a compositor-only transform (no per-frame layout from `left`).
  let trackW = 0;
  strikeCursor.style.left = '0px';
  const tick = (): void => {
    if (!engine.isWaitingForStrike()) {
      strikeCursorRaf = null;
      return;
    }
    if (!trackW) trackW = strikeCursor.parentElement?.clientWidth ?? 0;
    strikeCursor.style.transform = `translate3d(${(engine.getStrikeBarPos() * trackW).toFixed(1)}px, 0, 0) translateX(-50%)`;
    strikeCursorRaf = requestAnimationFrame(tick);
  };
  strikeCursorRaf = requestAnimationFrame(tick);
}

strikeBtn.addEventListener('click', () => {
  if (engine.isParryWindow()) engine.tryParry();
  else engine.triggerPlayerStrike();
});
autoBattleBtn.addEventListener('click', () => {
  engine.toggleAutoBattle();
});
canvas.addEventListener('pointerdown', () => {
  if (appMode !== 'battle') return;
  if (engine.isWaitingForStrike()) {
    engine.triggerPlayerStrike();
  } else if (engine.isParryWindow()) {
    engine.tryParry();
  }
});

storyDialogue.addEventListener('click', () => {
  if (engine.getHudSnapshot().phase === 'intro_story') {
    engine.advanceIntroStory();
  } else {
    renderCurrentStoryBeat();
  }
});

storySkipBtn.addEventListener('click', () => {
  engine.skipIntroStory();
});

chapterCompleteOverlay.addEventListener('click', () => {
  chapterCompleteOverlay.hidden = true;
  // Chapter won -> main menu; the player starts the next chapter with SAVAŞ
  enterLobby('play');
});

// Training Pack card shortcuts on Lobby
document.querySelectorAll<HTMLButtonElement>('[data-jump-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const t = btn.dataset.jumpTab as LobbyTab | undefined;
    if (t) setLobbyTab(t);
  });
});

pauseBtn.addEventListener('click', () => {
  engine.setPaused(true);
  openTopLayer(settingsDialog);
});

liveSkillsBtn.addEventListener('click', () => {
  setDeckDrawerOpen(!deckDrawerOpen);
  if (lastHud) {
    liveSkillsBtn.hidden = deckDrawerOpen;
    renderLiveSkillsStrip(lastHud);
  }
});

deckDrawerCloseBtn.addEventListener('click', () => {
  setDeckDrawerOpen(false);
  liveSkillsBtn.hidden = false;
});

deckDetailsBtn.addEventListener('click', () => {
  engine.setPaused(true);
  if (lastHud) renderSkillsSheet(lastHud);
  openTopLayer(skillsDialog);
});

wireLightDismissDialog(questsDialog);
wireLightDismissDialog(skillsDialog, () => {
  if (appMode === 'battle') engine.setPaused(false);
});
wireLightDismissDialog(settingsDialog, () => {
  if (appMode === 'battle') engine.setPaused(false);
});

// ── NEW MENUS: LOGIN CALENDAR, ACHIEVEMENTS, STATISTICS ──
const loginCalendarDialog = $<HTMLDialogElement>('loginCalendarDialog');
const achievementsDialog = $<HTMLDialogElement>('achievementsDialog');
const statsDialog = $<HTMLDialogElement>('statsDialog');
const loginCalendarClaimBtn = $<HTMLButtonElement>('loginCalendarClaimBtn');

function renderLoginCalendar(): void {
  const save = engine.getSave();
  const isTr = save.lang === 'tr';
  const { nextDay, canClaim } = engine.getLoginCalendarState();
  const claimedCount = save.loginCalendarDay ?? 0;
  $('loginCalendarTitle').textContent = isTr ? 'GİRİŞ TAKVİMİ' : 'LOGIN CALENDAR';
  $('loginCalendarSub').textContent = isTr
    ? 'Her gün giriş yap, 7. günde büyük ödülü kap!'
    : 'Log in every day and grab the big prize on day 7!';
  const grid = $('loginCalendarGrid');
  grid.innerHTML = '';
  for (const r of LOGIN_CALENDAR) {
    const idx = r.day - 1;
    const cycleRestarting = canClaim && claimedCount >= LOGIN_CALENDAR.length;
    const isClaimed = !cycleRestarting && idx < claimedCount;
    const isToday = canClaim && idx === nextDay;
    const el = document.createElement('div');
    el.className = `login-cal-day${r.big ? ' is-big' : ''}${isClaimed && !isToday ? ' is-claimed' : ''}${isToday ? ' is-today' : ''}`;
    const parts: string[] = [];
    if (r.gold > 0) parts.push(`<span class="lc-amount">${iconSvg('coin', 'g-ico g-ico--sm')}${formatCompactNum(r.gold)}</span>`);
    if (r.gems > 0) parts.push(`<span class="lc-amount">${iconSvg('gem', 'g-ico g-ico--sm')}${r.gems}</span>`);
    el.innerHTML = `<span>${isTr ? `${r.day}. GÜN` : `DAY ${r.day}`}</span>${parts.join('')}${
      isClaimed && !isToday ? `<span>${iconSvg('check', 'g-ico g-ico--sm')}</span>` : ''
    }`;
    grid.appendChild(el);
  }
  loginCalendarClaimBtn.disabled = !canClaim;
  loginCalendarClaimBtn.textContent = canClaim
    ? isTr
      ? `${nextDay + 1}. GÜNÜN ÖDÜLÜNÜ AL`
      : `CLAIM DAY ${nextDay + 1}`
    : isTr
      ? 'YARIN TEKRAR GEL'
      : 'COME BACK TOMORROW';
}

loginCalendarClaimBtn.addEventListener('click', () => {
  const r = engine.claimLoginCalendar();
  if (!r) return;
  const isTr = engine.getSave().lang === 'tr';
  const bits = [r.gold > 0 ? `+${formatCompactNum(r.gold)} ${isTr ? 'Altın' : 'Gold'}` : '', r.gems > 0 ? `+${r.gems} ${isTr ? 'Elmas' : 'Gems'}` : '']
    .filter(Boolean)
    .join(' • ');
  showToast(bits);
  renderLoginCalendar();
  refreshLobbyHeaderBadges();
});

function renderAchievements(): void {
  const save = engine.getSave();
  const isTr = save.lang === 'tr';
  $('achievementsTitle').textContent = isTr ? 'BAŞARIMLAR' : 'ACHIEVEMENTS';
  const done = ACHIEVEMENTS.filter((a) => engine.getAchievementProgress(a.id).claimed).length;
  $('achievementsPill').textContent = `${done} / ${ACHIEVEMENTS.length}`;
  const list = $('achievementsList');
  list.innerHTML = '';
  for (const a of ACHIEVEMENTS) {
    const p = engine.getAchievementProgress(a.id);
    const ready = !p.claimed && p.current >= p.target;
    const pct = Math.min(100, Math.round((p.current / Math.max(1, p.target)) * 100));
    const card = document.createElement('div');
    card.className = `quest-card${ready ? ' is-ready' : ''}`;
    card.innerHTML = `
      <div class="quest-left">
        ${iconSvg(a.icon, 'g-ico g-ico--lg')}
        <div class="quest-body">
          <strong>${isTr ? a.nameTr : a.nameEn}</strong>
          <span class="ach-desc">${isTr ? a.descTr : a.descEn}</span>
          <div class="quest-bar">
            <div class="quest-bar-fill" style="inline-size:${p.claimed ? 100 : pct}%"></div>
            <span class="quest-bar-label">${Math.min(p.current, p.target).toLocaleString(isTr ? 'tr-TR' : 'en-US')} / ${p.target.toLocaleString(isTr ? 'tr-TR' : 'en-US')}</span>
          </div>
        </div>
      </div>
    `;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = ready ? 'btn-3d btn-3d--green' : 'btn-3d btn-3d--blue';
    btn.disabled = !ready;
    btn.innerHTML = p.claimed
      ? `${iconSvg('check', 'g-ico g-ico--sm')} <span>${isTr ? 'ALINDI' : 'DONE'}</span>`
      : `${iconSvg('gem', 'g-ico g-ico--sm')} <span>+${a.gemReward}</span>`;
    btn.addEventListener('click', () => {
      const gained = engine.claimAchievement(a.id);
      if (gained > 0) {
        showToast(isTr ? `Başarım ödülü: +${gained} Elmas` : `Achievement reward: +${gained} Gems`);
        renderAchievements();
        refreshLobbyHeaderBadges();
      }
    });
    card.appendChild(btn);
    list.appendChild(card);
  }
}

function renderStats(): void {
  const save = engine.getSave();
  const isTr = save.lang === 'tr';
  const loc = isTr ? 'tr-TR' : 'en-US';
  $('statsTitle').textContent = isTr ? 'İSTATİSTİKLER' : 'STATISTICS';
  const best = CHAPTERS[Math.min(CHAPTERS.length, save.bestChapter) - 1];
  const rows: Array<{ icon: IconName; tr: string; en: string; value: string }> = [
    { icon: 'powerUp', tr: 'Savaş Gücü', en: 'Battle Power', value: engine.getPlayerPower().toLocaleString(loc) },
    { icon: 'map', tr: 'En İyi Bölüm', en: 'Best Chapter', value: `S${best.season} • ${best.seasonChapter}/15` },
    { icon: 'play', tr: 'Oynanan Bölüm', en: 'Runs Played', value: (save.runsPlayed ?? 0).toLocaleString(loc) },
    { icon: 'check', tr: 'Kazanılan Bölüm', en: 'Chapters Won', value: (save.chaptersCleared ?? 0).toLocaleString(loc) },
    { icon: 'skull', tr: 'Yenilen Düşman', en: 'Enemies Defeated', value: (save.stats.kills ?? 0).toLocaleString(loc) },
    { icon: 'crown', tr: 'Yenilen Boss', en: 'Bosses Defeated', value: (save.stats.bosses ?? 0).toLocaleString(loc) },
    { icon: 'ball', tr: 'Toplanan Top', en: 'Balls Collected', value: (save.stats.balls ?? 0).toLocaleString(loc) },
    { icon: 'talent', tr: 'Alınan Kart', en: 'Cards Picked', value: (save.stats.cards ?? 0).toLocaleString(loc) },
    { icon: 'chest', tr: 'Açılan Sandık', en: 'Chests Opened', value: (save.stats.chests ?? 0).toLocaleString(loc) },
    { icon: 'sword', tr: 'Açık Kahraman', en: 'Heroes Unlocked', value: `${save.unlockedHeroes.length} / ${HERO_LIST.length}` },
    { icon: 'cup', tr: 'Başarımlar', en: 'Achievements', value: `${(save.achievementsClaimed ?? []).length} / ${ACHIEVEMENTS.length}` },
    { icon: 'gem', tr: 'Giriş Günü', en: 'Login Days', value: String(save.loginCalendarDay ?? 0) },
  ];
  const grid = $('statsGrid');
  grid.innerHTML = rows
    .map(
      (r) => `<div class="stat-tile">${iconSvg(r.icon, 'g-ico')}<div class="st-text"><span class="st-val">${r.value}</span><span class="st-lbl">${isTr ? r.tr : r.en}</span></div></div>`,
    )
    .join('');
}

function refreshSideRailDots(): void {
  const { canClaim } = engine.getLoginCalendarState();
  $('loginCalendarDot').hidden = !canClaim;
  const ach = engine.getClaimableAchievementsCount();
  const achDot = $('achievementsDot');
  achDot.hidden = ach <= 0;
  achDot.textContent = String(ach);
}

wireLightDismissDialog(loginCalendarDialog);
wireLightDismissDialog(achievementsDialog);
wireLightDismissDialog(statsDialog);
$('loginCalendarBtn').addEventListener('click', () => {
  renderLoginCalendar();
  openTopLayer(loginCalendarDialog);
});
$('achievementsBtn').addEventListener('click', () => {
  renderAchievements();
  openTopLayer(achievementsDialog);
});
$('statsBtn').addEventListener('click', () => {
  renderStats();
  openTopLayer(statsDialog);
});

document.querySelectorAll<HTMLButtonElement>('[data-close-dialog]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.closeDialog;
    if (!id) return;
    const dlg = document.getElementById(id) as HTMLDialogElement | null;
    if (dlg) void closeTopLayer(dlg);
  });
});

document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const l = btn.dataset.lang as Lang | undefined;
    if (l === 'tr' || l === 'en') {
      lastLang = null;
      engine.setLang(l);
      if (appMode === 'lobby') refreshLobbyUI();
    }
  });
});

soundToggleBtn.addEventListener('click', () => {
  engine.setSoundEnabled(!engine.getSave().soundEnabled);
  refreshLobbyHeaderBadges();
});

hapticsToggleBtn.addEventListener('click', () => {
  engine.setHapticsEnabled(!engine.getSave().hapticsEnabled);
  refreshLobbyHeaderBadges();
});

restartChapterBtn.addEventListener('click', () => {
  void closeTopLayer(settingsDialog).then(() => engine.startChapter(engine.getSave().chapter));
});

backToLobbyBtn.addEventListener('click', () => {
  void closeTopLayer(settingsDialog).then(() => enterLobby('play'));
});

let resetArmedTimer: number | null = null;
const resetSaveBtn = $<HTMLButtonElement>('resetSaveBtn');
resetSaveBtn.addEventListener('click', () => {
  const lang = engine.getSave().lang;
  if (resetSaveBtn.dataset.armed !== '1') {
    resetSaveBtn.dataset.armed = '1';
    resetSaveBtn.textContent = lang === 'tr' ? 'Emin misin?' : 'Confirm?';
    if (resetArmedTimer !== null) window.clearTimeout(resetArmedTimer);
    resetArmedTimer = window.setTimeout(() => {
      resetSaveBtn.dataset.armed = '0';
      resetSaveBtn.textContent = lang === 'tr' ? 'Sıfırla' : 'Reset';
    }, 3500);
    return;
  }
  resetSave();
  window.location.reload();
});

const appVersionLabel = document.getElementById('appVersionLabel');
const checkUpdateBtn = document.getElementById('checkUpdateBtn') as HTMLButtonElement | null;
if (appVersionLabel) {
  void getActiveAppVersion().then((v) => {
    appVersionLabel.textContent = `${engine.getSave().lang === 'tr' ? 'Sürüm' : 'Version'}: v${v}`;
  });
}
if (checkUpdateBtn) {
  checkUpdateBtn.addEventListener('click', () => {
    const lang = engine.getSave().lang;
    checkUpdateBtn.disabled = true;
    checkUpdateBtn.textContent = lang === 'tr' ? 'Kontrol...' : 'Checking...';
    void checkForOtaUpdate(true).then((result) => {
      if (result === 'up-to-date') {
        checkUpdateBtn.textContent = lang === 'tr' ? 'Güncel ✓' : 'Up to date ✓';
      } else if (result === 'offline') {
        checkUpdateBtn.textContent = lang === 'tr' ? 'Hata' : 'Offline';
      } else if (result === 'web') {
        checkUpdateBtn.textContent = 'Web';
      }
      window.setTimeout(() => {
        checkUpdateBtn.disabled = false;
        checkUpdateBtn.textContent = lang === 'tr' ? 'Kontrol Et' : 'Check';
      }, 2200);
    });
  });
}

resultReviveBtn.addEventListener('click', () => {
  if (resultReviveBtn.disabled) return;
  const lang = engine.getSave().lang;
  resultReviveBtn.disabled = true;
  void closeTopLayer(resultDialog).then(() =>
    rewardedAds.showRewardedAd('revive', lang).then((rewarded) => {
      if (rewarded) {
        lastResultPhase = null;
        engine.reviveFromAd();
        showToast(lang === 'tr' ? 'Tam canla savaşa döndün!' : 'Revived with full HP!');
      } else {
        resultReviveBtn.disabled = false;
        openTopLayer(resultDialog);
      }
    }),
  );
});

resultPrimaryBtn.addEventListener('click', () => {
  const hud = engine.getHudSnapshot();
  if (hud.phase === 'chapter_clear') {
    // Chapter won: back to the main menu first; SAVAŞ then starts the next chapter
    const nextChap = Math.min(CHAPTERS.length, hud.chapter + 1);
    void closeTopLayer(resultDialog).then(() => {
      enterLobby('play');
      lobbyChapter = Math.max(lobbyChapter, Math.min(nextChap, engine.getSave().chapter));
      refreshLobbyUI();
    });
    return;
  }
  void closeTopLayer(resultDialog).then(() => engine.startChapter(hud.chapter));
});

resultLobbyBtn.addEventListener('click', () => {
  void closeTopLayer(resultDialog).then(() => enterLobby('gear'));
});

legacyAssets.onReady(() => {
  if (appMode === 'lobby') {
    if (activeTab === 'heroes') renderHeroesScreen();
    else if (activeTab === 'gear') renderGearScreen();
  }
});
shadowAssets.onReady(() => {
  if (appMode === 'lobby') {
    if (activeTab === 'heroes') renderHeroesScreen();
    else if (activeTab === 'gear') renderGearScreen();
  }
});
gothicAssets.onReady(() => {
  if (appMode === 'lobby') {
    if (activeTab === 'heroes') renderHeroesScreen();
    else if (activeTab === 'gear') renderGearScreen();
  }
});
extraHeroAssets.onReady(() => {
  if (appMode === 'lobby') {
    if (activeTab === 'heroes') renderHeroesScreen();
    else if (activeTab === 'gear') renderGearScreen();
  }
});

type BestiaryTab = 'enemies' | 'bosses' | 'heroes';
let activeBestiaryTab: BestiaryTab = 'enemies';

interface BestiaryEnemyEntry {
  kind: EnemyKind;
  tint?: string;
  chapter: number;
  nameTr: string;
  badgeTr: string;
  statsTr: string;
  descTr: string;
  nameEn: string;
  badgeEn: string;
  statsEn: string;
  descEn: string;
  scale: number;
  yLift?: number;
  art?: string;
}

const ROLE_TEXT: Record<string, { tr: string; en: string }> = {
  goblin: { tr: 'Yakın Dövüş', en: 'Melee' },
  skeleton: { tr: 'Dayanıklı', en: 'Sturdy' },
  orc: { tr: 'Ağır', en: 'Heavy' },
  imp: { tr: 'Menzilli', en: 'Ranged' },
};
const BESTIARY_ENEMIES: BestiaryEnemyEntry[] = SPECIES.map((sp) => {
  const t = TRAIT_TEXT[sp.trait];
  const r = ROLE_TEXT[sp.role];
  return {
    kind: sp.look.kind,
    chapter: sp.look.chapter,
    art: sp.look.art,
    tint: sp.tint,
    nameTr: sp.nameTr,
    nameEn: sp.nameEn,
    badgeTr: `Sezon ${sp.season} • Bölüm ${sp.intro}+`,
    badgeEn: `Season ${sp.season} • Ch ${sp.intro}+`,
    statsTr: `${r.tr} • ${t.tagTr}`,
    statsEn: `${r.en} • ${t.tagEn}`,
    descTr: t.tr,
    descEn: t.en,
    scale: sp.look.bScale * sp.scaleMult,
    yLift: sp.look.yLift,
  };
});

const BOSS_SLOT_TEXT = {
  mini: { tr: 'Ara Boss (5. Dalga)', en: 'Mini Boss (Wave 5)' },
  chapter: { tr: 'Bölüm Bossu (10. Dalga)', en: 'Chapter Boss (Wave 10)' },
  final: { tr: 'Sezon Finali', en: 'Season Finale' },
  special: { tr: 'Özel Boss', en: 'Special Boss' },
} as const;
const BESTIARY_BOSSES: BestiaryEnemyEntry[] = BOSSES.map((b) => {
  const t = TRAIT_TEXT[b.trait];
  const slot = BOSS_SLOT_TEXT[b.slot];
  return {
    kind: b.look.kind,
    chapter: b.look.chapter,
    art: b.look.art,
    tint: b.tint,
    nameTr: b.nameTr,
    nameEn: b.nameEn,
    badgeTr: b.season === 0 ? (b.nameTr === 'Buz Ejderi' ? 'Gizli • Donmuş Mağara' : slot.tr) : `Sezon ${b.season} • ${slot.tr}`,
    badgeEn: b.season === 0 ? (b.nameTr === 'Buz Ejderi' ? 'Secret • Frozen Cave' : slot.en) : `Season ${b.season} • ${slot.en}`,
    statsTr: `Boss • ${t.tagTr}`,
    statsEn: `Boss • ${t.tagEn}`,
    descTr: b.trait === 'none' ? 'Bu diyarın en güçlü hükümdarı.' : t.tr,
    descEn: b.trait === 'none' ? 'The mightiest ruler of this land.' : t.en,
    scale: Math.min(0.9, b.look.bScale * (b.look.kind.startsWith('boss') ? 1 : 1.25)),
    yLift: b.look.yLift,
  };
});

function renderBestiary(tab: BestiaryTab): void {
  activeBestiaryTab = tab;
  bestiaryTabButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.bestiaryTab === tab));
  bestiaryGrid.innerHTML = '';
  const isTr = engine.getSave().lang === 'tr';

  if (tab === 'heroes') {
    for (const h of HERO_LIST) {
      const card = document.createElement('div');
      card.className = 'bestiary-entry bestiary-entry--hero';
      card.innerHTML = `
        <span class="bestiary-badge">${h.ranged ? (isTr ? 'Menzilli' : 'Ranged') : isTr ? 'Yakın Dövüş' : 'Melee'} • ${h.unlockGems === 0 ? (isTr ? 'Ücretsiz' : 'Free') : `${h.unlockGems} ${isTr ? 'Elmas' : 'Gems'}`}</span>
        <div class="bestiary-canvas-wrap"><canvas class="bestiary-canvas" width="112" height="80"></canvas></div>
        <div class="bestiary-name">${isTr ? h.nameTr : h.nameEn}</div>
        <div class="bestiary-stats">${isTr ? 'CAN' : 'HP'} ${h.baseHp} • ATK ${h.baseAtk}</div>
        <div class="bestiary-desc">${(isTr ? h.passiveTr : h.passiveEn).replace(/^(Pasif|Passive):\s*/i, '')}</div>
      `;
      bestiaryGrid.appendChild(card);
      const cv = card.querySelector('canvas') as HTMLCanvasElement | null;
      const ctx = cv?.getContext('2d');
      if (cv && ctx) {
        ctx.imageSmoothingEnabled = false;
        drawFullBodyHero(ctx, h.id, 56, 72, {
          walkPhase: 0.4,
          isWalking: false,
          attackAnim: 0,
          hitFlash: 0,
          scale: 0.86,
        });
      }
    }
    return;
  }

  const list = tab === 'bosses' ? BESTIARY_BOSSES : BESTIARY_ENEMIES;
  for (const item of list) {
    const card = document.createElement('div');
    card.className = `bestiary-entry ${tab === 'bosses' ? 'bestiary-entry--boss' : ''}`;
    card.innerHTML = `
      <span class="bestiary-badge">${isTr ? item.badgeTr : item.badgeEn}</span>
      <div class="bestiary-canvas-wrap"><canvas class="bestiary-canvas" width="112" height="80"></canvas></div>
      <div class="bestiary-name">${isTr ? item.nameTr : item.nameEn}</div>
      <div class="bestiary-stats">${isTr ? item.statsTr : item.statsEn}</div>
      <div class="bestiary-desc">${isTr ? item.descTr : item.descEn}</div>
    `;
    bestiaryGrid.appendChild(card);
    const cv = card.querySelector('canvas') as HTMLCanvasElement | null;
    const ctx = cv?.getContext('2d');
    if (cv && ctx) {
      ctx.imageSmoothingEnabled = false;
      drawFullBodyEnemy(ctx, item.kind, 56, 70 + (item.yLift ?? 0), {
        walkPhase: 0.5,
        isWalking: false,
        attackAnim: 0,
        hitFlash: 0,
        scale: item.scale,
        eliteAura: tab === 'bosses',
        chapter: item.chapter,
        tint: item.tint,
        art: item.art,
      });
    }
  }
}

wireLightDismissDialog(bestiaryDialog);
bestiaryBtn.addEventListener('click', () => {
  renderBestiary(activeBestiaryTab);
  openTopLayer(bestiaryDialog);
});
bestiaryTabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const t = btn.dataset.bestiaryTab as BestiaryTab | undefined;
    if (t) renderBestiary(t);
  });
});

// ── PLAYER PROFILE & GLOBAL / TURKEY LEADERBOARD ──
type LbScope = 'global' | 'tr';
let activeLbScope: LbScope = 'global';

interface LbEntry {
  name: string;
  hero: string;
  progress: string;
  power: number;
  isMe?: boolean;
}

const GLOBAL_RIVALS: LbEntry[] = [
  { name: 'DragonSlayer_KR', hero: 'Kızıl Ejder Avcısı', progress: 'S5 B15', power: 18450 },
  { name: 'ShadowLord99', hero: 'Kara Şövalye', progress: 'S5 B12', power: 16210 },
  { name: 'ValkyrieX', hero: 'Kızıl Avcı', progress: 'S5 B8', power: 14780 },
  { name: 'EjderAvcısıTR', hero: 'Gölge Kurt', progress: 'S4 B15', power: 13120 },
  { name: 'FrostBite_EU', hero: 'Hallokin', progress: 'S4 B11', power: 11840 },
  { name: 'KaranlıkŞövalye', hero: 'Kara Şövalye', progress: 'S4 B6', power: 10290 },
  { name: 'LunaBlade', hero: 'Shadeflit', progress: 'S3 B15', power: 8940 },
  { name: 'AlevLordu34', hero: 'Gölge Kurt', progress: 'S3 B10', power: 7650 },
  { name: 'IronCupKing', hero: 'Şövalye', progress: 'S3 B4', power: 6320 },
  { name: 'BuzulKralTR', hero: 'Kızıl Barbar', progress: 'S2 B14', power: 5180 },
  { name: 'NovaArcher', hero: 'Gölge Avcı', progress: 'S2 B9', power: 4120 },
  { name: 'KurtPençesi', hero: 'Gölge Kurt', progress: 'S2 B4', power: 3250 },
  { name: 'KupaFatihi', hero: 'Kara Şövalye', progress: 'S1 B15', power: 2490 },
  { name: 'RünBüyücüsü', hero: 'Hallokin', progress: 'S1 B10', power: 1880 },
  { name: 'OrmanRuhu', hero: 'Gölge Avcı', progress: 'S1 B6', power: 1340 },
  { name: 'GümüşKalkan', hero: 'Şövalye', progress: 'S1 B3', power: 920 },
];

const TR_RIVALS: LbEntry[] = [
  { name: 'EjderAvcısıTR', hero: 'Gölge Kurt', progress: 'S4 B15', power: 13120 },
  { name: 'KaranlıkŞövalye', hero: 'Kara Şövalye', progress: 'S4 B6', power: 10290 },
  { name: 'AlevLordu34', hero: 'Gölge Kurt', progress: 'S3 B10', power: 7650 },
  { name: 'BuzulKralTR', hero: 'Kızıl Barbar', progress: 'S2 B14', power: 5180 },
  { name: 'KurtPençesi', hero: 'Gölge Kurt', progress: 'S2 B4', power: 3250 },
  { name: 'KupaFatihi', hero: 'Kara Şövalye', progress: 'S1 B15', power: 2490 },
  { name: 'RünBüyücüsü', hero: 'Hallokin', progress: 'S1 B10', power: 1880 },
  { name: 'AnadoluAslanı', hero: 'Şövalye', progress: 'S1 B8', power: 1590 },
  { name: 'OrmanRuhu', hero: 'Gölge Avcı', progress: 'S1 B6', power: 1340 },
  { name: 'GümüşKalkan', hero: 'Şövalye', progress: 'S1 B3', power: 920 },
  { name: 'GeceKartalı', hero: 'Shadeflit', progress: 'S1 B2', power: 680 },
];

/** Profile header (avatar + Savaş Gücü) and the vertical level track with liquid fill bars. */
function renderProfileHero(name: string, power: number): void {
  const save = engine.getSave();
  const { level, xpInLevel } = getAccountLevel();
  $('pfName').textContent = name;
  $('pfPower').textContent = power.toLocaleString('tr-TR');
  drawHeroFacePortrait($<HTMLCanvasElement>('pfAvatarCanvas'), save.selectedHero);

  const track = $('pfTrack');
  const minLv = Math.max(1, level - 1);
  const maxLv = level + 2;
  const pct = (n: number): number => (n < level ? 100 : n === level ? Math.round((xpInLevel / 50) * 100) : 0);
  const isTr = save.lang === 'tr';
  const unlocks = isTr ? ['Kahramanlar', 'Kartlar', 'Ekipman', 'Yetenekler'] : ['Heroes', 'Cards', 'Gear', 'Talents'];
  let html = '';
  for (let n = maxLv; n >= minLv; n -= 1) {
    const state = n < level ? 'is-done' : n === level ? 'is-current' : 'is-locked';
    html += `<div class="pf-node ${n <= level ? 'is-reached' : ''}"><span class="pf-node-badge">${n}</span></div>`;
    if (n === minLv) break;
    const segLv = n - 1;
    const p = pct(segLv);
    const unlock = unlocks[segLv % unlocks.length];
    const ico = segLv % 2 === 0 ? iconSvg('chest', 'g-ico') : iconSvg('gem', 'g-ico');
    html += `
      <div class="pf-seg ${segLv < level ? 'is-done' : segLv === level ? 'is-current' : 'is-locked'}" data-state="${state}">
        <div class="pf-rail"><div class="pf-rail-fill" style="height:${p}%"></div></div>
        <div class="pf-seg-main">
          <div class="pf-seg-rewards">
            <div class="pf-reward"><span class="pf-reward-ico">${ico}</span><b>${unlock}</b></div>
            <div class="pf-reward pf-reward--xp"><span>${segLv === level ? `${xpInLevel} / 50` : segLv < level ? (isTr ? 'TAMAM' : 'DONE') : '0 / 50'}</span></div>
          </div>
          <div class="pf-bars">
            ${(['sword', 'shield', 'heart'] as const)
              .map(
                (k, i) => `
              <div class="pf-bar">
                <div class="pf-bar-tube"><div class="pf-bar-fill" style="height:${p}%"></div></div>
                <span class="pf-bar-ico">${iconSvg(k, 'g-ico')}</span>
                <span class="pf-bar-lbl">${['ATK', 'DEF', 'HP'][i]}</span>
              </div>`,
              )
              .join('')}
          </div>
        </div>
      </div>`;
  }
  track.innerHTML = html;
}

function renderLeaderboard(scope: LbScope): void {
  activeLbScope = scope;
  lbTabButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.lbTab === scope));
  const save = engine.getSave();
  const ch = CHAPTERS[(save.bestChapter - 1) % CHAPTERS.length];
  const myHero = HEROES[save.selectedHero];
  const myPower = engine.getPlayerPower();
  const myEntry: LbEntry = {
    name: save.playerName || 'KupaAvcısı',
    hero: save.lang === 'tr' ? myHero.nameTr : myHero.nameEn,
    progress: `S${ch.season} B${ch.seasonChapter}`,
    power: myPower,
    isMe: true,
  };

  playerNameInput.value = myEntry.name;
  renderProfileHero(myEntry.name, myPower);
  const rows = [...(scope === 'tr' ? TR_RIVALS : GLOBAL_RIVALS), myEntry].sort((a, b) => b.power - a.power);
  const myRank = rows.findIndex((r) => r.isMe) + 1;
  lbMySummary.textContent =
    save.lang === 'tr'
      ? `Sıralaman: #${myRank}  •  Güç: ${myPower.toLocaleString('tr-TR')}  •  ${myEntry.progress}`
      : `Your Rank: #${myRank}  •  Power: ${myPower.toLocaleString('en-US')}  •  ${myEntry.progress}`;

  leaderboardList.innerHTML = '';
  rows.forEach((row, idx) => {
    const rank = idx + 1;
    const el = document.createElement('div');
    el.className = `lb-row${row.isMe ? ' is-me' : ''}`;
    const rankCls = rank <= 3 ? ` lb-rank--${rank}` : '';
    el.innerHTML = `
      <div class="lb-rank${rankCls}">#${rank}</div>
      <div class="lb-player">
        <strong>${row.name}${row.isMe ? (save.lang === 'tr' ? ' (Sen)' : ' (You)') : ''}</strong>
        <span>${row.hero} • ${row.progress}</span>
      </div>
      <div class="lb-power">${row.power.toLocaleString('tr-TR')}</div>
    `;
    leaderboardList.appendChild(el);
  });
}

const rankDialog = $<HTMLDialogElement>('rankDialog');
const trophyRankBtn = $<HTMLButtonElement>('trophyRankBtn');

wireLightDismissDialog(leaderboardDialog);
wireLightDismissDialog(rankDialog);

leaderboardBtn.addEventListener('click', () => {
  const save = engine.getSave();
  const myName = save.playerName || 'KupaAvcısı';
  playerNameInput.value = myName;
  renderProfileHero(myName, engine.getPlayerPower());
  openTopLayer(leaderboardDialog);
});

trophyRankBtn.addEventListener('click', () => {
  renderLeaderboard(activeLbScope);
  openTopLayer(rankDialog);
});
lbTabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const sc = btn.dataset.lbTab as LbScope | undefined;
    if (sc) renderLeaderboard(sc);
  });
});
savePlayerNameBtn.addEventListener('click', () => {
  const saved = engine.setPlayerName(playerNameInput.value);
  renderLeaderboard(activeLbScope);
  showToast(engine.getSave().lang === 'tr' ? `Kullanıcı adın kaydedildi: ${saved}` : `Username saved: ${saved}`);
});

const usernamePromptDialog = $<HTMLDialogElement>('usernamePromptDialog');
const ch5UsernameInput = $<HTMLInputElement>('ch5UsernameInput');
const ch5UsernameSaveBtn = $<HTMLButtonElement>('ch5UsernameSaveBtn');

function maybePromptUsernameForChapter5(): void {
  const save = engine.getSave();
  if (save.bestChapter < 5 || save.playerNameSet || usernamePromptDialog.open) return;
  const isTr = save.lang === 'tr';
  $('usernamePromptTitle').textContent = isTr ? '👑 KULLANICI ADI SEÇ' : '👑 CHOOSE USERNAME';
  $('usernamePromptSub').textContent = isTr
    ? '5. Bölüme ulaştın! Liderlik tablosunda ve profilinde görünecek adını belirle:'
    : 'You reached Chapter 5! Pick your hero name for the leaderboard & profile:';
  ch5UsernameInput.placeholder = isTr ? 'Kahraman Adın...' : 'Your Hero Name...';
  ch5UsernameSaveBtn.textContent = isTr ? 'Kaydet ve Devam Et' : 'Save & Continue';
  ch5UsernameInput.value = '';
  if (appMode === 'battle') engine.setPaused(true);
  openTopLayer(usernamePromptDialog);
  setTimeout(() => ch5UsernameInput.focus(), 60);
}

function submitChapter5Username(): void {
  const raw = ch5UsernameInput.value.trim();
  const isTr = engine.getSave().lang === 'tr';
  if (raw.length < 2) {
    showToast(isTr ? 'Lütfen en az 2 karakterli bir ad yaz!' : 'Please enter at least 2 characters!');
    ch5UsernameInput.focus();
    return;
  }
  const saved = engine.setPlayerName(raw);
  playerNameInput.value = saved;
  void closeTopLayer(usernamePromptDialog);
  if (appMode === 'battle') engine.setPaused(false);
  showToast(isTr ? `Hoş geldin, ${saved}!` : `Welcome, ${saved}!`);
}

ch5UsernameSaveBtn.addEventListener('click', submitChapter5Username);
ch5UsernameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    submitChapter5Username();
  }
});

function formatCooldownShort(ms: number): string {
  const totalMin = Math.max(1, Math.ceil(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h}s ${m}d` : `${m}d`;
}

// ── LIVE-OPS STOREFRONT INTERACTIONS (#tabChest) ──
function syncStoreButtons(): void {
  const save = engine.getSave();
  const freeRem = engine.getFreeGiftRemainingMs();
  const canFree = freeRem <= 0;
  dailyFreeGiftBtn.disabled = !canFree;
  dailyFreeGiftBtn.textContent = canFree ? 'ÜCRETSİZ' : formatCooldownShort(freeRem);
  const freeNotif = document.getElementById('freeGiftNotif');
  if (freeNotif) freeNotif.hidden = !canFree;

  const tvRem = engine.getRewardTvRemainingMs();
  const canTv = tvRem <= 0;
  const tvRew = engine.getRewardTvReward();
  const tvGemEl = document.getElementById('rewardTvGemVal');
  const tvGoldEl = document.getElementById('rewardTvGoldVal');
  if (tvGemEl) tvGemEl.textContent = formatCompactNum(tvRew.gems);
  if (tvGoldEl) tvGoldEl.textContent = formatCompactNum(tvRew.gold);
  dailyAdGemsBtn.disabled = !canTv;
  dailyAdGemsBtn.innerHTML = canTv
    ? 'İZLE <span class="shop-ad-chip">AD</span>'
    : `<span>${formatCooldownShort(tvRem)}</span>`;

  starterPackBtn.disabled = !!save.starterPackOwned;
  if (save.starterPackOwned) starterPackBtn.innerHTML = '<strong>ALINDI ✓</strong>';
  noAdsPackBtn.disabled = !!save.noAdsOwned;
  if (save.noAdsOwned) noAdsPackBtn.innerHTML = '<strong>AKTİF ✓</strong>';
}

dailyFreeGiftBtn.addEventListener('click', () => {
  if (engine.claimDailyFreeGift()) {
    syncStoreButtons();
    refreshLobbyHeaderBadges();
    showToast('Ücretsiz Ödül: +250 Altın! (12 saat sonra tekrar)');
  }
});

dailyAdGemsBtn.addEventListener('click', () => {
  if (engine.getRewardTvRemainingMs() > 0) return;
  const lang = engine.getSave().lang;
  dailyAdGemsBtn.disabled = true;
  void rewardedAds.showRewardedAd('reward_tv', lang).then((ok) => {
    if (ok) {
      const r = engine.claimRewardTv();
      if (r) {
        refreshLobbyHeaderBadges();
        showToast(`Ödül TV: +${formatCompactNum(r.gold)} Altın & +${formatCompactNum(r.gems)} Elmas! (24 saat sonra tekrar)`);
      }
    }
    syncStoreButtons();
  });
});

window.setInterval(syncStoreButtons, 30000);

document.querySelectorAll<HTMLButtonElement>('[data-gold-pack]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const goldAmt = Number(btn.dataset.goldPack ?? 0);
    const gemCost = Number(btn.dataset.gemCost ?? 0);
    if (engine.buyGoldWithGems(gemCost, goldAmt)) {
      refreshLobbyHeaderBadges();
      showToast(`+${goldAmt.toLocaleString('tr-TR')} Altın satın alındı!`);
    } else {
      showToast('Yeterli elmas yok!');
    }
  });
});

document.querySelectorAll<HTMLButtonElement>('[data-store-pack]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.storePack;
    if (id === 'starter_pack') {
      if (engine.buyStarterPack()) {
        syncStoreButtons();
        showToast('Başlangıç Paketi (Demo): +2.500 Altın & +150 Elmas!');
      }
    } else if (id === 'no_ads') {
      if (engine.buyNoAdsPack()) {
        syncStoreButtons();
        showToast('Reklamsız Oyun aktif! +100 Elmas eklendi.');
      }
    } else if (id === 'diamond_card') {
      engine.grantStoreBundle(0, 500);
      showToast('Elmas Hediye Kartı (Demo): Hemen +500 Elmas!');
    } else if (id?.startsWith('gem_')) {
      const amt = Number(id.replace('gem_', ''));
      if (amt > 0) {
        engine.grantStoreBundle(0, amt);
        showToast(`+${amt.toLocaleString('tr-TR')} Elmas (Demo) eklendi!`);
      }
    }
    refreshLobbyHeaderBadges();
  });
});

// ── KUPA BİLETİ (50-TIER REALISTIC BATTLE PASS: FREE + PREMIUM TRACK) ──
interface BpRewardDef {
  label: string;
  icon: IconName;
  gold: number;
  gems: number;
  gearCards: number;
  heroCards: number;
}

interface BpTierDef {
  tier: number;
  milestone: boolean;
  free: BpRewardDef;
  prem: BpRewardDef;
}

function buildBattlePass50Tiers(): BpTierDef[] {
  const tiers: BpTierDef[] = [];
  for (let tier = 1; tier <= 50; tier++) {
    const milestone = tier % 5 === 0;
    const isFinal = tier === 50;
    const goldScale = Math.round((200 + tier * 75 + Math.floor(tier / 10) * 180) / 50) * 50;
    const premGoldScale = Math.round((500 + tier * 170 + Math.floor(tier / 10) * 350) / 50) * 50;

    let free: BpRewardDef;
    let prem: BpRewardDef;

    if (isFinal) {
      free = {
        label: '+200 Elmas + 2 Kahraman Kartı',
        icon: 'crown',
        gold: 2500,
        gems: 200,
        gearCards: 0,
        heroCards: 2,
      };
      prem = {
        label: '+650 Elmas + 4 Kahraman Kartı',
        icon: 'crown',
        gold: 10000,
        gems: 650,
        gearCards: 5,
        heroCards: 4,
      };
    } else if (milestone) {
      const fGems = 20 + Math.floor(tier / 5) * 10;
      const pGems = 75 + Math.floor(tier / 5) * 35;
      const pCards = tier >= 30 ? 2 : 1;
      free = {
        label: `+${fGems} Elmas • 1 Kahraman Kartı`,
        icon: 'talent',
        gold: 0,
        gems: fGems,
        gearCards: 0,
        heroCards: 1,
      };
      prem = {
        label: `+${pGems} Elmas • ${pCards} Kahraman Kartı`,
        icon: 'crown',
        gold: Math.round(premGoldScale * 0.5),
        gems: pGems,
        gearCards: 0,
        heroCards: pCards,
      };
    } else if (tier % 4 === 0) {
      const fGear = tier >= 28 ? 2 : 1;
      const pGear = tier >= 28 ? 4 : 2;
      free = {
        label: `Ekipman Kartı x${fGear}`,
        icon: 'shield',
        gold: 0,
        gems: 0,
        gearCards: fGear,
        heroCards: 0,
      };
      prem = {
        label: `Ekipman Kartı x${pGear} + ${Math.round(premGoldScale * 0.4)} Altın`,
        icon: 'chest',
        gold: Math.round(premGoldScale * 0.4),
        gems: 0,
        gearCards: pGear,
        heroCards: 0,
      };
    } else if (tier % 2 === 0) {
      const fGems = 12 + Math.floor(tier / 4) * 4;
      prem = {
        label: `+${premGoldScale.toLocaleString('tr-TR')} Altın`,
        icon: 'coin',
        gold: premGoldScale,
        gems: 0,
        gearCards: 0,
        heroCards: 0,
      };
      free = {
        label: `+${fGems} Elmas`,
        icon: 'gem',
        gold: 0,
        gems: fGems,
        gearCards: 0,
        heroCards: 0,
      };
    } else {
      const pGems = 35 + Math.floor(tier / 3) * 8;
      free = {
        label: `+${goldScale.toLocaleString('tr-TR')} Altın`,
        icon: 'coin',
        gold: goldScale,
        gems: 0,
        gearCards: 0,
        heroCards: 0,
      };
      prem = {
        label: `+${pGems} Elmas`,
        icon: 'gem',
        gold: 0,
        gems: pGems,
        gearCards: 0,
        heroCards: 0,
      };
    }

    tiers.push({ tier, milestone, free, prem });
  }
  return tiers;
}

const BATTLE_PASS_TIERS: BpTierDef[] = buildBattlePass50Tiers();

function syncBattlePassBar(): void {
  const prog = engine.getBattlePassProgress();
  const pct = Math.min(100, Math.round((prog.xpInTier / prog.xpPerTier) * 100));
  bpBarFill.style.width = `${pct}%`;
  bpBarText.textContent = `${prog.xpInTier}/${prog.xpPerTier}`;
  bpBarTier.textContent = String(prog.tier).padStart(2, '0');
}

/** Battle pass labels are authored in Turkish; translate the reward words for EN players. */
function bpLabel(label: string): string {
  if (engine.getSave().lang === 'tr') return label;
  return label
    .replace(/Kahraman Kartı/g, 'Hero Card')
    .replace(/Ekipman Kartı/g, 'Gear Card')
    .replace(/Elmas/g, 'Gems')
    .replace(/Altın/g, 'Gold');
}

function renderBattlePassModal(autoScroll = false): void {
  const save = engine.getSave();
  const isTr = save.lang === 'tr';
  const prog = engine.getBattlePassProgress();
  syncBattlePassBar();
  bpModalStatus.textContent = `${isTr ? 'Seviye' : 'Tier'} ${prog.tier} / ${prog.maxTier}  •  ${prog.xpInTier}/${prog.xpPerTier} XP`;
  const xpFill = $('bpModalXpFill');
  xpFill.style.width = `${Math.min(100, Math.round((prog.xpInTier / prog.xpPerTier) * 100))}%`;

  bpBuyPremiumBtn.disabled = !!save.battlePassPremium;
  bpBuyPremiumBtn.innerHTML = save.battlePassPremium
    ? `<span class="bp-prem-lbl">${isTr ? 'KRALİYET' : 'ROYAL'}</span><strong>${isTr ? 'AKTİF ✓' : 'ACTIVE ✓'}</strong>`
    : `<span class="bp-prem-lbl">${isTr ? 'KRALİYET BİLETİ' : 'ROYAL PASS'}</span><strong>199,99₺</strong>`;

  let claimableCount = 0;
  bpTiersList.innerHTML = '';
  let currentRowEl: HTMLElement | null = null;

  for (const t of BATTLE_PASS_TIERS) {
    const unlocked = t.tier <= prog.tier;
    const isCurrent = t.tier === prog.tier;
    const freeClaimed = save.battlePassFreeClaimed.includes(t.tier);
    const premClaimed = save.battlePassPremClaimed.includes(t.tier);
    const canFree = unlocked && !freeClaimed;
    const canPrem = unlocked && save.battlePassPremium && !premClaimed;
    if (canFree) claimableCount += 1;
    if (canPrem) claimableCount += 1;

    const row = document.createElement('div');
    row.className = `bp-tier-row${t.milestone ? ' is-milestone' : ''}${isCurrent ? ' is-current' : ''}`;
    row.innerHTML = `
      <div class="bp-tier-num${unlocked ? ' is-unlocked' : ''}${t.milestone ? ' is-milestone-num' : ''}">
        ${t.tier === 50 ? '★50' : t.tier}
      </div>
      <div class="bp-reward-cell${canFree ? ' is-ready' : ''}">
        <div class="bp-rew-head">
          ${iconSvg(t.free.icon, 'g-ico g-ico--sm')}
          <strong>${bpLabel(t.free.label)}</strong>
        </div>
        <button type="button" class="bp-claim-btn" data-bp-tier="${t.tier}" data-bp-track="free" ${canFree ? '' : 'disabled'}>
          ${freeClaimed ? (isTr ? 'ALINDI ✓' : 'CLAIMED ✓') : unlocked ? (isTr ? 'AL' : 'CLAIM') : isTr ? 'KİLİTLİ' : 'LOCKED'}
        </button>
      </div>
      <div class="bp-reward-cell bp-reward-cell--prem${canPrem ? ' is-ready' : ''}">
        <div class="bp-rew-head">
          ${iconSvg(t.prem.icon, 'g-ico g-ico--sm')}
          <strong>${bpLabel(t.prem.label)}</strong>
        </div>
        <button type="button" class="bp-claim-btn bp-claim-btn--prem" data-bp-tier="${t.tier}" data-bp-track="prem" ${canPrem ? '' : 'disabled'}>
          ${premClaimed ? (isTr ? 'ALINDI ✓' : 'CLAIMED ✓') : !save.battlePassPremium ? 'PREMIUM' : unlocked ? (isTr ? 'AL' : 'CLAIM') : isTr ? 'KİLİTLİ' : 'LOCKED'}
        </button>
      </div>
    `;
    if (isCurrent) currentRowEl = row;
    bpTiersList.appendChild(row);
  }

  const claimAllBtn = $<HTMLButtonElement>('bpClaimAllBtn');
  claimAllBtn.hidden = claimableCount === 0;
  claimAllBtn.textContent = `${isTr ? 'TÜMÜNÜ AL' : 'CLAIM ALL'} (${claimableCount})`;

  bpTiersList.querySelectorAll<HTMLButtonElement>('[data-bp-tier]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tierNum = Number(btn.dataset.bpTier);
      const track = btn.dataset.bpTrack as 'free' | 'prem';
      const def = BATTLE_PASS_TIERS.find((x) => x.tier === tierNum);
      if (!def) return;
      const rew = track === 'free' ? def.free : def.prem;
      if (engine.claimBattlePassReward(tierNum, track, rew.gold, rew.gems, rew.gearCards, rew.heroCards)) {
        renderBattlePassModal(false);
        refreshLobbyHeaderBadges();
        showToast(
          engine.getSave().lang === 'tr'
            ? `Kupa Bileti Sv.${tierNum}: ${rew.label} alındı!`
            : `Cup Pass T${tierNum}: ${bpLabel(rew.label)} claimed!`,
        );
      }
    });
  });

  if (autoScroll && currentRowEl) {
    requestAnimationFrame(() => {
      currentRowEl?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
  }
}

wireLightDismissDialog(battlePassDialog);
battlePassBtn.addEventListener('click', () => {
  renderBattlePassModal(true);
  openTopLayer(battlePassDialog);
});
$<HTMLButtonElement>('bpClaimAllBtn').addEventListener('click', () => {
  const save = engine.getSave();
  const prog = engine.getBattlePassProgress();
  let claimed = 0;
  for (const t of BATTLE_PASS_TIERS) {
    if (t.tier > prog.tier) break;
    if (!save.battlePassFreeClaimed.includes(t.tier)) {
      if (engine.claimBattlePassReward(t.tier, 'free', t.free.gold, t.free.gems, t.free.gearCards, t.free.heroCards)) {
        claimed += 1;
      }
    }
    if (save.battlePassPremium && !save.battlePassPremClaimed.includes(t.tier)) {
      if (engine.claimBattlePassReward(t.tier, 'prem', t.prem.gold, t.prem.gems, t.prem.gearCards, t.prem.heroCards)) {
        claimed += 1;
      }
    }
  }
  if (claimed > 0) {
    renderBattlePassModal(false);
    refreshLobbyHeaderBadges();
    showToast(`${claimed} Kupa Bileti ödülü toplandı!`);
  }
});
bpBuyPremiumBtn.addEventListener('click', () => {
  if (engine.unlockBattlePassPremium()) {
    renderBattlePassModal(false);
    refreshLobbyHeaderBadges();
    showToast('Kraliyet Bileti aktif! +200 Elmas bonus eklendi.');
  }
});

  $('heroSubtabRoster').addEventListener('click', () => {
    heroSubtab = 'roster';
    renderHeroesScreen();
  });
  $('heroSubtabCards').addEventListener('click', () => {
    heroSubtab = 'cards';
    renderHeroesScreen();
  });

  syncStoreButtons();
syncBattlePassBar();

// Boot directly into the Authentic Cup Heroes 5-Tab Home Lobby!
enterLobby('play');


// Live Visual Studio Bridge (http://localhost:5173/studio.html)
const STUDIO_STYLE_ID = 'kupaStudioLiveCss';
function applyStudioCss(cssText: string): void {
  let el = document.getElementById(STUDIO_STYLE_ID) as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement('style');
    el.id = STUDIO_STYLE_ID;
    document.head.appendChild(el);
  }
  el.textContent = cssText;
}

try {
  const savedStudioCss = localStorage.getItem('kupa_studio_css');
  if (savedStudioCss) applyStudioCss(savedStudioCss);
} catch {
  // Ignore storage errors
}

window.addEventListener('message', (ev) => {
  if (ev.origin !== window.location.origin || !ev.data || typeof ev.data !== 'object') return;
  const msg = ev.data as { type?: string; css?: string };
  if (msg.type === 'STUDIO_CSS' && typeof msg.css === 'string') {
    applyStudioCss(msg.css);
  } else if (msg.type === 'STUDIO_RELOAD') {
    window.location.reload();
  }
});

// ───────────────────────── Accounts & cloud save ─────────────────────────
const accountStatus = $('accountStatus');
const accountHint = $('accountHint');
const accountSignedOut = $('accountSignedOut');
const accountSignedIn = $('accountSignedIn');
let cloudPushTimer: number | null = null;
let cloudBusy = false;

function trLang(): boolean {
  return engine.getSave().lang === 'tr';
}

function renderAccountBox(): void {
  const isTr = trLang();
  $('accountTitle').textContent = isTr ? 'HESAP & BULUT KAYIT' : 'ACCOUNT & CLOUD SAVE';
  $('googleSignInBtn').querySelector('span')!.textContent = isTr ? 'Google ile Giriş' : 'Sign in with Google';
  $('appleSignInBtn').querySelector('span')!.textContent = isTr ? 'Apple ile Giriş' : 'Sign in with Apple';
  $('cloudBackupBtn').querySelector('span')!.textContent = isTr ? '☁ Şimdi Yedekle' : '☁ Back up now';
  $('cloudSignOutBtn').querySelector('span')!.textContent = isTr ? 'Çıkış Yap' : 'Sign out';
  const user = getCloudUser();
  accountSignedOut.hidden = !!user;
  accountSignedIn.hidden = !user;
  accountStatus.classList.toggle('is-on', !!user);
  if (!isCloudConfigured()) {
    accountStatus.textContent = isTr ? 'Sunucu ayarlanmadı' : 'Server not set up';
    accountHint.textContent = isTr
      ? 'Bulut kayıt yakında: hesabına bağlayınca oyunu silsen de ilerlemen geri gelecek.'
      : 'Cloud save coming soon: link your account to keep progress after reinstalling.';
  } else if (user) {
    accountStatus.textContent = user.email || user.name || (isTr ? 'Bağlı' : 'Linked');
    accountHint.textContent = isTr
      ? 'İlerlemen otomatik olarak buluta yedekleniyor.'
      : 'Your progress is backed up to the cloud automatically.';
  } else {
    accountStatus.textContent = isTr ? 'Giriş yapılmadı' : 'Not signed in';
    accountHint.textContent = isTr
      ? 'Hesabına bağla: oyunu silip yeniden yüklesen de ilerlemen geri gelir.'
      : 'Link your account: your progress comes back even after reinstalling.';
  }
}

function scheduleCloudPush(delayMs = 180000): void {
  if (!getCloudUser()) return;
  // Quota-friendly: at most one backup every few minutes (plus one when the app goes to background)
  if (cloudPushTimer !== null) return;
  cloudPushTimer = window.setTimeout(() => {
    cloudPushTimer = null;
    void pushCloudSave(engine.getSave()).catch(() => undefined);
  }, delayMs);
}

/** After sign-in: bring back the cloud save if it is newer, otherwise upload this device's progress. */
async function syncAfterSignIn(): Promise<void> {
  const isTr = trLang();
  const local = engine.getSave();
  const cloud = await pullCloudSave();
  if (cloud && cloud.save) {
    const cloudNewer = (cloud.savedAt ?? 0) > (local.lastSavedAt ?? 0);
    if (isFreshSave(local) || cloudNewer) {
      const ch = cloud.save.bestChapter ?? 1;
      const ok =
        isFreshSave(local) ||
        window.confirm(
          isTr
            ? `Bulutta kayıtlı ilerleme bulundu (Bölüm ${ch}, ${cloud.save.playerName || 'oyuncu'}). Bu cihaza yüklensin mi?`
            : `Cloud progress found (Chapter ${ch}, ${cloud.save.playerName || 'player'}). Load it on this device?`,
        );
      if (ok) {
        overwriteLocalSave(cloud.save);
        window.location.reload();
        return;
      }
    }
  }
  await pushCloudSave(engine.getSave());
}

async function handleSignIn(provider: 'google' | 'apple'): Promise<void> {
  const isTr = trLang();
  if (!isCloudConfigured()) {
    renderAccountBox();
    return;
  }
  if (cloudBusy) return;
  cloudBusy = true;
  accountStatus.textContent = isTr ? 'Bağlanıyor…' : 'Connecting…';
  try {
    await signIn(provider);
    renderAccountBox();
    await syncAfterSignIn();
    renderAccountBox();
  } catch (err) {
    console.warn('[cloud] sign-in failed', err);
    accountStatus.textContent = isTr ? 'Giriş başarısız' : 'Sign-in failed';
  } finally {
    cloudBusy = false;
  }
}

$('googleSignInBtn').addEventListener('click', () => void handleSignIn('google'));
$('appleSignInBtn').addEventListener('click', () => void handleSignIn('apple'));
$('cloudSignOutBtn').addEventListener('click', async () => {
  await pushCloudSave(engine.getSave()).catch(() => undefined);
  await signOutCloud();
  renderAccountBox();
});
$('cloudBackupBtn').addEventListener('click', async () => {
  const isTr = trLang();
  accountStatus.textContent = isTr ? 'Yedekleniyor…' : 'Backing up…';
  try {
    await pushCloudSave(engine.getSave());
    accountStatus.textContent = isTr ? 'Yedeklendi ✓' : 'Backed up ✓';
  } catch {
    accountStatus.textContent = isTr ? 'Yedekleme başarısız' : 'Backup failed';
  }
  window.setTimeout(renderAccountBox, 1800);
});

onSaveWritten(() => scheduleCloudPush());
document.addEventListener('visibilitychange', () => {
  if (document.hidden && getCloudUser()) void pushCloudSave(engine.getSave()).catch(() => undefined);
});
settingsDialog.addEventListener('toggle', () => {
  if (settingsDialog.open) renderAccountBox();
});
renderAccountBox();
void restoreSession().then((u) => {
  if (u) renderAccountBox();
});

// ───────────────────────── Boot: KRASCORE intro → game splash ─────────────────────────
(function runBootSequence(): void {
  const boot = document.getElementById('bootSplash');
  if (!boot) return;
  const studio = $('bootStudio');
  const game = $('bootGame');
  const fill = $('bootBarFill');
  const text = $('bootLoadText');
  const tip = $('bootTip');
  const isTr = engine.getSave().lang !== 'en';
  const TIPS = isTr
    ? [
        'İpucu: VUR çubuğunu ortada durdur, MÜKEMMEL vuruş +2 top kazandırır!',
        'İpucu: Her sezonda yeni düşmanlar ve 7 farklı boss seni bekliyor.',
        'İpucu: Kartlarını birleştirip kahramanını güçlendir.',
        'İpucu: Hesabını bağla, ilerlemen buluta yedeklensin.',
        'İpucu: Prenses Alana\'yı kurtarmak için 7 diyarı aş!',
      ]
    : [
        'Tip: Stop the STRIKE bar in the middle — a PERFECT hit earns +2 balls!',
        'Tip: Every season brings new enemies and 7 different bosses.',
        'Tip: Merge cards to power up your hero.',
        'Tip: Link your account to back up your progress.',
        'Tip: Cross 7 realms to rescue Princess Alana!',
      ];
  let tipIdx = Math.floor(Math.random() * TIPS.length);
  tip.textContent = TIPS[tipIdx];
  const tipTimer = window.setInterval(() => {
    tipIdx = (tipIdx + 1) % TIPS.length;
    tip.style.opacity = '0';
    window.setTimeout(() => {
      tip.textContent = TIPS[tipIdx];
      tip.style.opacity = '1';
    }, 280);
  }, 2600);

  const STUDIO_MS = 2700;
  const MIN_GAME_MS = 2300;
  const MAX_WAIT_MS = 14000;
  const t0 = performance.now();
  let gameShownAt = 0;
  let shown = 0;
  let leaving = false;

  const showGame = () => {
    if (gameShownAt) return;
    gameShownAt = performance.now();
    studio.classList.add('is-out');
    game.classList.add('is-in');
  };
  window.setTimeout(showGame, STUDIO_MS);
  studio.addEventListener('pointerdown', () => {
    if (performance.now() - t0 > 900) showGame();
  });

  const finish = () => {
    if (leaving) return;
    leaving = true;
    window.clearInterval(tipTimer);
    boot.classList.add('is-leaving');
    window.setTimeout(() => {
      boot.hidden = true;
      boot.remove();
    }, 600);
  };

  const tick = () => {
    if (leaving) return;
    const now = performance.now();
    const real = gothicAssets.progress();
    const sinceGame = gameShownAt ? now - gameShownAt : 0;
    // Smooth bar: never jumps ahead of real loading, but always moves a little
    const timeCap = gameShownAt ? Math.min(1, sinceGame / MIN_GAME_MS) : 0;
    const target = Math.min(real >= 0.999 ? 1 : real, timeCap);
    shown = Math.max(shown, shown + (target - shown) * 0.18);
    const pct = Math.round(shown * 100);
    fill.style.inlineSize = `${pct}%`;
    text.textContent = isTr ? `Yükleniyor… %${pct}` : `Loading… ${pct}%`;
    const done = gameShownAt && ((real >= 0.999 && sinceGame >= MIN_GAME_MS) || now - t0 > MAX_WAIT_MS);
    if (done && shown > 0.985) {
      fill.style.inlineSize = '100%';
      text.textContent = isTr ? 'Hazır!' : 'Ready!';
      window.setTimeout(finish, 380);
      return;
    }
    if (done) shown = Math.min(1, shown + 0.06);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();

// ───────────────────────── Pets ─────────────────────────
const petsDialog = $('petsDialog') as HTMLDialogElement;
const petsList = $('petsList');

let petsMsgTimer: number | null = null;
function setPetsMsg(msg: string, bad: boolean): void {
  const el = $('petsMsg');
  el.textContent = msg;
  el.classList.toggle('is-bad', bad);
  el.hidden = false;
  if (petsMsgTimer !== null) window.clearTimeout(petsMsgTimer);
  petsMsgTimer = window.setTimeout(() => {
    el.hidden = true;
  }, 2600);
}

function renderPets(): void {
  const save = engine.getSave();
  const isTr = save.lang === 'tr';
  $('petsTitle').textContent = isTr ? 'EVCİL DOSTLAR' : 'PETS';
  $('petsHint').textContent = isTr
    ? 'Bir pet seç: kalıcı bonus verir, savaşta her tur düşmana vurur ve birkaç turda bir ultisini kullanır.'
    : 'Pick a pet: permanent bonus, it hits a foe every turn and uses its ultimate every few turns.';
  const owned = save.ownedPets ?? [];
  const eggs = engine.getPetEggs();
  const eggHtml = eggs
    .map((eg) => {
      const def = PETS.find((p) => p.id === eg.pet);
      const left = eg.readyAt - Date.now();
      const ready = left <= 0;
      const mm = Math.max(0, Math.ceil(left / 60000));
      return `<div class="pet-card pet-egg">
        <div class="pet-egg-ico">🥚</div>
        <div class="pet-info">
          <div class="pet-name">${def ? (isTr ? def.nameTr : def.nameEn) : eg.pet} ${isTr ? 'Yumurtası' : 'Egg'}</div>
          <div class="pet-bonus">${ready ? (isTr ? 'Çatlamaya hazır!' : 'Ready to hatch!') : isTr ? `Kuluçkada · ${mm} dk kaldı` : `Incubating · ${mm} min left`}</div>
        </div>
        <button type="button" class="pet-btn ${ready ? 'pet-btn--use' : 'pet-btn--buy is-premium'}" data-egg="${eg.pet}" data-rush="${ready ? '0' : '1'}">${ready ? (isTr ? 'Çatlat!' : 'Hatch!') : `💎 ${EGG_RUSH_GEMS}`}</button>
      </div>`;
    })
    .join('');
  const foodHtml = `<div class="pet-food-row">🍖 ${isTr ? 'Ejder Yemi' : 'Dragon Treats'}: <b>${save.petFood ?? 0}</b> <span>${isTr ? '· Yem yoksa altınla beslenir' : '· Without treats, feeding costs gold'}</span></div>`;
  petsList.innerHTML = foodHtml + eggHtml + PETS.map((p) => {
    const has = owned.includes(p.id);
    const active = save.activePet === p.id;
    const afford = p.currency === 'money' ? true : p.currency === 'gold' ? save.gold >= p.cost : save.gems >= p.cost;
    const curIcon = p.currency === 'money' ? '' : p.currency === 'gold' ? iconSvg('coin', 'pet-cur') : iconSvg('gem', 'pet-cur');
    const priceTxt = p.currency === 'money' ? (p.priceLabel ?? '') : formatCompactNum(p.cost);
    let btn: string;
    const plv = engine.getPetLevel(p.id);
    const feedBtn = has
      ? plv >= PET_MAX_LEVEL
        ? `<span class="pet-lv-max">${isTr ? 'MAKS' : 'MAX'}</span>`
        : `<button type="button" class="pet-feed" data-feed="${p.id}">${(save.petFood ?? 0) >= petFoodCost(plv) ? `🍖 ${petFoodCost(plv)}` : `${iconSvg('coin', 'pet-cur')} ${formatCompactNum(petGoldCost(plv))}`} ${isTr ? 'Besle' : 'Feed'}</button>`
      : '';
    if (active) btn = `<button type="button" class="pet-btn pet-btn--active" data-pet-equip="${p.id}">${isTr ? '✓ Yanında' : '✓ Following'}</button>`;
    else if (has) btn = `<button type="button" class="pet-btn pet-btn--use" data-pet-equip="${p.id}">${isTr ? 'Yanına Al' : 'Equip'}</button>`;
    else if (p.earnOnly) btn = `<button type="button" class="pet-btn pet-btn--locked" disabled>${isTr ? '🔒 Donmuş Mağara’da' : '🔒 Frozen Cave'}</button>`;
    else
      btn = `<button type="button" class="pet-btn pet-btn--buy${p.premium ? ' is-premium' : ''}${afford ? '' : ' is-short'}" data-pet-buy="${p.id}"${afford ? '' : ' data-short="1"'}>${curIcon}<span>${priceTxt}</span></button>`;
    return `<div class="pet-card${active ? ' is-active' : ''}${p.premium ? ' is-premium' : ''}">
      <canvas class="pet-ico" width="128" height="128" data-pet-ico="${p.id}"></canvas>
      <div class="pet-info">
        <div class="pet-name">${isTr ? p.nameTr : p.nameEn}${has ? ` <span class="pet-lv">${isTr ? 'Sv.' : 'Lv.'}${plv}</span>` : ''}${p.premium && !p.earnOnly ? ' <span class="pet-premium">PREMIUM</span>' : ''}</div>
        <div class="pet-bonus">${isTr ? p.bonusTr : p.bonusEn}</div>
        <div class="pet-ult">${isTr ? 'Savaşır · Ulti' : 'Fights · Ult'}: <b style="color:${PET_COMBAT[p.id].color}">${isTr ? PET_COMBAT[p.id].ultTr : PET_COMBAT[p.id].ultEn}</b>${has && plv > 1 ? ` · ${isTr ? 'hasar' : 'dmg'} +%${(plv - 1) * 15}` : ''}</div>
        ${feedBtn}
      </div>
      ${btn}
    </div>`;
  }).join('');
  petsList.querySelectorAll<HTMLCanvasElement>('canvas[data-pet-ico]').forEach((c) => {
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    const def = PETS.find((p) => p.id === c.dataset.petIco);
    drawPet(ctx, c.dataset.petIco, 64, def?.look.fly ? 176 : 112, 0.3, 3.4, { moving: false });
  });
}

petsList.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const egg = t.closest<HTMLElement>('[data-egg]');
  if (egg?.dataset.egg) {
    const pet = egg.dataset.egg;
    const tr = engine.getSave().lang !== 'en';
    if (engine.hatchEgg(pet, egg.dataset.rush === '1')) {
      const def = PETS.find((p) => p.id === pet);
      playHatch(pet, tr, def ? (tr ? def.nameTr : def.nameEn) : pet, () => {
        refreshLobbyHeaderBadges();
        renderPets();
      });
    } else setPetsMsg(tr ? `Yeterli elmasın yok (💎 ${EGG_RUSH_GEMS}).` : `Not enough gems (💎 ${EGG_RUSH_GEMS}).`, true);
    return;
  }
  const feed = t.closest<HTMLElement>('[data-feed]');
  if (feed?.dataset.feed) {
    const tr = engine.getSave().lang !== 'en';
    const res = engine.feedPet(feed.dataset.feed);
    if (res === 'fed') {
      refreshLobbyHeaderBadges();
      renderPets();
      setPetsMsg(tr ? `Afiyet olsun! Seviye ${engine.getPetLevel(feed.dataset.feed)}.` : `Yum! Level ${engine.getPetLevel(feed.dataset.feed)}.`, false);
    } else setPetsMsg(tr ? 'Yeterli yem ya da altın yok.' : 'Not enough treats or gold.', true);
    return;
  }
  const buy = t.closest<HTMLElement>('[data-pet-buy]');
  const eq = t.closest<HTMLElement>('[data-pet-equip]');
  if (buy?.dataset.petBuy) {
    if (engine.buyPet(buy.dataset.petBuy)) {
      refreshLobbyHeaderBadges();
      renderPets();
      const def = PETS.find((p) => p.id === buy.dataset.petBuy);
      setPetsMsg(engine.getSave().lang === 'tr' ? `${def?.nameTr ?? 'Pet'} artık yanında!` : `${def?.nameEn ?? 'Pet'} now follows you!`, false);
    } else {
      const def = PETS.find((p) => p.id === buy.dataset.petBuy);
      const save = engine.getSave();
      if (def) {
        const have = def.currency === 'gold' ? save.gold : save.gems;
        const need = Math.max(0, def.cost - have);
        const tr = save.lang === 'tr';
        const cur = def.currency === 'gold' ? (tr ? 'altın' : 'gold') : (tr ? 'elmas' : 'gems');
        setPetsMsg(tr ? `Yetersiz ${cur}: ${formatCompactNum(need)} ${cur} daha lazım.` : `Not enough ${cur}: need ${formatCompactNum(need)} more.`, true);
      }
      buy.classList.remove('is-shake');
      void buy.offsetWidth;
      buy.classList.add('is-shake');
    }
  } else if (eq?.dataset.petEquip) {
    engine.equipPet(eq.dataset.petEquip);
    renderPets();
  }
});
$('petsBtn').addEventListener('click', () => {
  renderPets();
  openTopLayer(petsDialog);
});

// ───────────────────────── Between-wave random events ─────────────────────────
function showWaveEvent(ev: WaveEvent): void {
  const dlg = document.getElementById('eventDialog') as HTMLDialogElement | null;
  if (!dlg) return;
  const tr = engine.getSave().lang === 'tr';
  $('eventTitle').textContent = (tr ? ev.titleTr : ev.titleEn).toLocaleUpperCase(tr ? 'tr-TR' : 'en-US');
  $('eventDesc').textContent = tr ? ev.descTr : ev.descEn;
  $('evHero').className = `pf-hero ev-hero ev-hero--${ev.kind}`;
  $('eventIco').classList.remove('is-opening', 'is-burst');
  const sceneKind: SceneKind | null = ev.kind === 'cave' ? 'cave' : ev.kind === 'trap' ? ((ev.variant && ev.variant !== 'bridge' ? ev.variant : 'bridge') as SceneKind) : null;
  setSceneChapter(engine.getSave().chapter);
  if (sceneKind) {
    $('eventIco').innerHTML = `<canvas class="ev-trap-cv" width="186" height="138"></canvas>`;
    idleEventScene($('eventIco').querySelector('canvas') as HTMLCanvasElement, sceneKind, engine.getSave().selectedHero);
  } else if (ev.kind === 'dragon') {
    $('eventIco').innerHTML = `<div class="ev-emoji ev-emoji--dragon"><span>🐉</span></div>`;
  } else if (ev.kind === 'potion') {
    $('eventIco').innerHTML = `<div class="ev-emoji ev-emoji--potion"><span>🧪</span><i></i><i></i><i></i></div>`;
  } else if (ev.kind === 'loot' && ev.relics?.[0]) {
    const rd = getRelic(ev.relics[0]);
    $('eventIco').innerHTML = rd ? `<div class="ev-relic"><img src="./assets/gear/${rd.icon}.png" alt="" style="filter:hue-rotate(${rd.hue}deg) drop-shadow(0 0 14px rgba(255,80,80,.6))" /></div>` : MERCHANT_PX;
  } else if (ev.kind === 'secret') {
    $('eventIco').innerHTML = `<div class="ev-secret">${MERCHANT_PX}<div class="ev-secret-row">${(ev.relics ?? [])
      .map((id) => getRelic(id))
      .filter(Boolean)
      .map((rd) => `<img src="./assets/gear/${rd!.icon}.png" alt="" style="filter:hue-rotate(${rd!.hue}deg)" title="${tr ? rd!.nameTr : rd!.nameEn}" />`)
      .join('')}</div></div>`;
  } else if (ev.kind === 'trap') {
    $('eventIco').innerHTML = `<canvas class="ev-trap-cv" width="186" height="138"></canvas>`;
    const cv = $('eventIco').querySelector('canvas') as HTMLCanvasElement;
    whenTrapReady(() => drawTrapScene(cv, 'closed', engine.getSave().selectedHero, 0));
  } else $('eventIco').innerHTML = ev.kind === 'chest' ? CHEST_ART : MERCHANT_PX;
  if (ev.kind === 'chest') {
    const ccv = $('eventIco').querySelector('canvas.ev-chest-cv') as HTMLCanvasElement | null;
    if (ccv) idlePixelChest(ccv);
  }
  const res = $('eventResult');
  res.hidden = true;
  const box = $('eventChoices');
  box.innerHTML = '';
  // "Güç iksiri (15 top) +%15 Saldırı" -> label + ball-cost chip
  const fmt = (label: string): string => {
    const m = label.match(/\((\d+)\s*(top|balls?)\)/i) ?? label.match(/\(-(\d+)\s*(top|balls?)\)/i);
    const clean = label.replace(/\s*\(-?\d+\s*(top|balls?)\)\s*/i, ' ').trim();
    const esc = clean.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);
    return m ? `<span>${esc}</span><span class="ev-cost"><i></i>${m[1]}</span>` : `<span>${esc}</span>`;
  };
  ev.choices.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    const last = i === ev.choices.length - 1 && ev.choices.length > 1;
    b.className = 'ev-choice' + (i === 0 ? ' is-primary' : last && ev.kind !== 'chest' && ev.kind !== 'trap' ? ' is-skip' : '');
    // Secret merchant: show each relic's upside / downside under its button
    if (ev.kind === 'secret' && ev.relics?.[i]) {
      const rd = getRelic(ev.relics[i]);
      if (rd) b.title = tr ? `+ ${rd.plusTr} / − ${rd.minusTr}` : `+ ${rd.plusEn} / − ${rd.minusEn}`;
    }
    b.innerHTML = fmt(tr ? c.labelTr : c.labelEn);
    if (ev.kind === 'secret' && ev.relics?.[i]) {
      const rd = getRelic(ev.relics[i]);
      if (rd) b.innerHTML += `<small class="ev-relic-note">▲ ${tr ? rd.plusTr : rd.plusEn}<br>▼ ${tr ? rd.minusTr : rd.minusEn}</small>`;
    }
    b.addEventListener('click', () => {
      const hpBefore = engine.getHudSnapshot().heroHp;
      const msg = engine.resolveWaveEvent(i);
      box.innerHTML = '';
      const art = $('eventIco');
      // Trap: hero-specific jump / fall animation, the outcome text waits for it
      const trapCv = ev.kind === 'trap' ? (art.querySelector('canvas') as HTMLCanvasElement | null) : null;
      let trapAnim = !!trapCv && i === 0 && (!ev.variant || ev.variant === 'bridge') && ev.kind === 'trap';
      if (sceneKind) {
        const cv = art.querySelector('canvas') as HTMLCanvasElement | null;
        if (cv) {
          cv.dataset.playing = '1';
          const hurt = engine.getHudSnapshot().heroHp < hpBefore || /yakt|zehir|çarptı|burned|poison|hit you/i.test(msg);
          const st: SceneState = i !== 0 ? 'skip' : sceneKind === 'cave' ? 'success' : hurt ? 'fail' : 'success';
          animateEventScene(cv, sceneKind, st, engine.getSave().selectedHero, sceneKind === 'cave' ? 1400 : sceneKind === 'bridge' ? 1600 : 1150);
          if (st === 'fail') void evHaptics.heavy();
          trapAnim = true;
        }
      }
      if (trapCv && trapAnim && !sceneKind) {
        const fell = engine.getHudSnapshot().heroHp < hpBefore;
        animateTrap(trapCv, fell ? 'fail' : 'success', engine.getSave().selectedHero);
        if (fell) void evHaptics.heavy();
      }
      // Chest: shake -> burst of coins & light -> then the reward text
      const opening = ev.kind === 'chest' && i === 0;
      if (opening) {
        const ccv = art.querySelector('canvas.ev-chest-cv') as HTMLCanvasElement | null;
        if (ccv) openPixelChest(ccv);
        art.classList.remove('is-opening', 'is-burst');
        void art.offsetWidth;
        art.classList.add('is-opening');
        void evHaptics.light();
        window.setTimeout(() => {
          art.classList.remove('is-opening');
          art.classList.add('is-burst');
          sfxAudio.playFanfare();
          void evHaptics.medium();
          const hero = $('evHero');
          for (let k = 0; k < 18; k++) {
            const c = document.createElement('span');
            c.className = 'ev-coin';
            const a = (Math.PI * 2 * k) / 18 + Math.random() * 0.3;
            const r = 90 + Math.random() * 70;
            c.style.setProperty('--dx', `${Math.cos(a) * r}px`);
            c.style.setProperty('--dy', `${Math.sin(a) * r * 0.75 - 40}px`);
            c.style.animationDelay = `${Math.random() * 0.08}s`;
            hero.appendChild(c);
            window.setTimeout(() => c.remove(), 1300);
          }
        }, 720);
      }
      window.setTimeout(() => {
      res.textContent = msg;
      res.hidden = false;
      refreshLobbyHeaderBadges();
      const ok = document.createElement('button');
      ok.type = 'button';
      ok.className = 'ev-choice is-primary';
      ok.textContent = tr ? 'DEVAM' : 'CONTINUE';
      ok.addEventListener('click', () => {
        $('eventIco').classList.remove('is-opening', 'is-burst');
        void closeTopLayer(dlg);
      });
      box.appendChild(ok);
      }, opening ? 1250 : trapAnim ? (sceneKind === 'bridge' ? 1700 : sceneKind ? 1250 : 900) : 0);
    });
    box.appendChild(b);
  });
  openTopLayer(dlg);
}

// ───────────────────────── First-time tutorial (Eğitim) ─────────────────────────
interface TutStep {
  id: string;
  target?: string;
  tr: string;
  en: string;
  /** wait for the player to do the thing instead of pressing OK */
  waitFor?: () => boolean;
}
const TUT: Record<string, TutStep> = {
  walk: { id: 'walk', tr: 'Hoş geldin kahraman! Prenses Alana kaçırıldı. Kahramanın kendiliğinden ilerler; düşmanla karşılaşınca sıra tabanlı savaş başlar.', en: 'Welcome, hero! Princess Alana has been kidnapped. Your hero walks on their own; meeting foes starts a turn-based fight.' },
  strike: { id: 'strike', target: '#padAtk', tr: 'Senin sıran! Sağdaki VUR düğmesinin etrafındaki beyaz halka küçülüp büyür. Halka yeşile girince VUR’a bas; altın halkaya oturunca MÜKEMMEL: ×1.5 kritik!', en: 'Your turn! The white ring around STRIKE (right) grows and shrinks. Tap when it is on green; on the gold ring it’s PERFECT: ×1.5 crit!', waitFor: () => !engine.isWaitingForStrike() },
  parry: { id: 'parry', target: '#padDef', tr: 'Düşman saldırıyor! Soldaki SAVUN düğmesinin halkası daralır. Halka yeşile girince SAVUN’a bas = hasarın çoğunu engelle. Altın halkada MÜKEMMEL: hiç hasar almazsın!', en: 'An enemy is attacking! The ring around BLOCK (left) closes in. Tap when it reaches green to block most damage. On the gold ring it’s PERFECT: no damage at all!' },
  shop: { id: 'shop', target: '#shopCardsList', tr: 'Dalga bitti! Kazandığın toplarla kart al. Kartlar bu koşu boyunca kahramanını güçlendirir. Hazır olunca GEÇ’e bas.', en: 'Wave cleared! Spend your balls on cards. Cards power up your hero for this run. Press NEXT when ready.' },
  speed: { id: 'speed', target: '#speedBtn', tr: 'İpucu: Buradan oyunu x2 / x3 hızlandırabilirsin. OTO butonu savaşı senin yerine oynar (ama savuşturma yapamaz).', en: 'Tip: speed the game up to x2 / x3 here. AUTO plays for you (but it can’t parry).' },
  done: { id: 'done', tr: 'Eğitim tamam! Bölümü bitir; lobide ekipman, kahraman ve sandıklarla güçlenmeyi unutma. Bol şans!', en: 'Training complete! Finish the chapter, then power up with gear, heroes and chests in the lobby. Good luck!' },
};
let tutActive: string | null = null;
function tutSeen(id: string): boolean {
  const s = engine.getSave();
  return !!s.tutorialDone || (s.tutorialSeen ?? []).includes(id);
}
function tutMark(id: string): void {
  const s = engine.getSave();
  if (!s.tutorialSeen) s.tutorialSeen = [];
  if (!s.tutorialSeen.includes(id)) s.tutorialSeen.push(id);
  if (id === 'done') s.tutorialDone = true;
  engine.commitSave();
}
function closeTutorial(): void {
  document.getElementById('tutLayer')?.remove();
  document.querySelectorAll('.tut-focus').forEach((e) => e.classList.remove('tut-focus'));
  engine.setTutorialPause(false);
  tutActive = null;
}
function showTutorial(id: string): void {
  if (tutActive || tutSeen(id)) return;
  const step = TUT[id];
  if (!step) return;
  tutActive = id;
  tutMark(id);
  const tr = engine.getSave().lang !== 'en';
  const layer = document.createElement('div');
  layer.id = 'tutLayer';
  layer.className = 'tut-layer' + (step.waitFor ? ' is-passive' : '');
  const target = step.target ? (document.querySelector(step.target) as HTMLElement | null) : null;
  layer.innerHTML = `<div class="tut-bubble">
    <div class="tut-head"><span class="tut-badge">${tr ? 'EĞİTİM' : 'TRAINING'}</span><button type="button" class="tut-skip">${tr ? 'Eğitimi geç' : 'Skip training'}</button></div>
    <p>${tr ? step.tr : step.en}</p>
    ${step.waitFor ? '' : `<button type="button" class="tut-ok">${tr ? 'ANLADIM' : 'GOT IT'}</button>`}
  </div>`;
  document.body.appendChild(layer);
  const bubble = layer.querySelector('.tut-bubble') as HTMLElement;
  if (target && !target.hidden && target.offsetParent !== null) {
    target.classList.add('tut-focus');
    const r = target.getBoundingClientRect();
    const below = r.top < window.innerHeight * 0.45;
    bubble.style.top = below ? `${Math.min(window.innerHeight - 220, r.bottom + 14)}px` : '';
    bubble.style.bottom = below ? '' : `${Math.max(10, window.innerHeight - r.top + 14)}px`;
    bubble.classList.add(below ? 'arrow-up' : 'arrow-down');
  } else bubble.style.top = '22%';
  // Freeze the action while reading (not for "do it now" steps, where the game is already waiting)
  if (!step.waitFor) engine.setTutorialPause(true);
  layer.querySelector('.tut-ok')?.addEventListener('click', () => {
    closeTutorial();
    if (id === 'shop' && !tutSeen('speed')) window.setTimeout(() => showTutorial('speed'), 400);
  });
  layer.querySelector('.tut-skip')?.addEventListener('click', () => {
    const s = engine.getSave();
    s.tutorialDone = true;
    engine.commitSave();
    closeTutorial();
  });
  if (step.waitFor) {
    const iv = window.setInterval(() => {
      if (!document.getElementById('tutLayer') || step.waitFor!()) {
        window.clearInterval(iv);
        if (tutActive === id) closeTutorial();
      }
    }, 120);
  }
}
/** Called from the HUD sync: fire the right coach mark for what's on screen. */
function tutorialTick(hud: HudSnapshot): void {
  const s = engine.getSave();
  if (s.tutorialDone || tutActive || appMode !== 'battle' || hud.gameMode !== 'chapters') return;
  if (s.bestChapter > 2 && !(s.tutorialSeen ?? []).length) {
    s.tutorialDone = true; // veterans never see it
    return;
  }
  if (hud.phase === 'walk' && !tutSeen('walk')) showTutorial('walk');
  else if (hud.phase === 'combat' && engine.isWaitingForStrike() && !hud.autoBattle && !tutSeen('strike')) showTutorial('strike');
  else if (hud.phase === 'combat' && !hud.autoBattle && (engine.getParryCue() ?? 1) < 0.75 && !tutSeen('parry')) showTutorial('parry');
  else if (hud.phase === 'shop' && !tutSeen('shop')) showTutorial('shop');
  else if (hud.phase === 'chapter_clear' && !tutSeen('done')) showTutorial('done');
}

// ───────────────────────── Segmented wave bar (double waves show as split segments) ─────────────────────────
let lastWaveSegKey = '';
function renderWaveSegments(hud: HudSnapshot, displayWave: number): void {
  const host = document.querySelector('.ch-wave-ticks') as HTMLElement | null;
  if (!host) return;
  const max = hud.maxStages;
  const segmented = max > 0 && max <= 12;
  waveHeaderBox.classList.toggle('has-segments', segmented);
  if (!segmented) {
    if (lastWaveSegKey) host.innerHTML = '';
    lastWaveSegKey = '';
    return;
  }
  const doubles = hud.doubleWaves ?? [];
  const sub = hud.phase === 'shop' ? 1 : (hud.subWave ?? 1);
  const key = `${max}|${displayWave}|${sub}|${doubles.join(',')}|${hud.phase === 'shop'}`;
  if (key === lastWaveSegKey) return;
  lastWaveSegKey = key;
  let html = '';
  for (let w = 1; w <= max; w++) {
    const isBoss = w === max && hud.gameMode !== 'arena';
    const isMini = w === Math.ceil(max / 2) && max >= 10;
    const dbl = doubles.includes(w);
    const done = w < displayWave || (hud.phase === 'shop' && w === displayWave - 1);
    const cur = w === displayWave && hud.phase !== 'shop';
    const cls = ['wseg', done ? 'is-done' : '', cur ? 'is-cur' : '', isBoss ? 'is-boss' : '', isMini ? 'is-mini' : '', dbl ? 'is-double' : ''].filter(Boolean).join(' ');
    if (dbl) {
      const h1 = done || (cur && sub >= 2) ? ' is-done' : cur ? ' is-cur' : '';
      const h2 = done ? ' is-done' : cur && sub >= 2 ? ' is-cur' : '';
      html += `<span class="${cls}"><i class="wseg-half${h1}"></i><i class="wseg-half${h2}"></i></span>`;
    } else html += `<span class="${cls}"></span>`;
  }
  host.innerHTML = html;
}

// ───────────────────────── Trap event scene (pixel trap + the player's own hero) ─────────────────────────
const trapImg = new Image();
trapImg.src = './assets/ui/event-trap.png';
function whenTrapReady(fn: () => void): void {
  if (trapImg.complete && trapImg.naturalWidth > 0) fn();
  else trapImg.addEventListener('load', fn, { once: true });
}

/** closed = covered rickety bridge (spikes hidden) · success = hero landed across · fail = hero fell into the pit. p = 0..1 animation progress */
function drawTrapScene(cv: HTMLCanvasElement, state: 'closed' | 'success' | 'fail', heroId: HeroId, p: number): void {
  const ctx = cv.getContext('2d');
  if (!ctx) return;
  const U = 3; // one art pixel
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (cv.width !== 186 * dpr) {
    cv.width = 186 * dpr;
    cv.height = 138 * dpr;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, 186, 138);
  ctx.imageSmoothingEnabled = false;
  const P = (x: number, y: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x * U, y * U, w * U, h * U);
  };
  const bridgeIntact = state === 'closed' || (state === 'fail' && p < 0.42);
  ctx.drawImage(trapImg, 0, 0, 186, 138);
  if (bridgeIntact) {
    // Cover the open pit: darkness hides the spikes, an old plank bridge spans the gap
    P(16, 22, 30, 23, '#1b1311');
    for (let x = 17; x < 45; x++) if ((x * 7) % 5 === 0) P(x, 30 + ((x * 3) % 4), 1, 1, '#2a1d18');
    P(15, 21, 32, 4, '#1a0f0a');
    for (let k = 0; k < 7; k++) {
      const x = 16 + k * 4.4;
      const sag = Math.round(Math.sin((k / 6) * Math.PI) * 1.5);
      P(x, 21.5 + sag, 3.6, 2.5, k % 2 ? '#a16207' : '#b45309');
      P(x, 21.5 + sag, 3.6, 0.7, '#d97706');
      if (k === 3) P(x + 1.4, 22 + sag, 0.8, 2, '#3b1d0a'); // the crack that gives it away
    }
    P(15, 20.5, 32, 0.6, '#57340f'); // rope
    P(20, 20, 2, 1, '#4d7c0f');
    P(37, 20, 3, 1, '#65a30d');
  }
  const heroAt = (x: number, footY: number, rot: number, sc: number, flash = 0) => {
    ctx.save();
    ctx.translate(x, footY);
    ctx.rotate(rot);
    drawFullBodyHero(ctx, heroId, 0, 0, { walkPhase: 0.3, isWalking: false, attackAnim: 0, hitFlash: flash, scale: sc });
    ctx.restore();
  };
  if (state === 'closed') return;
  if (state === 'success') {
    // Jump arc from the left ledge to the right ledge
    const x = 8 * U + (53 - 8) * U * p;
    const y = 21 * U - Math.sin(p * Math.PI) * 30;
    if (p > 0.05 && p < 0.95) {
      ctx.globalAlpha = 0.5;
      for (let k = 1; k <= 3; k++) {
        const q = Math.max(0, p - k * 0.07);
        P((8 + 45 * q) - 0.5, (21 * U - Math.sin(q * Math.PI) * 30) / U - 6, 1, 1, '#fff');
      }
      ctx.globalAlpha = 1;
    }
    heroAt(x, y, p < 1 ? -0.25 * Math.sin(p * Math.PI) : 0, 0.7);
    if (p >= 1) {
      for (let k = 0; k < 4; k++) P(48 + k * 3, 6 + (k % 2) * 3, 1, 1, '#fde047');
    }
    return;
  }
  // fail: walk onto the bridge, it snaps, the hero drops into the pit
  if (p < 0.42) {
    const q = p / 0.42;
    heroAt(8 * U + (31 - 8) * U * q, 21.5 * U, 0, 0.7);
    return;
  }
  const q = Math.min(1, (p - 0.42) / 0.58);
  ctx.save();
  ctx.beginPath();
  ctx.rect(16 * U, 0, 30 * U, 45 * U);
  ctx.clip();
  heroAt(31 * U, 21.5 * U + q * q * 14 * U, -0.45 * q, 0.7, q > 0.9 ? 0.6 : 0);
  ctx.restore();
  // spikes back in front of the hero
  ctx.drawImage(trapImg, 17, 33, 28, 12, 17 * U, 33 * U, 28 * U, 12 * U);
  if (q >= 1) {
    // dizzy stars
    const t = performance.now() / 300;
    for (let k = 0; k < 3; k++) {
      const a = t + (k * Math.PI * 2) / 3;
      P(30 + Math.cos(a) * 4 - 0.5, 20 + Math.sin(a) * 1.4, 1, 1, '#fde047');
    }
  }
}

function animateTrap(cv: HTMLCanvasElement, state: 'success' | 'fail', heroId: HeroId): void {
  const t0 = performance.now();
  const dur = 850;
  const tick = (now: number) => {
    if (!cv.isConnected) return;
    const p = Math.min(1, (now - t0) / dur);
    drawTrapScene(cv, state, heroId, p);
    if (p < 1 || (state === 'fail' && now - t0 < 6000)) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// ───────────────────────── Clan (Klan) + clan duels ─────────────────────────
// Clans are switched off until after launch (code kept for later)
const FEATURE_CLANS = false;
if (FEATURE_CLANS) initGuildUi({
  engine,
  drawHero: (cv, id, sc, ph) => drawHeroOnCanvas(cv, id, sc, ph),
  drawBackdrop: (ctx, w, h, id, ch) => {
    drawLobbyBackdrop(ctx, w, h, id, ch);
  },
  isSignedIn: () => !!getCloudUser(),
  signIn: () => handleSignIn('google'),
  isTr: () => engine.getSave().lang !== 'en',
});

// ───────────────────────── Offline play (service worker) ─────────────────────────
// The web version downloads the whole game once; after that it opens without internet (metro!).
(() => {
  const isNativeApp = !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
  if (isNativeApp || !('serviceWorker' in navigator) || (location.protocol !== 'https:' && location.hostname !== 'localhost')) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js')
      .then(async () => {
        const reg = await navigator.serviceWorker.ready;
        reg.active?.postMessage('kk-sync');
        let polls = 0;
        const iv = window.setInterval(() => {
          if (++polls > 150) window.clearInterval(iv);
          navigator.serviceWorker.controller?.postMessage('kk-status');
        }, 4000);
        navigator.serviceWorker.addEventListener('message', (ev) => {
          const d = ev.data as { type?: string; have?: number; total?: number; version?: string };
          if (d?.type !== 'kk-status' || !d.total) return;
          if ((d.have ?? 0) < d.total) return;
          window.clearInterval(iv);
          try {
            if (localStorage.getItem('kk_offline_ready') === '1') return;
            localStorage.setItem('kk_offline_ready', '1');
          } catch {
            return;
          }
          showToast(engine.getSave().lang === 'en' ? 'The game is saved — you can now play offline!' : 'Oyun kaydedildi — artık internetsiz de oynayabilirsin!');
        });
      })
      .catch(() => undefined);
  });
})();

// ───────────────────────── iPhone home-screen app: use the whole screen ─────────────────────────
// iOS standalone + black-translucent status bar reports 100vh/100dvh WITHOUT the status bar,
// leaving an empty strip at the bottom. Size the game to the real screen instead.
(() => {
  const ua = navigator.userAgent;
  const isIos = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = (navigator as unknown as { standalone?: boolean }).standalone === true || window.matchMedia?.('(display-mode: standalone)').matches;
  if (!isIos || !standalone) return;
  const root = document.documentElement;
  root.classList.add('is-ios-app');
  const fit = (): void => {
    const portrait = window.innerHeight >= window.innerWidth;
    const full = portrait ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width);
    root.style.setProperty('--app-h', `${Math.max(window.innerHeight, full)}px`);
  };
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', () => window.setTimeout(fit, 300));
})();

// ───────────────────────── Full screen everywhere ─────────────────────────
// Android / desktop browsers: the Fullscreen API works after any tap, so every tap re-enters full screen.
// iPhone (Safari AND Chrome) has no Fullscreen API for pages — the only way is "Add to Home Screen",
// which opens the game as its own full-screen app. We show a step-by-step card for that.
(() => {
  const ua = navigator.userAgent;
  const isIos = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isIosChrome = isIos && /CriOS/.test(ua);
  const standalone =
    (navigator as unknown as { standalone?: boolean }).standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches;
  const isNativeApp = !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
  if (standalone || isNativeApp) return;

  const tr = () => engine.getSave().lang !== 'en';

  if (!isIos) {
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
    const canFs = typeof el.requestFullscreen === 'function' || typeof el.webkitRequestFullscreen === 'function';
    if (!canFs) return;
    const goFs = (): void => {
      const d = document as Document & { webkitFullscreenElement?: Element };
      if (d.fullscreenElement || d.webkitFullscreenElement) return;
      try {
        const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : (el.webkitRequestFullscreen?.(), undefined);
        void p?.then(() => {
          const so = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
          void so?.lock?.('portrait').catch(() => undefined);
        }).catch(() => undefined);
      } catch {
        /* not allowed right now */
      }
    };
    // Only real touch/mouse taps count as a user gesture for the Fullscreen API
    window.addEventListener('pointerup', goFs, { passive: true });
    window.addEventListener('touchend', goFs, { passive: true });
    return;
  }

  // iPhone / iPad: "Add to Home Screen" guide (Safari: share button at the bottom, Chrome: at the top right)
  try {
    const hideUntil = Number(localStorage.getItem('kk_a2hs_until') || '0');
    if (Date.now() < hideUntil) return;
  } catch {
    /* ignore */
  }
  const show = (): void => {
    if (document.querySelector('.a2hs-hint')) return;
    const t = tr();
    const where = isIosChrome
      ? t ? 'Sağ üstteki <i class="a2hs-share"></i> <b>Paylaş</b> düğmesine dokun' : 'Tap the <i class="a2hs-share"></i> <b>Share</b> button at the top right'
      : t ? 'Alttaki <i class="a2hs-share"></i> <b>Paylaş</b> düğmesine dokun' : 'Tap the <i class="a2hs-share"></i> <b>Share</b> button below';
    const bar = document.createElement('div');
    bar.className = `a2hs-hint${isIosChrome ? ' a2hs-hint--top' : ''}`;
    bar.innerHTML = `<img src="./icon-512.png" alt="" /><div><b>${t ? 'Tam ekran oyna!' : 'Play full screen!'}</b>
      <span>1. ${where}</span>
      <span>2. ${t ? '<b>Ana Ekrana Ekle</b>’yi seç (görmüyorsan listeyi aşağı kaydır)' : 'Choose <b>Add to Home Screen</b> (scroll the list if needed)'}</span>
      <span>3. ${t ? 'Ana ekrandaki <b>Kupa Krallığı</b> simgesinden aç' : 'Open <b>Kupa Krallığı</b> from your home screen'}</span></div><button type="button" aria-label="Kapat">✕</button>`;
    bar.querySelector('button')?.addEventListener('click', () => {
      bar.remove();
      try {
        localStorage.setItem('kk_a2hs_until', String(Date.now() + 2 * 864e5)); // ask again in 2 days
      } catch {
        /* ignore */
      }
    });
    document.body.appendChild(bar);
  };
  window.setTimeout(show, 3500);
  (window as unknown as { kkShowA2hs?: () => void }).kkShowA2hs = show;
})();

// ───────────────────────── Wide screens (tablet / computer): fill the screen height, no phone frame ─────────────────────────
(() => {
  const fit = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const root = document.documentElement;
    if (w < 520) {
      root.classList.remove('is-tablet');
      return;
    }
    const sc = Math.min(w / 430, h / 760);
    root.style.setProperty('--tab-scale', sc.toFixed(4));
    root.style.setProperty('--tab-h', `${Math.round(h / sc)}px`);
    root.classList.add('is-tablet');
  };
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', () => window.setTimeout(fit, 250));
})();

// ───────────────────────── Background music: menu theme + one track per map ─────────────────────────
window.setInterval(() => {
  const save = engine.getSave();
  music.setEnabled(save.soundEnabled !== false);
  music.playFor(appMode === 'battle', musicSeasonOf(appMode === 'battle' ? musicChapter : save.chapter).season);
}, 400);

// ───────────────────────── Settings: SFX & music volume sliders ─────────────────────────
(() => {
  const sfx = document.getElementById('sfxVolRange') as HTMLInputElement | null;
  const mus = document.getElementById('musicVolRange') as HTMLInputElement | null;
  const sfxVal = document.getElementById('sfxVolVal');
  const musVal = document.getElementById('musicVolVal');
  if (!sfx || !mus) return;
  const apply = () => {
    const save = engine.getSave();
    const sv = save.sfxVolume ?? 0.8;
    const mv = save.musicVolume ?? 0.6;
    sfxAudio.setVolume(sv);
    music.setVolume(mv);
    sfx.value = String(Math.round(sv * 100));
    mus.value = String(Math.round(mv * 100));
    sfx.style.setProperty('--p', `${sfx.value}%`);
    mus.style.setProperty('--p', `${mus.value}%`);
    if (sfxVal) sfxVal.textContent = `%${sfx.value}`;
    if (musVal) musVal.textContent = `%${mus.value}`;
    const tr = save.lang !== 'en';
    const l1 = document.getElementById('sfxVolLabel');
    const l2 = document.getElementById('musicVolLabel');
    if (l1) l1.textContent = tr ? 'Efekt Sesi' : 'Sound FX';
    if (l2) l2.textContent = tr ? 'Müzik' : 'Music';
  };
  const onInput = (which: 'sfx' | 'music') => () => {
    const save = engine.getSave();
    if (which === 'sfx') {
      save.sfxVolume = Number(sfx.value) / 100;
    } else save.musicVolume = Number(mus.value) / 100;
    apply();
  };
  sfx.addEventListener('input', onInput('sfx'));
  mus.addEventListener('input', onInput('music'));
  sfx.addEventListener('change', () => {
    engine.commitSave();
    sfxAudio.playBuyCard();
  });
  mus.addEventListener('change', () => engine.commitSave());
  apply();
})();
// ───────────────────────── Gem revive, profile, ball skins, mailbox, patch notes ─────────────────────────
const GEM_REVIVE_COST = 60;
const PATCH_ID = '2026-12-cave';

interface MailDef {
  id: string;
  tr: [string, string];
  en: [string, string];
  gold: number;
  gems: number;
  stones: number;
}
const MAILS: MailDef[] = [
  { id: 'welcome', tr: ['Kupa Krallığı’na hoş geldin!', 'Prenses Alana’yı kurtarma yolunda bol şans kahraman. Küçük bir hediye bıraktık.'], en: ['Welcome to Cup Kingdom!', 'Good luck rescuing Princess Alana, hero. Here is a small gift.'], gold: 500, gems: 50, stones: 0 },
  { id: 'tower-launch', tr: ['Kule, Dünya Boss’u ve Çöl!', 'Kahramanlar Kulesi ve Dünya Boss’u açıldı, Kavurucu Çöl seni bekliyor. Yıldız Uyanışı için S-Taşları bizden.'], en: ['Tower, World Boss and the Desert!', 'The Tower of Heroes and World Boss are live, and the Scorching Desert awaits. S-Stones for Star Awakening are on us.'], gold: 2000, gems: 150, stones: 5 },
  { id: 'modes-launch', tr: ['Yeni modlar geldi!', 'Sonsuz Dalga, Savaş Koşusu ve Meclis Arenası açıldı. Uyanış ve S-Ekipman için ilk S-Taşların bizden.'], en: ['New modes are here!', 'Endless Waves, Battle Rush and the Council Arena are live. Your first S-Stones for Ascension and S-Gear are on us.'], gold: 0, gems: 100, stones: 3 },
];

function unclaimedMailCount(): number {
  const c = engine.getSave().mailClaimed ?? [];
  return MAILS.filter((m) => !c.includes(m.id)).length;
}

function refreshMailDot(): void {
  const dot = document.getElementById('mailDot');
  if (!dot) return;
  const n = unclaimedMailCount();
  dot.hidden = n === 0;
  dot.textContent = String(n);
}

function openMailbox(): void {
  closeModeLayer('mailLayer');
  const save = engine.getSave();
  const tr = save.lang !== 'en';
  const claimed = save.mailClaimed ?? [];
  const layer = document.createElement('div');
  layer.id = 'mailLayer';
  layer.className = 'mode-layer';
  const items = MAILS.map((m) => {
    const done = claimed.includes(m.id);
    const t = tr ? m.tr : m.en;
    const rw = [m.gold ? `🪙 ${m.gold}` : '', m.gems ? `💎 ${m.gems}` : '', m.stones ? `S ${m.stones}` : ''].filter(Boolean).join(' · ');
    return `<div class="mail-item${done ? ' is-done' : ''}"><strong>${t[0]}</strong><p>${t[1]}</p>
      <div class="mail-foot"><span>${rw}</span><button type="button" class="mail-claim" data-id="${m.id}" ${done ? 'disabled' : ''}>${done ? (tr ? 'Alındı' : 'Claimed') : tr ? 'AL' : 'CLAIM'}</button></div></div>`;
  }).join('');
  layer.innerHTML = `<div class="mode-sheet"><div class="mode-title">${tr ? 'POSTA KUTUSU' : 'MAILBOX'}</div>${items}<button type="button" class="mode-close">${tr ? 'Kapat' : 'Close'}</button></div>`;
  document.body.appendChild(layer);
  layer.querySelector('.mode-close')?.addEventListener('click', () => closeModeLayer('mailLayer'));
  layer.addEventListener('click', (e) => {
    if (e.target === layer) closeModeLayer('mailLayer');
  });
  layer.querySelectorAll<HTMLButtonElement>('.mail-claim').forEach((b) =>
    b.addEventListener('click', () => {
      const m = MAILS.find((x) => x.id === b.dataset.id);
      if (m && engine.claimMail(m.id, m.gold, m.gems, m.stones)) {
        refreshMailDot();
        refreshLobbyUI();
        openMailbox();
      }
    }),
  );
}

function openProfile(): void {
  closeModeLayer('profileLayer');
  const save = engine.getSave();
  const tr = save.lang !== 'en';
  const el = leagueFor(ENDLESS_LEAGUES, save.endlessBest ?? 0);
  const al = leagueFor(ARENA_LEAGUES, save.arenaTrophies ?? 0);
  const ascended = Object.values(save.ascension ?? {}).filter((v) => (v ?? 0) > 0).length;
  const owned = save.ownedBallSkins ?? ['classic'];
  const cur = save.ballSkin ?? 'classic';
  const row = (k: string, v: string) => `<div class="prof-row"><span>${k}</span><b>${v}</b></div>`;
  const skins = BALL_SKINS.map((b) => {
    const has = owned.includes(b.id);
    return `<button type="button" class="skin-btn${cur === b.id ? ' is-on' : ''}" data-id="${b.id}" data-gems="${b.gems}">
      <i style="background:radial-gradient(circle at 35% 35%, #fff 0 18%, ${b.base} 20% 60%, ${b.rim} 62%)"></i>
      <span>${tr ? b.tr : b.en}</span><em>${cur === b.id ? (tr ? 'Kullanılıyor' : 'Equipped') : has ? (tr ? 'Kullan' : 'Use') : `💎 ${b.gems}`}</em></button>`;
  }).join('');
  const layer = document.createElement('div');
  layer.id = 'profileLayer';
  layer.className = 'mode-layer';
  layer.innerHTML = `<div class="mode-sheet">
    <div class="mode-title">${(save.playerName || (tr ? 'Kahraman' : 'Hero')).toLocaleUpperCase(tr ? 'tr-TR' : 'en-US')}</div>
    <div class="prof-grid">
      ${row(tr ? 'Güç' : 'Power', formatCompactNum(engine.getPlayerPower()))}
      ${row(tr ? 'En iyi bölüm' : 'Best chapter', String(save.bestChapter))}
      ${row(tr ? 'Sonsuz Dalga rekoru' : 'Endless best', `${save.endlessBest ?? 0} · ${tr ? el.tr : el.en}`)}
      ${row(tr ? 'Arena kupası' : 'Arena trophies', `${save.arenaTrophies ?? 0} · ${tr ? al.tr : al.en}`)}
      ${row(tr ? 'Kahramanlar' : 'Heroes', `${save.unlockedHeroes.length}/${HERO_LIST.length}`)}
      ${row(tr ? 'Uyanmış kahraman' : 'Ascended heroes', String(ascended))}
      ${row(tr ? 'S-Taşı' : 'S-Stones', String(save.sStones ?? 0))}
      ${row(tr ? 'Toplam koşu' : 'Runs played', String(save.runsPlayed ?? 0))}
    </div>
    <div class="mode-title mode-title--sm">${tr ? 'TOP GÖRÜNÜMÜ' : 'BALL SKIN'}</div>
    <div class="skin-grid">${skins}</div>
    <button type="button" class="mode-close">${tr ? 'Kapat' : 'Close'}</button>
  </div>`;
  document.body.appendChild(layer);
  layer.querySelector('.mode-close')?.addEventListener('click', () => closeModeLayer('profileLayer'));
  layer.addEventListener('click', (e) => {
    if (e.target === layer) closeModeLayer('profileLayer');
  });
  layer.querySelectorAll<HTMLButtonElement>('.skin-btn').forEach((b) =>
    b.addEventListener('click', () => {
      if (engine.buyOrEquipBallSkin(b.dataset.id!, Number(b.dataset.gems))) {
        refreshLobbyUI();
        openProfile();
      } else showToast(tr ? 'Yeterli elmas yok!' : 'Not enough gems!');
    }),
  );
}

function maybeShowPatchNotes(): void {
  const save = engine.getSave();
  if (save.seenPatch === PATCH_ID) return;
  const tr = save.lang !== 'en';
  const notes = tr
    ? ['GİZLİ BÖLÜM: Buzul Vadi’de buz çatlayabilir… Donmuş Mağara, Buz Ejderi ve yavru ejder pet!', 'Petler artık savaşıyor: her tur vuruyor, her birinin kendi ultisi var', 'Yeni olaylar: Gizemli İksir, Eşya Düştü (al/bırak), Gizli Tüccar, 4 farklı tuzak', 'Yukarıdan dalan yaratıklar: ekranda çıkan ZIPLA! tuşuna yetiş', 'Eşsiz silahlar (Kan Kılıcı…) kendi ultileriyle; okçulara Ok, büyücülere Mana Kristali', 'Kahraman hikâyeleri ve özel bosslar (S2 Bölüm 4: Buz Cadısı Morva)', 'Animasyonlar daha sakin, sandığın kapağı artık açılıyor']
    : ['SECRET AREA: the ice may crack in the Glacier Valley… Frozen Cave, Ice Dragon and a baby dragon pet!', 'Pets now fight: they hit every turn and each has its own ultimate', 'New events: Mystery Potion, Item Drop (take/leave), Secret Merchant, 4 kinds of traps', 'Diving creatures: catch the JUMP! button when it pops up', 'Unique weapons (Blood Sword…) with their own ultimates; Arrows for archers, Mana Crystals for casters', 'Hero stories and special bosses (S2 Ch4: Morva the Frost Witch)', 'Calmer animations, and the chest lid finally opens'];
  const layer = document.createElement('div');
  layer.id = 'patchLayer';
  layer.className = 'mode-layer';
  layer.innerHTML = `<div class="mode-sheet"><div class="mode-title">${tr ? 'YENİLİKLER' : 'WHAT’S NEW'}</div>
    <ul class="patch-list">${notes.map((n) => `<li>${n}</li>`).join('')}</ul>
    <button type="button" class="mode-go">${tr ? 'Harika!' : 'Great!'}</button></div>`;
  document.body.appendChild(layer);
  layer.querySelector('.mode-go')?.addEventListener('click', () => {
    engine.getSave().seenPatch = PATCH_ID;
    engine.commitSave();
    closeModeLayer('patchLayer');
  });
}

document.getElementById('mailBtn')?.addEventListener('click', () => openMailbox());
{
  const host = document.querySelector('#leaderboardDialog .pf-power');
  if (host) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pf-records-btn';
    b.id = 'pfRecordsBtn';
    b.textContent = engine.getSave().lang === 'en' ? 'Records & Ball Skins' : 'Rekorlar & Top Görünümü';
    host.appendChild(b);
    b.addEventListener('click', () => {
      (document.getElementById('leaderboardDialog') as HTMLDialogElement | null)?.close();
      openProfile();
    });
  }
}
{
  // Show "What's new" once, only when the player is idle in the lobby (never over loading or a battle).
  const isVeteran = engine.getSave().bestChapter > 1 || (engine.getSave().runsPlayed ?? 0) > 0;
  if (!isVeteran) engine.getSave().seenPatch = PATCH_ID;
  const iv = window.setInterval(() => {
    refreshMailDot();
    const loading = document.getElementById('bootSplash');
    const lobbyUp = appMode === 'lobby' && !lobbyScreen.hidden && (!loading || loading.hidden || getComputedStyle(loading).display === 'none');
    if (!lobbyUp) return;
    window.clearInterval(iv);
    if (isVeteran) maybeShowPatchNotes();
  }, 1200);
}

// ───────────────────────── Extra modes: picker + results ─────────────────────────
function closeModeLayer(id: string): void {
  document.getElementById(id)?.remove();
}

function openModesPicker(): void {
  closeModeLayer('modesLayer');
  const save = engine.getSave();
  const tr = save.lang !== 'en';
  const layer = document.createElement('div');
  layer.id = 'modesLayer';
  layer.className = 'mode-layer';
  const cards = MODE_LIST.map((m) => {
    const locked = save.bestChapter < m.unlockChapter;
    let stat = '';
    if (m.id === 'endless') {
      const best = save.endlessBest ?? 0;
      const lg = leagueFor(ENDLESS_LEAGUES, best);
      stat = `<span class="mode-stat">${tr ? 'Rekor' : 'Best'}: <b>${best}</b> · <b style="color:${lg.color}">${tr ? lg.tr : lg.en}</b></span>`;
    } else if (m.id === 'rush') {
      const today = save.rushDay === new Date().getFullYear() + '-' + (new Date().getMonth() + 1) + '-' + new Date().getDate() ? (save.rushRunsToday ?? 0) : 0;
      stat = `<span class="mode-stat">${tr ? 'Rekor' : 'Best'}: <b>${save.rushBest ?? 0}/25</b> · ${today === 0 ? (tr ? 'Günlük tam ödül hazır!' : 'Full daily reward ready!') : tr ? 'Bugün oynandı (ödül %25)' : 'Played today (25% reward)'}</span>`;
    } else if (m.id === 'tower') {
      const ti = engine.getTowerInfo();
      stat = `<span class="mode-stat">${tr ? 'Kayıt' : 'Checkpoint'}: <b>${tr ? 'Kat' : 'Floor'} ${ti.checkpoint}</b> · ${tr ? 'Bu hafta' : 'This week'} <b>${ti.best}/${TOWER_MAX_FLOOR}</b> · ${tr ? 'Rekor' : 'Best'} <b>${ti.allBest}</b></span>`;
    } else if (m.id === 'worldboss') {
      const wi = engine.getWorldBossInfo();
      const boss = engine.getWorldBossSpecies();
      stat = `<span class="mode-stat">${tr ? 'Bu haftanın boss’u' : 'This week'}: <b style="color:#FDE047">${tr ? boss.nameTr : boss.nameEn}</b> · ${tr ? 'Deneme' : 'Tries'} <b>${wi.tries}/${WB_DAILY_TRIES}</b> · ${tr ? 'Katman' : 'Layers'} <b>${wi.layers}</b></span>`;
    } else {
      const tro = save.arenaTrophies ?? 0;
      const lg = leagueFor(ARENA_LEAGUES, tro);
      stat = `<span class="mode-stat">🏆 <b>${tro}</b> · <b style="color:${lg.color}">${tr ? lg.tr : lg.en}</b> · ${tr ? 'Bilet' : 'Tickets'} ${engine.getArenaTicketsLeft()}/${ARENA_DAILY_TICKETS}</span>`;
    }
    const can = !locked && (m.id !== 'arena' || engine.getArenaTicketsLeft() > 0) && (m.id !== 'worldboss' || engine.getWorldBossInfo().tries > 0);
    const extra = m.id === 'worldboss' && !locked ? `<button type="button" class="mode-go mode-go--alt" data-wbpanel="1">${tr ? 'Sandıklar & Sıralama' : 'Chests & Ranking'}</button>` : '';
    return `<div class="mode-card mode-card--${m.id}${locked ? ' is-locked' : ''}">
      <div class="mode-card-head"><strong>${tr ? m.tr : m.en}</strong>${stat}</div>
      <p>${tr ? m.descTr : m.descEn}</p>
      <div class="mode-btns"><button type="button" class="mode-go" data-mode="${m.id}" ${can ? '' : 'disabled'}>${locked ? (tr ? `Bölüm ${m.unlockChapter}’te açılır` : `Unlocks at chapter ${m.unlockChapter}`) : m.id === 'tower' ? (tr ? `KAT ${engine.getTowerInfo().checkpoint}’DEN TIRMAN` : `CLIMB FROM ${engine.getTowerInfo().checkpoint}`) : tr ? 'BAŞLA' : 'START'}</button>${extra}</div>
    </div>`;
  }).join('');
  layer.innerHTML = `<div class="mode-sheet">
    <div class="mode-title">${tr ? 'OYUN MODLARI' : 'GAME MODES'}</div>
    ${cards}
    <button type="button" class="mode-close">${tr ? 'Kapat' : 'Close'}</button>
  </div>`;
  document.body.appendChild(layer);
  layer.querySelector('.mode-close')?.addEventListener('click', () => closeModeLayer('modesLayer'));
  layer.addEventListener('click', (e) => {
    if (e.target === layer) closeModeLayer('modesLayer');
  });
  layer.querySelector('[data-wbpanel]')?.addEventListener('click', () => {
    closeModeLayer('modesLayer');
    openWorldBossPanel();
  });
  layer.querySelectorAll<HTMLButtonElement>('.mode-go[data-mode]').forEach((b) =>
    b.addEventListener('click', () => {
      const mode = b.dataset.mode as ModeId;
      closeModeLayer('modesLayer');
      startModeFromLobby(mode);
    }),
  );
}

type ModeId = 'endless' | 'rush' | 'arena' | 'tower' | 'worldboss';

function formatWbTime(ms: number, tr: boolean): string {
  const h = Math.floor(ms / 3600000);
  const d = Math.floor(h / 24);
  return d > 0 ? (tr ? `${d}g ${h % 24}s` : `${d}d ${h % 24}h`) : tr ? `${h}s ${Math.floor((ms % 3600000) / 60000)}dk` : `${h}h ${Math.floor((ms % 3600000) / 60000)}m`;
}

function openWorldBossPanel(): void {
  closeModeLayer('wbLayer');
  const save = engine.getSave();
  const tr = save.lang !== 'en';
  const wi = engine.getWorldBossInfo();
  const boss = engine.getWorldBossSpecies();
  const layer = document.createElement('div');
  layer.id = 'wbLayer';
  layer.className = 'mode-layer';
  const chests = WB_TIERS.map((t, i) => {
    const got = wi.claimed.includes(i);
    const ready = !got && wi.layers >= t.layers;
    const pct = Math.min(100, Math.round((wi.layers / t.layers) * 100));
    return `<div class="wb-chest${got ? ' is-got' : ready ? ' is-ready' : ''}">
      <div class="wb-chest-top"><b>${t.layers} ${tr ? 'katman' : 'layers'}</b><span>${formatCompactNum(t.gold)} ${tr ? 'altın' : 'gold'} · 💎${t.gems}${t.stones ? ` · S ${t.stones}` : ''}</span></div>
      <div class="wb-bar"><i style="width:${pct}%"></i></div>
      <button type="button" class="wb-claim" data-tier="${i}" ${ready ? '' : 'disabled'}>${got ? (tr ? 'Alındı' : 'Claimed') : tr ? 'AL' : 'CLAIM'}</button>
    </div>`;
  }).join('');
  layer.innerHTML = `<div class="mode-sheet wb-sheet">
    <div class="mode-title">${tr ? 'DÜNYA BOSS’U' : 'WORLD BOSS'}</div>
    <div class="wb-boss-name">${tr ? boss.nameTr : boss.nameEn}</div>
    <div class="wb-sub">${tr ? 'Hafta bitimine' : 'Week ends in'} <b>${formatWbTime(msToWeekEnd(), tr)}</b> · ${tr ? 'Bugün kalan deneme' : 'Tries left today'} <b>${wi.tries}/${WB_DAILY_TRIES}</b></div>
    <div class="wb-me">${tr ? 'Bu haftaki hasarın' : 'Your damage this week'}: <b>${formatCompactNum(wi.damage)}</b> · ${tr ? 'En iyi vuruş' : 'Best attempt'}: <b>${formatCompactNum(wi.best)}</b></div>
    <div class="wb-section">${tr ? 'KRALLIK HEDEFİ' : 'KINGDOM GOAL'}</div>
    <div class="wb-global"><div class="wb-bar wb-bar--big"><i id="wbGlobalFill" style="width:0%"></i></div><span id="wbGlobalTxt">${tr ? 'Yükleniyor…' : 'Loading…'}</span></div>
    <div class="wb-section">${tr ? 'HAFTALIK SANDIKLAR' : 'WEEKLY CHESTS'}</div>
    ${chests}
    <div class="wb-section">${tr ? 'EN ÇOK HASAR (İLK 10)' : 'TOP DAMAGE (TOP 10)'}</div>
    <ol class="wb-top" id="wbTop"><li class="wb-empty">${tr ? 'Yükleniyor…' : 'Loading…'}</li></ol>
    <div class="mode-btns">
      <button type="button" class="mode-go" id="wbGo" ${wi.tries > 0 ? '' : 'disabled'}>${wi.tries > 0 ? (tr ? 'SALDIR!' : 'ATTACK!') : tr ? 'Yarın yine gel' : 'Come back tomorrow'}</button>
    </div>
    <button type="button" class="mode-close">${tr ? 'Kapat' : 'Close'}</button>
  </div>`;
  document.body.appendChild(layer);
  layer.querySelector('.mode-close')?.addEventListener('click', () => closeModeLayer('wbLayer'));
  layer.addEventListener('click', (e) => {
    if (e.target === layer) closeModeLayer('wbLayer');
  });
  layer.querySelector('#wbGo')?.addEventListener('click', () => {
    closeModeLayer('wbLayer');
    startModeFromLobby('worldboss');
  });
  layer.querySelectorAll<HTMLButtonElement>('.wb-claim').forEach((b) =>
    b.addEventListener('click', () => {
      if (engine.claimWorldBossTier(Number(b.dataset.tier))) {
        showToast(tr ? 'Sandık açıldı!' : 'Chest opened!');
        openWorldBossPanel();
      }
    }),
  );
  void fetchWorldBossBoard(weekKey()).then((board) => {
    const fill = document.getElementById('wbGlobalFill');
    const txt = document.getElementById('wbGlobalTxt');
    const top = document.getElementById('wbTop');
    if (!fill || !txt || !top) return;
    if (!board) {
      txt.textContent = tr ? 'Krallık hedefi ve sıralama için Ayarlar’dan giriş yap.' : 'Sign in from Settings to see the kingdom goal and ranking.';
      top.innerHTML = `<li class="wb-empty">${tr ? 'Giriş yapınca burada görünür.' : 'Shown once you sign in.'}</li>`;
      return;
    }
    const pct = Math.min(100, (board.totalLayers / WB_GLOBAL_LAYERS) * 100);
    fill.style.width = `${pct.toFixed(1)}%`;
    txt.textContent = `${formatCompactNum(board.totalLayers)} / ${formatCompactNum(WB_GLOBAL_LAYERS)} ${tr ? 'katman' : 'layers'}${pct >= 100 ? (tr ? ' · BOSS DÜŞTÜ!' : ' · BOSS DOWN!') : ''}`;
    top.innerHTML = board.top.length
      ? board.top.map((p, i) => `<li class="${p.me ? 'is-me' : ''}"><span>${i + 1}. ${escapeHtmlLite(p.name)}</span><b>${formatCompactNum(p.damage)}</b></li>`).join('')
      : `<li class="wb-empty">${tr ? 'Bu hafta henüz kimse vurmadı. İlk sen ol!' : 'Nobody has struck yet this week. Be the first!'}</li>`;
  });
}

function escapeHtmlLite(t: string): string {
  return t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

function startModeFromLobby(mode: ModeId): void {
  appMode = 'battle';
  setDeckDrawerOpen(false);
  chapterCompleteOverlay.hidden = true;
  lastBossWarnKey = '';
  lastIntroRenderKey = '';
  lastOpeningKey = '';
  lastResultPhase = '';
  lobbyScreen.hidden = true;
  battleScreen.hidden = false;
  battlePauseActions.hidden = false;
  engine.resizeCanvas();
  if (!engine.startMode(mode)) {
    enterLobby('play');
    const trL = engine.getSave().lang === 'tr';
    showToast(mode === 'worldboss' ? (trL ? 'Bugünkü denemelerin bitti! Yarın yine gel.' : 'No tries left today! Come back tomorrow.') : trL ? 'Bugünkü arena biletlerin bitti!' : 'No arena tickets left today!');
    return;
  }
  engine.renderNow();
}

function showModeResult(): void {
  const r = engine.getModeResult();
  if (!r) return;
  closeModeLayer('modeResult');
  const save = engine.getSave();
  const tr = save.lang !== 'en';
  const mi = MODE_LIST.find((m) => m.id === r.mode);
  let headline = '';
  if (r.mode === 'endless') headline = tr ? `${r.score}. dalgaya kadar dayandın!` : `You lasted ${r.score} waves!`;
  else if (r.mode === 'rush') headline = r.win ? (tr ? 'Koşuyu tamamladın!' : 'Rush complete!') : tr ? `${r.score}/25 dalga` : `${r.score}/25 waves`;
  else if (r.mode === 'tower') headline = r.win ? (tr ? 'Kulenin zirvesine çıktın!' : 'You reached the top of the tower!') : tr ? `${r.score}. kata kadar çıktın` : `You climbed to floor ${r.score}`;
  else if (r.mode === 'worldboss') {
    const hit = engine.lastWbHit;
    headline = tr ? `${formatCompactNum(r.score)} hasar verdin! (${hit?.layers ?? 0} katman)` : `You dealt ${formatCompactNum(r.score)} damage! (${hit?.layers ?? 0} layers)`;
    if (hit && hit.damage > 0) {
      engine.lastWbHit = null;
      void submitWorldBossHit(weekKey(), hit.damage, hit.layers, save.playerName ?? '');
    }
  } else headline = r.win ? (tr ? 'Arenayı kazandın!' : 'Arena victory!') : tr ? `${r.score}/3 tur kazandın` : `Won ${r.score}/3 rounds`;
  const chips = [
    r.gold ? `<span class="co-chip co-chip--gold"><i></i>+${formatCompactNum(r.gold)}</span>` : '',
    r.gems ? `<span class="co-chip co-chip--gem">💎 +${r.gems}</span>` : '',
    r.stones ? `<span class="co-chip co-chip--s">S +${r.stones}</span>` : '',
    r.trophies ? `<span class="co-chip co-chip--tro">🏆 ${r.trophies > 0 ? '+' : ''}${r.trophies}</span>` : '',
  ].join('');
  const layer = document.createElement('div');
  layer.id = 'modeResult';
  layer.className = 'mode-layer';
  layer.innerHTML = `<div class="mode-sheet mode-sheet--result ${r.win ? 'is-win' : ''}">
    <div class="mode-title">${mi ? (tr ? mi.tr : mi.en) : ''}</div>
    <div class="mode-headline">${headline}</div>
    ${r.record ? `<div class="mode-record">${tr ? 'YENİ REKOR!' : 'NEW RECORD!'}</div>` : ''}
    <div class="co-card-rewards">${chips}</div>
    ${r.mode === 'worldboss' ? `<button type="button" class="mode-go mode-go--alt mode-go--wb">${tr ? 'Sandıklar & Sıralama' : 'Chests & Ranking'}</button>` : ''}
    <button type="button" class="mode-go mode-go--home">${tr ? 'Lobiye Dön' : 'Back to Lobby'}</button>
  </div>`;
  document.body.appendChild(layer);
  layer.querySelector('.mode-go--home')?.addEventListener('click', () => {
    closeModeLayer('modeResult');
    enterLobby('play');
  });
  layer.querySelector('.mode-go--wb')?.addEventListener('click', () => {
    closeModeLayer('modeResult');
    enterLobby('play');
    openWorldBossPanel();
  });
}

document.getElementById('modesBtn')?.addEventListener('click', () => openModesPicker());

// Turkish glyphs (ğ ş İ …) live in the *-latin-ext font files, which the browser only fetches the
// first time such a letter is drawn. Load them up front so popups never flash a fallback glyph.
try {
  void document.fonts.load('400 24px "Titan One"', 'ğĞşŞİçÇöÖüÜ');
  void document.fonts.load('400 24px "TitanI"', 'İ');
  void document.fonts.load('800 16px "Baloo 2"', 'ğĞşŞİçÇöÖüÜ');
} catch {
  /* older WebViews */
}


// ───────────────────────── Settings: accessibility (game-feel) — shake strength & reduce flashing ─────────────────────────
(() => {
  const rng = document.getElementById('shakeRange') as HTMLInputElement | null;
  const val = document.getElementById('shakeVal');
  const btn = document.getElementById('reduceFlashBtn') as HTMLButtonElement | null;
  if (!rng || !btn) return;
  const apply = () => {
    const save = engine.getSave();
    const tr = save.lang !== 'en';
    const sv = save.shakeStrength ?? 0.8;
    rng.value = String(Math.round(sv * 100));
    rng.style.setProperty('--p', `${rng.value}%`);
    if (val) val.textContent = `%${rng.value}`;
    const on = !!save.reduceFlash;
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = on ? (tr ? 'Açık' : 'On') : tr ? 'Kapalı' : 'Off';
    const l1 = document.getElementById('shakeLabel');
    const l2 = document.getElementById('flashLabel');
    if (l1) l1.textContent = tr ? 'Ekran Sarsıntısı' : 'Screen Shake';
    if (l2) l2.textContent = tr ? 'Parlamaları Azalt' : 'Reduce Flashing';
  };
  rng.addEventListener('input', () => {
    engine.getSave().shakeStrength = Number(rng.value) / 100;
    apply();
  });
  rng.addEventListener('change', () => engine.commitSave());
  btn.addEventListener('click', () => {
    const save = engine.getSave();
    save.reduceFlash = !save.reduceFlash;
    engine.commitSave();
    apply();
  });
  apply();
})();
if (FEATURE_CLANS) window.setInterval(refreshClanBar, 2000);
