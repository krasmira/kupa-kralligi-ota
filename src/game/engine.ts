import { setBallSkin } from './renderer';
import { ARENA_DAILY_TICKETS, RIVAL_NAMES, TOWER_MAX_FLOOR, WB_DAILY_TRIES, WB_TIERS, daySeed, modeMaxStages, pickRivalHero, todayKey, weekIndex, weekKey } from './modes';
import { randomModifiers } from './modifiers';
import { applyAscension, applySPerk, ascensionStatMult, canSImbue, cardStars, rollSPerk, S_STONE_COST, getAscensionTiers } from './progression';
import { decorateEnemies, getChapterModifiers, has as hasBh, type ChapterModifier } from './modifiers';
import { BLEED_MULT, HERO_STATUS, POISON_ATK_PER_STACK, ROOT_MULT, bleedThreshold, emptyBoosts, st, type StatusBoosts } from './status';
import { ArcheryGame } from './archery';
import { PET_COMBAT, applyPetToBuild, getPet, petMaxHpMult, petWaveRegenPct, type PetId } from './pets';
import { getRelic, randomRelics, rollPotion } from './relics';
import { UNIQUES, type UniqueId } from './uniques';
import { st as stStatus } from './status';
import { BOSSES, getBossByName, pickSpecies, pickBoss, getSpecies, type CombatRole } from './species';
import { audio } from './audio';
import {
  CHAPTERS,
  CHEST_COST_GEMS,
  createOwnedGearItem,
  GEAR_SLOTS,
  getAvailableSkillCardsForHero,
  getGearMergeRequiredCount,
  getGearRarityPerk,
  getGearSecondaryStatBonus,
  getGearStatBonus,
  getGearUpgradeCost,
  getHeroCardsForHero,
  getHeroUpgradeCost,
  getRuneRerollCost,
  getText,
  HERO_CARD_MAX_LEVEL,
  HEROES,
  QUEST_DEFS,
  RARITY_META,
  RARITY_ORDER,
  rollGearRune,
  SILVER_CHEST_COST_GOLD,
  TALENT_DEFS,
  ACHIEVEMENTS,
  LOGIN_CALENDAR,
} from './data';
import { haptics } from './haptics';
import { pixelFx } from './pixelFx';
import { OriginalCupRenderer } from './renderer';
import { loadSave, writeSave } from './storage';
import {
  CUP_ICON_X,
  CUP_ICON_Y,
  GROUND_Y,
  HERO_HOME_X,
  STAGE_H,
  STAGE_W,
  STAGES_PER_CHAPTER,
  type BoardRamp,
  type CombatEnemy,
  type CupInsideBall,
  type DroppedBall,
  type EnemyKind,
  type FloatingText,
  type GamePhase,
  type GearRune,
  type GearSlot,
  type HeroId,
  type HudSnapshot,
  type Lang,
  type MultiplierGate,
  type OwnedGearItem,
  type Particle,
  type PlinkoPeg,
  type PlinkoSpinner,
  type PourBall,
  type PourTreasure,
  type Projectile,
  type CannonShot,
  type SkillCardDef,
  type SlashPoint,
  type SlashTarget,
  type SlashTargetKind,
  type SlicedHalf,
  type TowerBlock,
  type TowerBlockKind,
  type QuestId,
  type Rarity,
  type RunBuild,
  type SaveData,
  type ShopOffer,
  type TalentId,
  type GameMode,
  type ModeResult,
} from './types';

export type PetAttackStyle = 'dash' | 'dive' | 'pounce' | 'shoot' | 'beam' | 'breath' | 'phase' | 'hop' | 'buff';
/** How each pet attacks: basic move, and its ultimate. */
const PET_STYLE: Record<string, { basic: PetAttackStyle; ult: PetAttackStyle; shot?: string }> = {
  bee: { basic: 'dash', ult: 'dash' },
  snail: { basic: 'hop', ult: 'buff' },
  crow: { basic: 'dive', ult: 'dive' },
  emberskull: { basic: 'shoot', ult: 'breath', shot: 'fire' },
  ghost: { basic: 'phase', ult: 'buff' },
  eye: { basic: 'beam', ult: 'beam' },
  wolf: { basic: 'pounce', ult: 'pounce' },
  seabird: { basic: 'dive', ult: 'dive' },
  golddragon: { basic: 'shoot', ult: 'breath', shot: 'gold' },
  phoenix: { basic: 'dive', ult: 'buff' },
  icedragon: { basic: 'shoot', ult: 'breath', shot: 'ice' },
};
export type WaveEventKind = 'chest' | 'trap' | 'merchant' | 'potion' | 'loot' | 'secret' | 'cave' | 'dragon';
export interface WaveEvent {
  kind: WaveEventKind;
  /** trap flavour: bridge | swamp | rocks | altar */
  variant?: string;
  /** loot / secret merchant: relic ids on offer */
  relics?: string[];
  titleTr: string;
  titleEn: string;
  descTr: string;
  descEn: string;
  choices: { labelTr: string; labelEn: string }[];
}

interface EngineCallbacks {
  onHud: (hud: HudSnapshot) => void;
  onToast: (msg: string) => void;
  /** Dragon defeated: egg scene (pet id, or null if no new egg) */
  onEgg?: (pet: string | null) => void;
  /** A random between-wave event (chest, trap, wandering merchant). */
  onWaveEvent?: (ev: WaveEvent) => void;
}

// Hard cap on live physics balls (ball-ball collision is O(n²)); extra multiplications fold into ball weight.
const MAX_POUR_BALLS = 140;

const POUR_LAYOUTS = [
  { nameTr: 'ORTA YOL', nameEn: 'CENTER LANE' },
  { nameTr: 'SOL KANAT', nameEn: 'LEFT WING' },
  { nameTr: 'SAĞ KANAT', nameEn: 'RIGHT WING' },
  { nameTr: 'İKİZ ZİRVE', nameEn: 'TWIN PEAKS' },
];

// Multiplier board geometry: every row spans the whole arena, so each ball passes exactly one gate per row.
const POUR_ARENA_LEFT = 20;
const POUR_ARENA_RIGHT = STAGE_W - 20;
const POUR_ROW1_Y = 232;
const POUR_ROW2_Y = 430;

/** Global battle tempo (1 = original speed). */
const GAME_TEMPO = 1.0; // was 1.35 — players asked for calmer, more readable animations

const SKILL_CARD_ATK_PER_LV = 0.06;
/** Enemy melee wind-up (game seconds) — the parry tell. */
const WINDUP_SEC = 1.0;
/** Parry window: the closing ring must be inside this fraction (0..1) of the attack tell */
const PARRY_WINDOW = 0.5;
/** Frozen Cave: number of creature waves before the dragon */
const CAVE_WAVES = 5;
/** Dragon egg incubation (real time) */
export const EGG_HATCH_MS = 60 * 60 * 1000;
export const EGG_RUSH_GEMS = 60;
export const PET_MAX_LEVEL = 10;
export function petFoodCost(lv: number): number {
  return Math.ceil(lv / 2);
}
export function petGoldCost(lv: number): number {
  return 400 * lv;
}
const PARRY_PERFECT = 0.2;

export class OriginalCupEngine {
  private canvas: HTMLCanvasElement;
  private renderer: OriginalCupRenderer;
  private callbacks: EngineCallbacks;

  private save: SaveData = loadSave();
  private phase: GamePhase = 'walk';
  private stage = 1; // 1..10 -> displayed as "1-1", "1-2", ...

  // Walking & World Scroll State
  private scrollX = 0;
  private walkTimer = 0;
  private signpostX: number | null = null;
  private signpostLabel = '1-1';
  private walkElapsed = 0;
  private superEnergy = 0;
  private pendingEvent: WaveEvent | null = null;

  // Live Interactive Princess Intro Cutscene State
  private introBeat = 0;
  private princessX = 314;
  private bossCutsceneX = 520;

  // Hero State
  private heroX = HERO_HOME_X;
  private heroHp = 220;
  private heroMaxHp = 220;
  private heroWalkPhase = 0;
  private heroAttackAnim = 0;
  private heroHitFlash = 0;
  private heroSlashArc = 0;
  private heroMeleePhase: 'none' | 'forward' | 'back' = 'none';
  private heroMeleeTargetId: number | null = null;
  private heroMeleeDamage = 0;
  private heroMeleeCrit = false;

  private build: RunBuild = this.createBaseBuild(this.save.selectedHero);
  private pickedSkills: Record<string, number> = {};
  private cupBalls = 0;
  private cupPulse = 0;
  private cupInsideBalls: CupInsideBall[] = [];
  private runGoldEarned = 0;
  private runGemsEarned = 0;
  private revivesUsed = 0;

  // Combat State
  private nextId = 1;
  private enemies: CombatEnemy[] = [];
  private projectiles: Projectile[] = [];
  private droppedBalls: DroppedBall[] = [];
  private turn: 'hero' | 'enemy' = 'hero';
  private turnTimer = 0.4;
  private shotsLeft = 0;
  // Hero skill run-state
  // Active defence: tap right before an enemy hit lands to parry it
  private parryLockUntil = 0;
  /** Armed for the incoming hit (cue value at tap time) */
  private parryArmedCue: number | null = null;
  private parryFrom: { x: number; y: number } | null = null;
  private parryCue: number | null = null;
  private parryTipShown = false;
  // Wave challenge (small optional goal each wave -> bonus balls & gold)
  private waveGoal: { kind: 'perfect' | 'parry' | 'nohit'; need: number; got: number; failed: boolean } | null = null;
  private skAttackCount = 0;
  private skWaveAttacks = 0;
  private skOpenerReady = false;
  private skDodgeEmpowered = false;
  private skCritDodgeCharges = 0;
  private skShieldHp = 0;
  private skArmorStacks = 0;
  private skKillChainUsed = 0;
  private shotDelay = 0;
  private activeEnemyIdx = 0;
  private meleeDashPhase: 'none' | 'windup' | 'forward' | 'back' | 'step' = 'none';
  private windupLeft = 0;
  private meleeAttackerId: number | null = null;
  private autoBattle = false;
  private waitingForStrike = false;
  private strikeBarPos = 0.12;
  private strikeBarDir = 1;
  private pendingStrikeMult = 1;
  private pendingStrikeForceCrit = false;

  // Pour Contraption State
  private cupAimX = STAGE_W / 2;
  private cupTilt = 0;
  private pourStarted = false;
  private pourRemaining = 0;
  private pourEmitTimer = 0;
  private pourEmitIndex = 0;
  private pourCollected = 0;
  private pourGoldCollected = 0;
  private pourGemsCollected = 0;
  private pourLayoutIdx = 0;
  private pourEndGrace = 0;
  private pegs: PlinkoPeg[] = [];
  private ramps: BoardRamp[] = [];
  private spinners: PlinkoSpinner[] = [];
  private gates: MultiplierGate[] = [];
  private pourBalls: PourBall[] = [];
  private pourTreasures: PourTreasure[] = [];
  private collectorX = STAGE_W / 2;
  private collectorTargetX = STAGE_W / 2;
  private pourCombo = 0;
  /** Balls earned this wave from timed strikes (replaces the between-wave mini game) */
  private waveStrikeBalls = 0;
  /** Between-wave archery mini game (replaces the ball-drop board) */
  private archery: ArcheryGame | null = null;
  private pulseCooldown = 0;
  private pulseWaveAnim = 0;

  // Blade Slash Loot Mini-Game State (Fruit Ninja style!)
  private slashTargets: SlashTarget[] = [];
  private slicedHalves: SlicedHalf[] = [];
  private slashTrail: SlashPoint[] = [];
  private slashTimeLeft = 10;
  private slashDuration = 10;
  private slashSpawnTimer = 0;
  private slashWaveCount = 0;
  private slashSwipeCombo = 0;
  private slashComboTimer = 0;
  private slashBombFlash = 0;
  private slashLastX: number | null = null;
  private slashLastY: number | null = null;

  // Cannon Tower Knockdown Mini-Game State!
  private towerBlocks: TowerBlock[] = [];
  private cannonShots: CannonShot[] = [];
  private cannonBallsLeft = 6;
  private cannonAimX = STAGE_W / 2;
  private cannonAimY = 350;
  private cannonRecoil = 0;
  private cannonImpactRing = 0;
  private cannonImpactX = STAGE_W / 2;
  private cannonImpactY = 350;
  private cannonClearBonusGiven = false;

  // Card Shop State
  private shopOffers: ShopOffer[] = [];
  /** "Get all 3" ad only shows up now and then (max once per run) */
  private shopGetAllOffered = false;
  private runGetAllUsed = false;
  private rerollCost = 8;
  private shopPicked = false;
  private shopAutoAdvanceTimer: number | null = null;
  private runHeroCardWon: { cardId: string; newLevel: number } | null = null;
  private runGearDropWon: { slot: GearSlot; rarity: Rarity; autoUpgraded: boolean } | null = null;

  // FX
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private shakeMag = 0;
  private shakeX = 0;
  private shakeY = 0;
  private hitStopTimer = 0;
  /** Run-only status boosts from shop cards / chapter modifiers */
  private stBoost: StatusBoosts = emptyBoosts();
  private masteryStars = 0;
  private freeRerolls = 0;
  /** Active chapter rules (see modifiers.ts) */
  private mods: ChapterModifier[] = [];
  /** Double waves: the second group waits here and storms in once the first group falls */
  private reserveEnemies: CombatEnemy[] = [];
  private subWave = 1;
  private subWaveTotal = 1;
  /** Set by special modes (endless / rush) to override chapter rules */
  private modeModifiers: ChapterModifier[] | null = null;
  /** Which game mode the current run belongs to */
  private gameMode: GameMode = 'chapters';
  private modeSavedChapter: number | null = null;
  /** Tower: floor this run started on, rewards paid this run */
  private towerStart = 1;
  private towerRunGold = 0;
  private towerRunGems = 0;
  private towerRunStones = 0;
  private modeBaseChapter = 1;
  private waveKind: 'normal' | 'mini' | 'boss' = 'normal';
  private modeResult: ModeResult | null = null;
  /** Adaptive resolution: drops 1.5x → 1.0x backing store if the device can't hold ~45 fps in battle. */
  private dprCap = 1.5;
  private frameSamples: number[] = [];
  private lastFrameAt = 0;
  /** Game-feel: full-screen impact flash (0..1), capped at 3 bright flashes per second (WCAG 2.3.1) */
  private screenFlash = 0;
  private screenFlashColor = '#FFFFFF';
  private flashTimes: number[] = [];

  private speedMultiplier: 1 | 2 | 3 = 1;
  private paused = false;
  private rafId: number | null = null;
  private lastTs = 0;
  private elapsedSec = 0;
  private lastHudAt = 0;
  private dustTimer = 0;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.renderer = new OriginalCupRenderer(canvas);

    audio.setEnabled(this.save.soundEnabled);
    haptics.setEnabled(this.save.hapticsEnabled);

    this.resizeCanvas();
    window.addEventListener('resize', this.handleResize);
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  private handleResize = (): void => {
    this.resizeCanvas();
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.stopLoop();
    } else {
      this.lastTs = performance.now();
      this.startLoop();
    }
  };

  resizeCanvas(): void {
    // Pixel-art scene: 1.5x backing store is visually identical but ~27% fewer pixels to fill & upload than 1.75x.
    const dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    const w = Math.round(STAGE_W * dpr);
    const h = Math.round(STAGE_H * dpr);
    // Resizing a canvas wipes it (opaque canvas = solid black). Only resize when the
    // size really changed, and repaint in the same task so no black frame is ever shown.
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w;
    this.canvas.height = h;
    const ctx = this.canvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    try {
      this.render();
    } catch {
      /* renderer not ready yet */
    }
  }

  start(): void {
    this.startChapter(this.save.chapter);
  }

  pauseForLobby(): void {
    this.exitMode();
    this.paused = true;
    this.stopLoop();
  }

  getHeroPreviewStats(heroId: HeroId): { maxHp: number; atk: number; armorPct: number; bonusBalls: number } {
    const b = this.computeHeroBaseStats(heroId);
    return { maxHp: b.maxHp, atk: b.atk, armorPct: b.armorPct, bonusBalls: b.bonusBalls };
  }

  setPlayerName(rawName: string): string {
    const cleaned = rawName.trim().replace(/\s+/g, ' ').slice(0, 16) || 'KupaAvcısı';
    this.save.playerName = cleaned;
    this.save.playerNameSet = true;
    this.persist();
    this.emitHud(true);
    return cleaned;
  }

  getPlayerPower(): number {
    const st = this.getHeroPreviewStats(this.save.selectedHero);
    return Math.round(st.maxHp * 0.45 + st.atk * 4.2 + st.armorPct * 650 + this.save.bestChapter * 185 + this.save.bestStage * 18);
  }

  static readonly FREE_GIFT_COOLDOWN_MS = 12 * 60 * 60 * 1000;
  static readonly REWARD_TV_COOLDOWN_MS = 24 * 60 * 60 * 1000;

  getFreeGiftRemainingMs(): number {
    const last = this.save.lastFreeGiftAt ?? 0;
    return Math.max(0, last + OriginalCupEngine.FREE_GIFT_COOLDOWN_MS - Date.now());
  }

  canClaimDailyFreeGift(): boolean {
    return this.getFreeGiftRemainingMs() <= 0;
  }

  /** Free 250 gold, claimable once every 12 hours. */
  claimDailyFreeGift(): boolean {
    if (!this.canClaimDailyFreeGift()) return false;
    this.save.lastFreeGiftAt = Date.now();
    const today = new Date().toISOString().slice(0, 10);
    if (this.save.lastDailyClaimDate !== today) {
      this.save.lastDailyClaimDate = today;
      this.save.dailyStreak = (this.save.dailyStreak ?? 0) + 1;
    }
    this.save.gold += 250;
    this.persist();
    audio.playFanfare();
    void haptics.success();
    this.emitHud(true);
    return true;
  }

  // ── 7-DAY LOGIN CALENDAR ──
  private static todayKey(): string {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  }

  /** Index (0..6) of the next calendar day to claim, and whether it can be claimed today. */
  getLoginCalendarState(): { nextDay: number; canClaim: boolean } {
    const claimed = this.save.loginCalendarDay ?? 0;
    const canClaim = this.save.loginCalendarLastDate !== OriginalCupEngine.todayKey();
    // After the 7th day the cycle restarts on the next calendar day.
    const nextDay = claimed >= LOGIN_CALENDAR.length ? (canClaim ? 0 : LOGIN_CALENDAR.length - 1) : claimed;
    return { nextDay, canClaim };
  }

  claimLoginCalendar(): (typeof LOGIN_CALENDAR)[number] | null {
    const { nextDay, canClaim } = this.getLoginCalendarState();
    if (!canClaim) return null;
    const reward = LOGIN_CALENDAR[nextDay];
    this.save.loginCalendarDay = nextDay + 1;
    this.save.loginCalendarLastDate = OriginalCupEngine.todayKey();
    this.save.gold += reward.gold;
    this.save.gems += reward.gems;
    this.persist();
    audio.playFanfare();
    void haptics.success();
    this.emitHud(true);
    return reward;
  }

  // ── ACHIEVEMENTS ──
  getAchievementProgress(id: string): { current: number; target: number; claimed: boolean } {
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return { current: 0, target: 1, claimed: true };
    const claimed = (this.save.achievementsClaimed ?? []).includes(id);
    return { current: def.measure(this.save), target: def.target, claimed };
  }

  getClaimableAchievementsCount(): number {
    return ACHIEVEMENTS.filter((a) => {
      const p = this.getAchievementProgress(a.id);
      return !p.claimed && p.current >= p.target;
    }).length;
  }

  claimAchievement(id: string): number {
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return 0;
    const p = this.getAchievementProgress(id);
    if (p.claimed || p.current < p.target) return 0;
    this.save.achievementsClaimed = [...(this.save.achievementsClaimed ?? []), id];
    this.save.gems += def.gemReward;
    this.persist();
    audio.playFanfare();
    void haptics.success();
    this.emitHud(true);
    return def.gemReward;
  }

  getRewardTvRemainingMs(): number {
    const last = this.save.lastRewardTvAt ?? 0;
    return Math.max(0, last + OriginalCupEngine.REWARD_TV_COOLDOWN_MS - Date.now());
  }

  /** Daily Ödül TV reward, scaled to progress (≈ half a gold chest of gems + 2-4 silver chests of gold). */
  getRewardTvReward(): { gold: number; gems: number } {
    const ch = Math.max(1, this.save.bestChapter);
    return { gold: 300 + ch * 60, gems: 20 + Math.min(30, ch * 2) };
  }

  claimRewardTv(): { gold: number; gems: number } | null {
    if (this.getRewardTvRemainingMs() > 0) return null;
    const r = this.getRewardTvReward();
    this.save.lastRewardTvAt = Date.now();
    this.save.gold += r.gold;
    this.save.gems += r.gems;
    this.persist();
    audio.playFanfare();
    void haptics.success();
    this.emitHud(true);
    return r;
  }

  buyGoldWithGems(gemCost: number, goldAmount: number): boolean {
    if (this.save.gems < gemCost) return false;
    this.save.gems -= gemCost;
    this.save.gold += goldAmount;
    this.persist();
    audio.playBuyCard();
    void haptics.success();
    this.emitHud(true);
    return true;
  }

  /** Persist after UI-side save edits (guild membership, duel stats). */
  commitSave(): void {
    this.persist();
    this.emitHud(true);
  }

  grantStoreBundle(gold: number, gems: number): void {
    this.save.gold += gold;
    this.save.gems += gems;
    this.persist();
    audio.playFanfare();
    void haptics.success();
    this.emitHud(true);
  }

  buyStarterPack(): boolean {
    if (this.save.starterPackOwned) return false;
    this.save.starterPackOwned = true;
    this.save.gold += 2500;
    this.save.gems += 150;
    this.persist();
    audio.playFanfare();
    void haptics.success();
    this.emitHud(true);
    return true;
  }

  buyNoAdsPack(): boolean {
    if (this.save.noAdsOwned) return false;
    this.save.noAdsOwned = true;
    this.save.gems += 100;
    this.persist();
    audio.playFanfare();
    void haptics.success();
    this.emitHud(true);
    return true;
  }

  getBattlePassProgress(): { xp: number; tier: number; xpInTier: number; xpPerTier: number; maxTier: number } {
    const maxTier = 50;
    const xp =
      (this.save.stats.kills ?? 0) +
      (this.save.stats.bosses ?? 0) * 8 +
      (this.save.bestChapter - 1) * 20 +
      (this.save.bestStage - 1) * 4 +
      (this.save.stats.chests ?? 0) * 6 +
      16;

    // Realistic 50-tier progressive XP curve (fast early tiers, steady mid/late season)
    const tierCost = (t: number): number => (t <= 10 ? 25 : t <= 25 ? 40 : t <= 40 ? 60 : 85);
    let remaining = xp;
    let tier = 1;
    while (tier < maxTier) {
      const need = tierCost(tier);
      if (remaining < need) {
        return { xp, tier, xpInTier: remaining, xpPerTier: need, maxTier };
      }
      remaining -= need;
      tier += 1;
    }
    const lastNeed = tierCost(maxTier);
    return { xp, tier: maxTier, xpInTier: lastNeed, xpPerTier: lastNeed, maxTier };
  }

  unlockBattlePassPremium(): boolean {
    if (this.save.battlePassPremium) return false;
    this.save.battlePassPremium = true;
    this.save.gems += 200;
    this.persist();
    audio.playFanfare();
    void haptics.success();
    this.emitHud(true);
    return true;
  }

  claimBattlePassReward(
    tier: number,
    track: 'free' | 'prem',
    gold: number,
    gems: number,
    gearCards = 0,
    heroCards = 0,
  ): boolean {
    const prog = this.getBattlePassProgress();
    if (tier > prog.tier) return false;
    if (track === 'prem' && !this.save.battlePassPremium) return false;
    const arr = track === 'free' ? this.save.battlePassFreeClaimed : this.save.battlePassPremClaimed;
    if (arr.includes(tier)) return false;
    arr.push(tier);
    this.save.gold += gold;
    this.save.gems += gems;

    if (gearCards > 0) {
      const slots = Object.keys(this.save.gear) as GearSlot[];
      const pickSlot = slots[(tier + (track === 'prem' ? 3 : 0)) % slots.length];
      this.save.gear[pickSlot].cards += gearCards;
    }

    if (heroCards > 0) {
      if (!this.save.heroCards) this.save.heroCards = {};
      const pool = getHeroCardsForHero(this.save.selectedHero);
      for (let i = 0; i < heroCards; i++) {
        const nonMax = pool.filter((c) => (this.save.heroCards[c.id] ?? 0) < HERO_CARD_MAX_LEVEL);
        if (nonMax.length === 0) break;
        const chosen = nonMax[(tier + i) % nonMax.length];
        this.save.heroCards[chosen.id] = Math.min(HERO_CARD_MAX_LEVEL, (this.save.heroCards[chosen.id] ?? 0) + 1);
      }
    }

    this.persist();
    audio.playBuyCard();
    void haptics.success();
    this.emitHud(true);
    return true;
  }

  private seedCupInsideBalls(count: number): void {
    this.cupInsideBalls = [];
    const vis = Math.min(34, Math.max(4, count));
    for (let i = 0; i < vis; i++) {
      this.addInsideCupBall(i % 5 === 0 ? 'gold' : 'white');
    }
  }

  private addInsideCupBall(ballType: CupInsideBall['ballType']): void {
    if (this.cupInsideBalls.length >= 42) {
      this.cupInsideBalls.shift();
    }
    this.cupInsideBalls.push({
      ox: (Math.random() - 0.5) * 90,
      oy: -58 - Math.random() * 14,
      vx: (Math.random() - 0.5) * 70,
      vy: 45 + Math.random() * 40,
      r: ballType === 'white' ? 8.5 : 9.5,
      ballType,
    });
  }

  destroy(): void {
    this.stopLoop();
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleVisibility);
  }

  private startLoop(): void {
    if (this.rafId !== null) return;
    let skipToggle = false;
    const loop = (ts: number) => {
      this.rafId = requestAnimationFrame(loop);
      // 120/144 Hz phones: skip every other vsync → ~60 fps. Same look, half the GPU work, less heat & battery (thermal headroom).
      if (ts - this.lastFrameAt < 10) return;
      const interval = ts - this.lastFrameAt;
      this.lastFrameAt = ts;
      this.sampleFrame(interval);
      const rawDt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.update(rawDt);
      // Menu-like phases (card shop, results, paused) barely move: draw them at half rate to save battery.
      const calm = this.paused || this.phase === 'shop' || this.phase === 'chapter_clear' || this.phase === 'defeat';
      skipToggle = !skipToggle;
      if (calm && skipToggle) return;
      this.render();
    };
    this.rafId = requestAnimationFrame(loop);
  }

  /** Median frame interval over ~90 battle frames; if it's worse than ~42 fps, lower the canvas resolution once. */
  private sampleFrame(interval: number): void {
    if (this.dprCap <= 1 || this.paused || (this.phase !== 'combat' && this.phase !== 'walk')) return;
    if (interval > 120 || interval <= 0) return; // tab switch / hitch — not representative
    this.frameSamples.push(interval);
    if (this.frameSamples.length < 90) return;
    const sorted = this.frameSamples.slice().sort((a, b) => a - b);
    this.frameSamples.length = 0;
    const median = sorted[sorted.length >> 1];
    if (median > 24 && (window.devicePixelRatio || 1) > 1.05) {
      this.dprCap = 1;
      this.resizeCanvas();
    }
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private getGoldMultiplier(): number {
    const talentGold = (this.save.talents.goldGain ?? 0) * 0.12;
    const modGold = this.mods.reduce((a, m) => a * (m.goldMult ?? 1), 1);
    return (1 + talentGold + this.build.goldBonusPct) * modGold;
  }

  private computeHeroBaseStats(heroId: HeroId): {
    maxHp: number;
    atk: number;
    armorPct: number;
    bonusBalls: number;
    critBonus: number;
  } {
    const def = HEROES[heroId];
    const lv = this.save.heroLevels[heroId] ?? 1;
    let gearAtk = 0;
    let gearHp = 0;
    let gearArmor = 0;
    let gearBalls = 0;
    let gearCrit = 0;

    for (const slot of Object.keys(this.save.gear) as GearSlot[]) {
      const item = this.save.gear[slot];
      if (!item || item.equipped === false) continue;
      const val = getGearStatBonus(item);
      const secVal = getGearSecondaryStatBonus(item);
      const perk = getGearRarityPerk(slot, item.rarity, this.save.lang);
      if (slot === 'weapon' || slot === 'ring') {
        gearAtk += val;
        gearHp += secVal;
      } else if (slot === 'armor' || slot === 'helm') {
        gearHp += val;
        gearAtk += secVal;
      } else if (slot === 'boots') {
        gearArmor += val / 100;
        gearAtk += secVal;
      } else if (slot === 'amulet') {
        gearBalls += val;
        gearHp += secVal;
      }
      gearCrit += perk.critBonus;
      gearArmor += perk.armorBonus;
      gearBalls += perk.ballsBonus;

      // Apply rolled Gear Rune substat
      if (item.rune) {
        if (item.rune.stat === 'atk') gearAtk += item.rune.value;
        else if (item.rune.stat === 'hp') gearHp += item.rune.value;
        else if (item.rune.stat === 'armor') gearArmor += item.rune.value / 100;
        else if (item.rune.stat === 'crit') gearCrit += item.rune.value / 100;
        else if (item.rune.stat === 'balls') gearBalls += item.rune.value;
      }
    }

    const talAtk = (this.save.talents.atk ?? 0) * 6;
    const talHp = (this.save.talents.hp ?? 0) * 30;
    const talArmor = (this.save.talents.armor ?? 0) * 0.03;
    const talBalls = (this.save.talents.startBalls ?? 0) * 2;
    const talCrit = (this.save.talents.crit ?? 0) * 0.03;

    // Hero-specific collected Stat & Ability Cards
    let cardHpMult = 1;
    let cardAtkMult = 1;
    let cardArmor = 0;
    let cardBalls = 0;
    let cardCrit = 0;
    const heroCardsOwned = this.save.heroCards ?? {};
    for (const c of getHeroCardsForHero(heroId)) {
      const cLv = heroCardsOwned[c.id] ?? 0;
      if (cLv <= 0) continue;
      if (c.hpPctPerLv) cardHpMult += c.hpPctPerLv * cLv;
      if (c.atkPctPerLv) cardAtkMult += c.atkPctPerLv * cLv;
      if (c.kind === 'skill') cardAtkMult += SKILL_CARD_ATK_PER_LV * cLv; // skill cards = permanent power, abilities are bought in-run
      if (c.armorPctPerLv) cardArmor += c.armorPctPerLv * cLv;
      if (c.bonusBallsPerLv) cardBalls += c.bonusBallsPerLv * cLv;
      if (c.critPctPerLv) cardCrit += c.critPctPerLv * cLv;
    }

    const rawHp = def.baseHp * (1 + (lv - 1) * 0.16) + gearHp + talHp;
    const rawAtk = def.baseAtk * (1 + (lv - 1) * 0.16) + gearAtk + talAtk;

    const ascM = ascensionStatMult(this.save.ascension?.[heroId] ?? 0);
    return {
      maxHp: Math.round(rawHp * cardHpMult * ascM),
      atk: Math.round(rawAtk * cardAtkMult * ascM),
      armorPct: Math.min(0.65, gearArmor + talArmor + cardArmor),
      bonusBalls: gearBalls + talBalls + cardBalls,
      critBonus: talCrit + cardCrit + gearCrit,
    };
  }

  private createBaseBuild(heroId: HeroId): RunBuild {
    const base = this.computeHeroBaseStats(heroId);
    const b: RunBuild = {
      extraShots: 0,
      atkMult: 1,
      armorPct: base.armorPct,
      critChance: Math.min(0.85, 0.12 + base.critBonus),
      critMult: 1.85,
      lifestealPct: 0,
      ricochetCount: 0,
      headshotChance: 0,
      freezeChance: 0,
      dodgeChance: 0,
      thornsPct: 0,
      burnDamagePct: 0,
      goldBonusPct: 0,
      gateBoost: 0,
      ballsOnHit: 1,
      bonusCupBalls: base.bonusBalls,
      cardsBought: 0,
      sk: { waveVolley: 0, critEvery: 0, ramp: 0, cheatDeath: 0, waveShield: 0, bossDmg: 0, execute: 0, critDodge: 0, frozenBonus: 0, splash: 0, critHeal: 0, counter: 0, pctMaxHp: 0, armorStack: 0, rage: 0, killChain: 0, healOnKill: 0, superOnKill: 0, contagion: 0, stick: 0, opener: 0, dodgeEmpower: 0, mark: 0, perfectGold: 0, superGain: 0, weaken: 0, waveHeal: 0, burnBonus: 0 },
    };

    // Every run starts clean: no hero passives / collected abilities.
    // Base damage & HP come from hero level + equipped items (+ talents);
    // abilities (extra shot, ricochet, lifesteal, freeze…) are bought in-run from the shop.

    // Apply combat-specific Gear Rune substats (lifesteal, dodge, thorns, gold bonus)
    for (const slot of Object.keys(this.save.gear) as GearSlot[]) {
      const item = this.save.gear[slot];
      if (!item || item.equipped === false || !item.rune) continue;
      if (item.rune.stat === 'lifesteal') b.lifestealPct = Math.min(0.65, b.lifestealPct + item.rune.value / 100);
      else if (item.rune.stat === 'dodge') b.dodgeChance = Math.min(0.55, b.dodgeChance + item.rune.value / 100);
      else if (item.rune.stat === 'thorns') b.thornsPct += item.rune.value / 100;
      else if (item.rune.stat === 'gold') b.goldBonusPct += item.rune.value / 100;
    }

    return b;
  }

  startChapter(chapterNum: number): void {
    this.exitMode();
    this.startRun(chapterNum);
  }

  /** Leave a special mode and put the player's chapter pointer back. */
  exitMode(): void {
    if (this.modeSavedChapter !== null) {
      this.save.chapter = this.modeSavedChapter;
      this.modeSavedChapter = null;
      this.persist();
    }
    this.gameMode = 'chapters';
    this.modeModifiers = null;
  }

  getArenaTicketsLeft(): number {
    if (this.save.arenaDay !== todayKey()) return ARENA_DAILY_TICKETS;
    return Math.max(0, ARENA_DAILY_TICKETS - (this.save.arenaPlays ?? 0));
  }

  getModeResult(): ModeResult | null {
    return this.modeResult;
  }

  /** Start Endless / Rush / Arena. */
  startMode(mode: Exclude<GameMode, 'chapters'>): boolean {
    if (mode === 'arena') {
      if (this.getArenaTicketsLeft() <= 0) return false;
      if (this.save.arenaDay !== todayKey()) {
        this.save.arenaDay = todayKey();
        this.save.arenaPlays = 0;
      }
      this.save.arenaPlays = (this.save.arenaPlays ?? 0) + 1;
    }
    if (mode === 'worldboss') {
      this.wbRollover();
      if (this.getWorldBossTriesLeft() <= 0) return false;
      this.save.wbPlays = (this.save.wbPlays ?? 0) + 1;
    }
    if (mode === 'tower') this.towerRollover();
    if (mode === 'rush' && this.save.rushDay !== todayKey()) {
      this.save.rushDay = todayKey();
      this.save.rushRunsToday = 0;
    }
    this.exitMode();
    this.modeSavedChapter = this.save.chapter;
    this.gameMode = mode;
    this.modeResult = null;
    this.modeBaseChapter = Math.max(1, Math.min(CHAPTERS.length, this.save.bestChapter - (mode === 'endless' || mode === 'tower' ? 3 : mode === 'worldboss' ? 0 : 2)));
    this.modeModifiers = mode === 'rush' ? randomModifiers(daySeed(), 1) : [];
    if (mode === 'tower') {
      this.towerStart = Math.max(1, Math.min(TOWER_MAX_FLOOR, this.save.towerCheckpoint ?? 1));
      this.towerRunGold = 0;
      this.towerRunGems = 0;
      this.towerRunStones = 0;
      // Higher checkpoints start with the rules those floors would have collected
      const extra = Math.floor((this.towerStart - 1) / 10);
      if (extra > 0) this.modeModifiers = randomModifiers(weekIndex() * 13 + 5, Math.min(3, extra));
    }
    this.startRun(this.modeBaseChapter);
    return true;
  }

  private startRun(chapterNum: number): void {
    const clamped = Math.max(1, Math.min(CHAPTERS.length, chapterNum));
    this.save.chapter = clamped;
    this.save.runsPlayed = (this.save.runsPlayed ?? 0) + 1;
    this.stage = 1;
    this.scrollX = 0;
    pixelFx.clear();
    this.runGoldEarned = 0;
    this.runRelics = [];
    this.relicFx = new Map();
    this.caveStep = 0;
    this.caveSeenThisRun = false;
    this.caveLoot = { gold: 0, gems: 0, stones: 0 };
    this.heroFrozenTurns = 0;
    this.petTurns = 0;
    this.petActedThisTurn = false;
    this.petAnim = null;
    this.petHits = [];
    this.qte = null;
    this.qteNextAt = 0;
    this.runGemsEarned = 0;
    this.superEnergy = 0;
    this.runHeroCardWon = null;
    this.runGearDropWon = null;
    this.revivesUsed = 0;
    this.runGetAllUsed = false;
    this.skAttackCount = 0;
    this.skCritDodgeCharges = 0;

    const base = this.computeHeroBaseStats(this.save.selectedHero);
    this.build = this.createBaseBuild(this.save.selectedHero);
    this.stBoost = emptyBoosts();
    applyPetToBuild(this.build, this.save.activePet);
    applyAscension(this.save.selectedHero, this.save.ascension?.[this.save.selectedHero] ?? 0, this.build, this.stBoost);
    for (const slot of Object.keys(this.save.gear) as GearSlot[]) {
      const it = this.save.gear[slot];
      if (it && it.equipped !== false && it.sPerk) applySPerk(it.sPerk, this.build, this.stBoost);
    }
    const uq = this.getEquippedUnique();
    if (uq) UNIQUES[uq].apply(this.build);
    this.masteryStars = this.getHeroMasteryStars(this.save.selectedHero);
    this.freeRerolls = this.masteryStars >= 8 ? 1 : 0;
    this.pickedSkills = {};
    this.heroMaxHp = Math.round(base.maxHp * petMaxHpMult(this.save.activePet));
    this.heroHp = this.heroMaxHp;
    this.heroSlashArc = 0;
    this.heroMeleePhase = 'none';
    this.heroMeleeTargetId = null;
    this.cupBalls = Math.min(20, 6 + Math.floor(this.build.bonusCupBalls * 0.35));
    this.seedCupInsideBalls(this.cupBalls);
    this.setRunModifiers(this.modeModifiers ?? getChapterModifiers(clamped));
    if (this.masteryStars >= 12) {
      const excl = getAvailableSkillCardsForHero(this.save.selectedHero).filter((c) => c.heroOnly === this.save.selectedHero);
      const pick = excl[Math.floor(Math.random() * excl.length)];
      if (pick) {
        this.applyShopSkillEffect(pick.id);
        this.pickedSkills[pick.id] = (this.pickedSkills[pick.id] ?? 0) + 1;
      }
    }

    this.particles = [];
    this.floatingTexts = [];
    this.droppedBalls = [];
    this.projectiles = [];
    this.paused = false;

    this.persist();
    // Only play the Princess kidnapping intro cutscene at the start of each Season (Ch 1, 16, 31, 46, 61)
    if ((clamped - 1) % 15 === 0 && this.gameMode === 'chapters') {
      this.beginIntroStory();
    } else {
      this.beginWalkToStage(1);
    }
    this.lastTs = performance.now();
    this.renderNow();
    this.startLoop();
  }

  reviveFromAd(): void {
    if (this.phase !== 'defeat') return;
    audio.unlock();
    this.revivesUsed += 1;
    this.heroHp = this.heroMaxHp;
    this.cupBalls += 15;
    this.heroHitFlash = 0;
    this.heroMeleePhase = 'none';
    this.heroMeleeTargetId = null;
    this.heroX = HERO_HOME_X;
    this.projectiles = [];

    // Push alive enemies back and give hero the first turn on revival!
    for (const e of this.enemies) {
      if (!e.dead) {
        e.x = Math.min(STAGE_W - 44, Math.max(e.homeX, e.x + 115));
        e.hitFlash = 0.6;
      }
    }
    this.turn = 'hero';
    this.turnTimer = 0.45;
    this.meleeDashPhase = 'none';
    this.meleeAttackerId = null;

    this.shakeMag = 7;
    this.spawnParticles(this.heroX, GROUND_Y - 32, '#4ADE80', 22, 185);
    this.spawnParticles(this.heroX, GROUND_Y - 32, '#FACC15', 14, 145);
    this.floatingTexts.push({
      x: this.heroX + 18,
      y: GROUND_Y - 82,
      vy: -36,
      text: this.save.lang === 'tr' ? 'CANLANDIN!' : 'REVIVED!',
      color: '#4ADE80',
      scale: 1.25,
      life: 1.15,
      maxLife: 1.15,
    });

    this.phase = 'combat';
    this.paused = false;
    this.lastTs = performance.now();
    audio.playFanfare();
    void haptics.heavy();
    this.emitHud(true);
  }

  private beginIntroStory(): void {
    this.phase = 'intro_story';
    this.introBeat = 0;
    this.heroX = 132;
    this.princessX = 298;
    this.bossCutsceneX = 530;
    this.enemies = [];
    this.projectiles = [];
    this.droppedBalls = [];
    this.emitHud(true);
  }

  advanceIntroStory(): void {
    if (this.phase !== 'intro_story') return;
    audio.unlock();
    this.introBeat += 1;
    if (this.introBeat === 2) {
      // Dramatic Boss Ambush!
      this.shakeMag = 9;
      this.spawnParticles(this.princessX + 26, GROUND_Y - 28, '#A855F7', 18, 175);
      audio.playAttack();
      void haptics.heavy();
    } else if (this.introBeat === 3) {
      // Hero steps forward ready to fight as Boss drags Princess away!
      this.heroAttackAnim = 1;
      this.spawnParticles(this.princessX, GROUND_Y - 24, '#C084FC', 14, 150);
      audio.playAttack();
      void haptics.medium();
    } else if (this.introBeat >= 4) {
      this.beginWalkToStage(1);
      return;
    }
    this.emitHud(true);
  }

  skipIntroStory(): void {
    if (this.phase !== 'intro_story') return;
    audio.unlock();
    this.beginWalkToStage(1);
  }

  selectChapter(chapterNum: number): boolean {
    if (chapterNum < 1 || chapterNum > Math.min(CHAPTERS.length, this.save.bestChapter)) return false;
    this.startChapter(chapterNum);
    return true;
  }

  // PHASE 0: HERO PHYSICALLY WALKS FORWARD ALONG THE ROAD TO 1-1, 1-2, 1-3...
  /**
   * Difficulty curve: breezy & welcoming in early chapters/waves (Ch 1-2, Waves 1-4),
   * ramping sharply in mid-game (Ch 3+, Waves 5-10) so rewarded ads (3-Card All, Revive, Ödül TV) feel genuinely valuable!
   */
  private getEnemyDifficultyScale(chap: number, stageNum: number): number {
    // Difficulty curve (tuned with an automated progression bot):
    //  - Ch 1 is the player's first impression: winnable even with zero strike timing.
    //  - Ch 3..22 ramps at x1.24 per chapter.
    //  - Ch 23..36 softens to x1.12, then x1.04 afterwards. Permanent upgrades grow roughly
    //    linearly, so a pure x1.24 exponential became an impassable wall around Ch 30.
    const RAMP_END = 22;
    const MID_END = 36;
    let chapScale: number;
    if (chap === 1) chapScale = 0.55;
    else if (chap === 2) chapScale = 0.9;
    else if (chap <= RAMP_END) chapScale = Math.pow(1.24, chap - 2);
    else {
      const rampTop = Math.pow(1.24, RAMP_END - 2);
      const midSteps = Math.min(chap, MID_END) - RAMP_END;
      const lateSteps = Math.max(0, chap - MID_END);
      chapScale = rampTop * Math.pow(1.12, midSteps) * Math.pow(1.04, lateSteps);
    }
    // Playtest feedback: the hero felt far too strong. Extra pressure, strongest in the
    // opening chapters (where the player snowballs fastest), easing to +60% from Ch 15 on.
    const boost = chap >= 15 ? 1.5 : 2.0 - ((chap - 1) / 14) * 0.5;
    chapScale *= boost;
    if (chap === 1) chapScale = 0.8; // tough but fair first chapter
    const waveScale =
      stageNum <= 4
        ? 1 + (stageNum - 1) * 0.14
        : 1 + (stageNum - 1) * 0.24 + (stageNum - 4) * 0.08;
    return chapScale * waveScale;
  }

  private beginWalkToStage(stageNum: number): void {
    this.stage = stageNum;
    this.waveStrikeBalls = 0;
    // Healing pets top the hero up a little before every new wave
    const regen = petWaveRegenPct(this.save.activePet);
    if (regen > 0 && stageNum > 1 && this.heroHp > 0 && this.heroHp < this.heroMaxHp) {
      const heal = Math.max(1, Math.round(this.heroMaxHp * regen));
      this.heroHp = Math.min(this.heroMaxHp, this.heroHp + heal);
      this.floatingTexts.push({
        x: this.heroX,
        y: GROUND_Y - 96,
        vy: -28,
        text: `+${heal}`,
        color: '#4ADE80',
        scale: 1,
        life: 1,
        maxLife: 1,
      });
    }
    if (this.gameMode === 'chapters' && this.save.chapter >= this.save.bestChapter && stageNum > this.save.bestStage) {
      this.save.bestStage = stageNum;
      this.persist();
    }
    this.phase = 'walk';
    this.walkElapsed = 0;
    this.walkTimer = 1.45;
    this.heroX = HERO_HOME_X;
    this.signpostX = STAGE_W + 40;
    this.signpostLabel = `${this.save.chapter}-${stageNum}`;
    this.enemies = [];
    this.projectiles = [];
    this.droppedBalls = [];
    this.meleeDashPhase = 'none';
    this.meleeAttackerId = null;

    if (this.caveStep > 0) {
      this.signpostLabel = this.save.lang === 'tr' ? 'MAĞARA' : 'CAVE';
      this.spawnCaveWave();
      this.emitHud(true);
      return;
    }
    if (this.gameMode === 'worldboss') {
      this.waveKind = 'boss';
      this.spawnWorldBoss();
      this.emitHud(true);
      return;
    }
    if (this.gameMode === 'arena') {
      this.waveKind = 'boss';
      this.spawnArenaRival(stageNum);
      decorateEnemies(this.enemies, this.mods, this.save.chapter, 10);
      this.emitHud(true);
      return;
    }
    stageNum = this.modeWaveMapping(stageNum);
    this.waveKind = stageNum === STAGES_PER_CHAPTER ? 'boss' : stageNum === 5 ? 'mini' : 'normal';

    const chap = this.save.chapter;
    const chapDef = CHAPTERS[(chap - 1) % CHAPTERS.length];
    const scale = this.getEnemyDifficultyScale(chap, stageNum);
    const isMajorBoss = stageNum === STAGES_PER_CHAPTER;
    const isMiniBoss = stageNum === 5;

    if (isMajorBoss || isMiniBoss) {
      const kind: EnemyKind = isMajorBoss ? 'boss_golem' : 'boss_troll';
      const bsp = pickBoss(chap, isMajorBoss);
      void chapDef;
      const nameTr = bsp.nameTr;
      const nameEn = bsp.nameEn;
      this.enemies.push({
        id: this.nextId++,
        kind,
        speciesId: bsp.id,
        isBoss: true,
        nameTr,
        nameEn,
        x: 332 + 215,
        homeX: 332,
        y: GROUND_Y + 20,
        hp: Math.round((isMajorBoss ? 440 : 270) * scale * bsp.hpMult),
        maxHp: Math.round((isMajorBoss ? 440 : 270) * scale * bsp.hpMult),
        atk: Math.round((isMajorBoss ? 30 : 23) * scale * bsp.atkMult),
        scale: (isMajorBoss ? 1.52 : 1.36) * bsp.scaleMult,
        ranged: false,
        frozen: false,
        burning: 0,
        hitFlash: 0,
        attackAnim: 0,
        walkPhase: 0,
        dead: false,
        deathAlpha: 1,
      });
      this.callbacks.onToast(getText(this.save.lang).bossWave(this.save.lang === 'tr' ? nameTr : nameEn));
    } else {
      const count = stageNum === 1 ? 1 : stageNum <= 8 ? 2 : 3;
      const slots = [
        { x: 292, y: GROUND_Y + 16 },
        { x: 334, y: GROUND_Y - 10 },
        { x: 372, y: GROUND_Y + 22 },
      ];
      const pool: EnemyKind[] =
        stageNum <= 2 ? ['goblin', 'skeleton'] : stageNum <= 6 ? ['goblin', 'skeleton', 'orc', 'imp'] : ['skeleton', 'orc', 'imp'];

      for (let i = 0; i < count; i++) {
        const k = pool[(i + stageNum + chap) % pool.length];
        const sp = pickSpecies(chap, stageNum, i, k as CombatRole);
        const hpBase = (k === 'orc' ? 98 : k === 'skeleton' ? 76 : k === 'imp' ? 62 : 60) * sp.hpMult;
        const atkBase = (k === 'orc' ? 18 : k === 'skeleton' ? 15 : k === 'imp' ? 14 : 13) * sp.atkMult;
        // Ranged enemies stand at the back; melee enemies stand 2 walking steps away!
        const slotX = k === 'imp' ? Math.max(346, slots[i % slots.length].x) : slots[i % slots.length].x;
        this.enemies.push({
          id: this.nextId++,
          kind: k,
          speciesId: sp.id,
          isBoss: false,
          nameTr: sp.nameTr,
          nameEn: sp.nameEn,
          x: slotX + 215,
          homeX: slotX,
          y: slots[i % slots.length].y,
          hp: Math.round(hpBase * scale),
          maxHp: Math.round(hpBase * scale),
          atk: Math.round(atkBase * scale),
          scale: (k === 'orc' ? 1.12 : 0.96) * sp.scaleMult,
          ranged: k === 'imp',
          frozen: false,
          burning: 0,
          hitFlash: 0,
          attackAnim: 0,
          walkPhase: i * 1.4,
          dead: false,
          deathAlpha: 1,
        });
      }
    }

    decorateEnemies(this.enemies, this.mods, this.save.chapter, stageNum);
    this.splitIntoSubWaves();
    if (this.gameMode === 'chapters') this.callbacks.onToast(getText(this.save.lang).stageBanner(this.save.chapter, stageNum));
    this.emitHud(true);
  }

  /** Apply chapter rules to the fresh run build. */
  private setRunModifiers(mods: ChapterModifier[]): void {
    this.mods = mods;
    if (mods.length > 0) {
      const tr = this.save.lang === 'tr';
      const txt = mods.map((m) => (tr ? m.nameTr : m.nameEn)).join(' · ');
      window.setTimeout(() => this.callbacks.onToast((tr ? 'Bölüm kuralı: ' : 'Chapter rule: ') + txt), 1900);
    }
    for (const m of mods) {
      if (m.heroAtkMult) this.build.atkMult *= m.heroAtkMult;
      if (m.heroHpMult) {
        this.heroMaxHp = Math.max(1, Math.round(this.heroMaxHp * m.heroHpMult));
        this.heroHp = this.heroMaxHp;
      }
      if (m.critDelta) this.build.critChance = Math.max(0, this.build.critChance + m.critDelta);
    }
  }

  // ───────── Progression: ascension, mastery stars, S-gear ─────────
  getHeroMasteryStars(heroId: HeroId): number {
    const owned = this.save.heroCards ?? {};
    return getHeroCardsForHero(heroId).reduce((a, c) => a + cardStars(owned[c.id] ?? 0), 0);
  }

  ascendHero(heroId: HeroId): boolean {
    if (!this.save.unlockedHeroes.includes(heroId)) return false;
    const cur = this.save.ascension?.[heroId] ?? 0;
    const tiers = getAscensionTiers(heroId);
    const next = tiers[cur];
    if (!next) return false;
    if ((this.save.heroLevels[heroId] ?? 1) < next.reqLevel || this.save.gems < next.gems || (this.save.sStones ?? 0) < (next.stones ?? 0)) return false;
    this.save.gems -= next.gems;
    this.save.sStones = (this.save.sStones ?? 0) - (next.stones ?? 0);
    if (!this.save.ascension) this.save.ascension = {};
    this.save.ascension[heroId] = cur + 1;
    this.persist();
    audio.playFanfare();
    void haptics.heavy();
    this.emitHud(true);
    return true;
  }

  sImbueGear(slot: GearSlot): boolean {
    const item = this.save.gear[slot];
    if (!item || item.equipped === false || !canSImbue(item)) return false;
    if ((this.save.sStones ?? 0) < S_STONE_COST) return false;
    this.save.sStones = (this.save.sStones ?? 0) - S_STONE_COST;
    item.sPerk = rollSPerk(slot, item.sPerk);
    this.persist();
    audio.playFanfare();
    void haptics.heavy();
    this.emitHud(true);
    return true;
  }

  /** Endless / rush: map the running wave number onto chapter + wave for enemy generation. */
  private modeWaveMapping(wave: number): number {
    const tr = this.save.lang === 'tr';
    if (this.gameMode === 'endless') {
      const block = Math.floor((wave - 1) / 10);
      this.save.chapter = Math.min(CHAPTERS.length, this.modeBaseChapter + block * 2);
      const w = ((wave - 1) % 10) + 1;
      if (w === 1 && block > 0) {
        const add = randomModifiers(wave * 7 + 3, 3).find((m) => !this.mods.includes(m));
        if (add) {
          this.mods = [...this.mods, add];
          this.callbacks.onToast((tr ? `Dalga ${wave}! Yeni kural: ` : `Wave ${wave}! New rule: `) + (tr ? add.nameTr : add.nameEn));
        }
      } else this.callbacks.onToast(tr ? `DALGA ${wave}` : `WAVE ${wave}`);
      return w;
    }
    if (this.gameMode === 'tower') {
      const floor = this.towerStart + wave - 1;
      this.save.chapter = Math.min(CHAPTERS.length, this.modeBaseChapter + Math.floor((floor - 1) / 5));
      if (floor % 10 === 1 && floor > 1 && wave > 1) {
        const add = randomModifiers(weekIndex() * 13 + floor, 3).find((m) => !this.mods.includes(m));
        if (add) this.mods = [...this.mods, add];
      }
      if (floor % 5 === 1 && wave > 1) {
        const heal = Math.round(this.heroMaxHp * 0.3);
        this.heroHp = Math.min(this.heroMaxHp, this.heroHp + heal);
      }
      this.callbacks.onToast(floor % 5 === 0 ? (tr ? `KAT ${floor} · BOSS!` : `FLOOR ${floor} · BOSS!`) : tr ? `KAT ${floor}` : `FLOOR ${floor}`);
      return floor % 5 === 0 ? (floor % 10 === 0 ? 10 : 5) : [2, 3, 4, 6, 8][(floor - 1) % 5];
    }
    if (this.gameMode === 'rush') {
      const block = Math.floor((wave - 1) / 5);
      const w = ((wave - 1) % 5) + 1;
      this.save.chapter = Math.min(CHAPTERS.length, this.modeBaseChapter + block * 2);
      if (w === 1 && block > 0) {
        const add = randomModifiers(daySeed() + block * 11, 4).find((m) => !this.mods.includes(m));
        if (add) this.mods = [...this.mods, add];
        const heal = Math.round(this.heroMaxHp * 0.3);
        this.heroHp = Math.min(this.heroMaxHp, this.heroHp + heal);
        this.callbacks.onToast((tr ? `AŞAMA ${block + 1}/5` : `STAGE ${block + 1}/5`) + (add ? ` · ${tr ? add.nameTr : add.nameEn}` : ''));
      } else this.callbacks.onToast(tr ? `AŞAMA ${block + 1} · DALGA ${w}/5` : `STAGE ${block + 1} · WAVE ${w}/5`);
      return [2, 4, 5, 7, 10][w - 1];
    }
    return wave;
  }

  /** Arena round: one rival champion (a hero) scaled to the player's power. */
  private spawnArenaRival(round: number): void {
    const tr = this.save.lang === 'tr';
    const base = this.computeHeroBaseStats(this.save.selectedHero);
    const seed = daySeed() * 3 + (this.save.arenaPlays ?? 0) * 17 + round * 5;
    const rival = pickRivalHero(seed, this.save.selectedHero);
    const name = RIVAL_NAMES[seed % RIVAL_NAMES.length];
    const trophies = this.save.arenaTrophies ?? 0;
    const k = (1 + (round - 1) * 0.22) * (1 + Math.min(1.2, trophies / 2500));
    const hp = Math.round(base.maxHp * 1.5 * k);
    this.enemies.push({
      id: this.nextId++,
      kind: 'orc',
      isBoss: true,
      nameTr: name[0],
      nameEn: name[1],
      x: 332 + 215,
      homeX: 332,
      y: GROUND_Y + 14,
      hp,
      maxHp: hp,
      atk: Math.max(4, Math.round(base.atk * 0.62 * k)),
      scale: 1.2,
      ranged: HEROES[rival].ranged,
      frozen: false,
      burning: 0,
      hitFlash: 0,
      attackAnim: 0,
      walkPhase: 0,
      dead: false,
      deathAlpha: 1,
      rivalHero: rival,
      bh: round >= 2 ? ['counter'] : [],
    });
    this.callbacks.onToast(tr ? `TUR ${round}/3 · ${name[0]} (${HEROES[rival].nameTr})` : `ROUND ${round}/3 · ${name[1]} (${HEROES[rival].nameEn})`);
  }

  /** Last world-boss attempt (for the cloud leaderboard). */
  lastWbHit: { damage: number; layers: number } | null = null;

  private towerRollover(): void {
    const wk = weekKey();
    if (this.save.towerWeek !== wk) {
      this.save.towerWeek = wk;
      this.save.towerCheckpoint = 1;
      this.save.towerBest = 0;
    }
  }

  private wbRollover(): void {
    const wk = weekKey();
    if (this.save.wbWeek !== wk) {
      this.save.wbWeek = wk;
      this.save.wbDamage = 0;
      this.save.wbLayers = 0;
      this.save.wbClaimed = [];
    }
    if (this.save.wbDay !== todayKey()) {
      this.save.wbDay = todayKey();
      this.save.wbPlays = 0;
    }
  }

  getWorldBossTriesLeft(): number {
    if (this.save.wbDay !== todayKey()) return WB_DAILY_TRIES;
    return Math.max(0, WB_DAILY_TRIES - (this.save.wbPlays ?? 0));
  }

  /** This week's world boss species. */
  getWorldBossSpecies(): (typeof BOSSES)[number] {
    const finals = BOSSES.filter((b) => b.slot === 'final' && b.season >= 1);
    return finals[weekIndex() % finals.length];
  }

  /** Weekly world-boss state for the UI (rolls the week over if needed). */
  getWorldBossInfo(): { damage: number; layers: number; best: number; tries: number; claimed: number[] } {
    this.wbRollover();
    return {
      damage: this.save.wbDamage ?? 0,
      layers: this.save.wbLayers ?? 0,
      best: this.save.wbBestHit ?? 0,
      tries: this.getWorldBossTriesLeft(),
      claimed: this.save.wbClaimed ?? [],
    };
  }

  claimWorldBossTier(i: number): boolean {
    this.wbRollover();
    const t = WB_TIERS[i];
    if (!t || (this.save.wbClaimed ?? []).includes(i) || (this.save.wbLayers ?? 0) < t.layers) return false;
    this.save.wbClaimed = [...(this.save.wbClaimed ?? []), i];
    this.save.gold += t.gold;
    this.save.gems += t.gems;
    this.save.sStones = (this.save.sStones ?? 0) + t.stones;
    this.persist();
    audio.playFanfare();
    this.emitHud(true);
    return true;
  }

  getTowerInfo(): { checkpoint: number; best: number; allBest: number } {
    this.towerRollover();
    return { checkpoint: this.save.towerCheckpoint ?? 1, best: this.save.towerBest ?? 0, allBest: this.save.towerAllBest ?? 0 };
  }

  /** A tower floor fell: pay first-clear-this-week rewards and move the checkpoint on boss floors. */
  private onTowerFloorCleared(floor: number): void {
    if (floor > (this.save.towerBest ?? 0)) {
      this.save.towerBest = floor;
      const gm = this.getGoldMultiplier();
      const boss = floor % 5 === 0;
      const gold = Math.round((60 + floor * 30) * (boss ? 3 : 1) * gm);
      const gems = boss ? 10 + Math.floor(floor / 2) : 0;
      const stones = floor % 10 === 0 ? 1 + Math.floor(floor / 30) : 0;
      this.save.gold += gold;
      this.save.gems += gems;
      this.save.sStones = (this.save.sStones ?? 0) + stones;
      this.towerRunGold += gold;
      this.towerRunGems += gems;
      this.towerRunStones += stones;
      this.runGoldEarned += gold;
      this.runGemsEarned += gems;
    }
    if (floor % 5 === 0) {
      this.save.towerCheckpoint = Math.max(this.save.towerCheckpoint ?? 1, Math.min(TOWER_MAX_FLOOR, floor + 1));
      const tr = this.save.lang === 'tr';
      this.callbacks.onToast(tr ? `Kayıt noktası: Kat ${floor + 1}` : `Checkpoint: Floor ${floor + 1}`);
    }
    this.persist();
  }

  /** The week's giant: one huge foe with layered health that never dies. */
  private spawnWorldBoss(): void {
    const tr = this.save.lang === 'tr';
    const bsp = this.getWorldBossSpecies();
    // Scaled to the player's own power (like the arena): every layer takes ~14 solid hits,
    // and it starts at ~8% of your health per blow — then grows every turn and every layer.
    const base = this.computeHeroBaseStats(this.save.selectedHero);
    const heroAtk = Math.max(5, base.atk * this.build.atkMult);
    const hp = Math.round(heroAtk * 14 * bsp.hpMult);
    this.enemies.push({
      id: this.nextId++,
      kind: 'boss_golem',
      speciesId: bsp.id,
      isBoss: true,
      nameTr: bsp.nameTr,
      nameEn: bsp.nameEn,
      x: 332 + 215,
      homeX: 332,
      y: GROUND_Y + 20,
      hp,
      maxHp: hp,
      atk: Math.max(4, Math.round(this.heroMaxHp * 0.06 * bsp.atkMult)),
      scale: 1.75 * bsp.scaleMult,
      ranged: false,
      frozen: false,
      burning: 0,
      hitFlash: 0,
      attackAnim: 0,
      walkPhase: 0,
      dead: false,
      deathAlpha: 1,
      wbLayers: 0,
      wbTurns: 0,
    });
    this.callbacks.onToast(tr ? `DÜNYA BOSS'U: ${bsp.nameTr}! Gücün yettiğince vur!` : `WORLD BOSS: ${bsp.nameEn}! Hit as hard as you can!`);
  }

  /** End of a special-mode run: record, rewards, leagues. */
  private finishMode(win: boolean): void {
    const mode = this.gameMode;
    let gold = 0;
    let gems = 0;
    let stones = 0;
    let trophies = 0;
    let record = false;
    let score = 0;
    const gm = this.getGoldMultiplier();
    if (mode === 'endless') {
      score = Math.max(0, this.stage - 1);
      record = score > (this.save.endlessBest ?? 0);
      if (record) this.save.endlessBest = score;
      gold = Math.round(30 * score * gm);
      gems = Math.floor(score / 2) + (record ? 10 : 0);
      stones = Math.floor(score / 10);
    } else if (mode === 'rush') {
      score = win ? 25 : Math.max(0, this.stage - 1);
      const stagesDone = Math.floor(score / 5);
      const first = (this.save.rushRunsToday ?? 0) === 0;
      const f = first ? 1 : 0.25;
      gold = Math.round(250 * stagesDone * f * gm);
      gems = Math.round(12 * stagesDone * f);
      stones = first ? (stagesDone >= 5 ? 2 : stagesDone >= 3 ? 1 : 0) : 0;
      this.save.rushRunsToday = (this.save.rushRunsToday ?? 0) + 1;
      record = score > (this.save.rushBest ?? 0);
      if (record) this.save.rushBest = score;
    } else if (mode === 'tower') {
      const cleared = win ? this.stage : Math.max(0, this.stage - 1);
      score = this.towerStart + cleared - 1;
      record = score > (this.save.towerAllBest ?? 0);
      if (record) this.save.towerAllBest = score;
      // Floor rewards were paid as each floor fell; report them here
      this.modeResult = { mode, win, score, gold: this.towerRunGold, gems: this.towerRunGems, stones: this.towerRunStones, trophies: 0, record };
      this.phase = win ? 'chapter_clear' : 'defeat';
      this.persist();
      if (win) audio.playFanfare();
      this.emitHud(true);
      return;
    } else if (mode === 'worldboss') {
      const boss = this.enemies.find((e) => e.wbLayers !== undefined);
      const layers = boss?.wbLayers ?? 0;
      const dmg = boss ? Math.round(layers * boss.maxHp + Math.max(0, boss.maxHp - Math.max(0, boss.hp))) : 0;
      score = dmg;
      record = dmg > (this.save.wbBestHit ?? 0);
      if (record) this.save.wbBestHit = dmg;
      this.save.wbDamage = (this.save.wbDamage ?? 0) + dmg;
      this.save.wbLayers = (this.save.wbLayers ?? 0) + layers;
      gold = Math.round((200 + layers * 180) * gm);
      gems = 5 + layers * 4;
      this.lastWbHit = { damage: dmg, layers };
    } else if (mode === 'arena') {
      score = win ? 3 : Math.max(0, this.stage - 1);
      trophies = win ? 30 : -15;
      this.save.arenaTrophies = Math.max(0, (this.save.arenaTrophies ?? 0) + trophies);
      gems = win ? 20 : score * 5;
      gold = Math.round((win ? 400 : 100 * score) * gm);
    }
    this.save.gold += gold;
    this.save.gems += gems;
    this.save.sStones = (this.save.sStones ?? 0) + stones;
    this.runGoldEarned += gold;
    this.runGemsEarned += gems;
    this.modeResult = { mode, win, score, gold, gems, stones, trophies, record };
    this.phase = win ? 'chapter_clear' : 'defeat';
    this.persist();
    if (win) {
      audio.playFanfare();
      void haptics.heavy();
    }
    this.emitHud(true);
  }

  /** Revive with gems (no ad). */
  reviveWithGems(cost: number): boolean {
    if (this.phase !== 'defeat' || this.gameMode !== 'chapters' || this.save.gems < cost) return false;
    this.save.gems -= cost;
    this.reviveFromAd();
    return true;
  }

  buyOrEquipBallSkin(id: string, gems: number): boolean {
    if (!this.save.ownedBallSkins) this.save.ownedBallSkins = ['classic'];
    if (!this.save.ownedBallSkins.includes(id)) {
      if (this.save.gems < gems) return false;
      this.save.gems -= gems;
      this.save.ownedBallSkins.push(id);
    }
    this.save.ballSkin = id;
    this.persist();
    audio.playBuyCard();
    this.emitHud(true);
    this.renderNow();
    return true;
  }

  /** Mailbox reward claim. */
  claimMail(id: string, gold: number, gems: number, stones: number): boolean {
    if (!this.save.mailClaimed) this.save.mailClaimed = [];
    if (this.save.mailClaimed.includes(id)) return false;
    this.save.mailClaimed.push(id);
    this.save.gold += gold;
    this.save.gems += gems;
    this.save.sStones = (this.save.sStones ?? 0) + stones;
    this.persist();
    audio.playFanfare();
    this.emitHud(true);
    return true;
  }

  /** Tutorial coach marks freeze the action while the player reads. */
  setTutorialPause(on: boolean): void {
    this.tutorialHold = on;
  }

  getParryCue(): number | null {
    return this.parryCue;
  }

  getGameMode(): GameMode {
    return this.gameMode;
  }

  getRunModifiers(): ChapterModifier[] {
    return this.mods;
  }

  /** Effective attack of a foe: aura from allies, avenge stacks, frenzy at low HP. */
  private enemyAtk(e: CombatEnemy): number {
    let m = 1;
    for (const o of this.enemies) if (o !== e && !o.dead && hasBh(o, 'aura')) m += 0.2;
    if (e.enraged) m += 0.2 * e.enraged;
    if (e.wbLayers !== undefined) m += e.wbLayers * 0.25 + (e.wbTurns ?? 0) * 0.08;
    if (hasBh(e, 'frenzy') && e.hp < e.maxHp * 0.4) m += 0.4;
    return Math.max(1, Math.round(e.atk * m));
  }

  // PHASE 2: CLASSIC CUP POUR & MULTIPLIER PLINKO (with Royal Goblet, Treasure Chests & Bounce!)
  /**
   * Wave cleared → straight to the card shop. Balls (card currency) now come from
   * the turn-based strike mechanic: every PERFECT / GOOD strike during the wave pays out,
   * plus a base reward per wave and per defeated enemy.
   */
  private finishWaveRewards(): void {
    this.settleWaveGoal();
    const kills = this.enemies.length;
    const base = 7 + this.stage + kills * 2 + this.waveStrikeBalls;
    const earned = Math.round(base * (1 + this.build.gateBoost * 0.25) + this.build.bonusCupBalls * 0.5);
    this.floatingTexts = [];
    this.particles = [];
    this.pourCollected = earned;
    this.pourGoldCollected = 0;
    this.pourGemsCollected = 0;
    this.waveStrikeBalls = 0;
    this.enterShopPhase();
    const got = Math.max(10, earned);
    this.callbacks.onToast(this.save.lang === 'tr' ? `Dalga ödülü: +${got} top` : `Wave reward: +${got} balls`);
  }

  protected enterPourPhase(): void {
    this.phase = 'pour';
    // Combat floating texts / particles live in battle-space coords; drop them so they don't
    // render on top of the pour board's gates.
    this.floatingTexts = [];
    this.particles = [];
    this.cupAimX = STAGE_W / 2;
    this.cupTilt = 0;
    this.pourStarted = false;
    // Balanced cup pour batch (5..12 balls per wave) so gates never inflate to thousands
    this.pourRemaining = Math.min(12, Math.max(5, 5 + Math.floor(this.build.bonusCupBalls / 7) + Math.floor(this.stage / 3)));
    this.pourEmitIndex = 0;
    this.pourCollected = 0;
    this.pourGoldCollected = 0;
    this.pourGemsCollected = 0;
    this.pourBalls = [];
    this.pourEndGrace = 0;
    this.collectorX = STAGE_W / 2;
    this.collectorTargetX = STAGE_W / 2;
    this.pourCombo = 0;
    this.pulseCooldown = 0;
    this.pulseWaveAnim = 0;
    this.pourTreasures = [];
    this.pegs = [];
    this.ramps = [];
    this.spinners = [];
    this.gates = [];
    this._legacyPourLayoutUnused();
    this.gates = [];
    const arrows = Math.min(11, 7 + Math.floor(this.build.bonusCupBalls / 7) + Math.floor(this.stage / 4));
    this.archery = new ArcheryGame(arrows, 1 + this.build.gateBoost * 0.25, this.stage);
    this.pourRemaining = arrows;
    audio.resetPourPitch();
    this.emitHud(true);
  }

  private stageXY(clientX: number, clientY: number): { x: number; y: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return { x: ((clientX - rect.left) / rect.width) * STAGE_W, y: ((clientY - rect.top) / rect.height) * STAGE_H };
  }

  archeryAim(clientX: number, clientY: number): void {
    if (this.phase !== 'pour' || !this.archery) return;
    const p = this.stageXY(clientX, clientY);
    if (p) this.archery.aimAt(p.x, p.y);
  }

  archeryRelease(): void {
    if (this.phase !== 'pour' || !this.archery) return;
    const before = this.archery.arrowsLeft;
    this.archery.release();
    if (this.archery.arrowsLeft < before) {
      audio.unlock();
      audio.playAttack();
      void haptics.light();
    }
  }

  protected _enterCannonPhaseUnused(): void {
    this.phase = 'pour';
    this.pourStarted = true;
    this.pourCollected = Math.max(12, this.cupBalls + this.build.bonusCupBalls);
    this.pourGoldCollected = 0;
    this.pourGemsCollected = 0;
    this.pourBalls = [];
    this.pourEndGrace = 0;

    this.cannonShots = [];
    this.cannonBallsLeft = Math.min(9, 5 + Math.floor(this.build.bonusCupBalls / 2) + (this.stage >= 5 ? 1 : 0));
    this.pourRemaining = this.cannonBallsLeft;
    this.cannonAimX = STAGE_W / 2;
    this.cannonAimY = 335;
    this.cannonRecoil = 0;
    this.cannonImpactRing = 0;
    this.cannonClearBonusGiven = false;
    this.buildTowerLayout((this.stage - 1) % 4);

    audio.resetPourPitch();
    this.emitHud(true);
  }

  private buildTowerLayout(pattern: number): void {
    this.towerBlocks = [];
    const TABLE_Y = 472;
    const S = 44;
    const addBlock = (x: number, y: number, w: number, h: number, kind: TowerBlockKind) => {
      this.towerBlocks.push({
        id: this.nextId++,
        kind,
        x,
        y,
        w,
        h,
        vx: 0,
        vy: 0,
        rot: 0,
        vRot: 0,
        awake: false,
        scored: false,
        destroyed: false,
        hitFlash: 0,
      });
    };

    if (pattern === 0) {
      // Classic 5-wide Fort with tall side stone pillars & center TNT!
      const startX = STAGE_W / 2 - 2 * S;
      // Bottom row (5 blocks)
      const row0: TowerBlockKind[] = ['loot', 'stone', 'loot', 'stone', 'loot'];
      row0.forEach((k, i) => addBlock(startX + i * S, TABLE_Y - S / 2, S, S, k));
      // Tall side pillars (2-high) + inner 3x2 core with TNT!
      addBlock(startX, TABLE_Y - S * 2, S, S * 2, 'stone');
      addBlock(startX + 4 * S, TABLE_Y - S * 2, S, S * 2, 'stone');
      addBlock(startX + S, TABLE_Y - S * 1.5, S, S, 'loot');
      addBlock(startX + 2 * S, TABLE_Y - S * 1.5, S, S, 'tnt');
      addBlock(startX + 3 * S, TABLE_Y - S * 1.5, S, S, 'loot');
      addBlock(startX + S, TABLE_Y - S * 2.5, S, S, 'stone');
      addBlock(startX + 2 * S, TABLE_Y - S * 2.5, S, S, 'gold');
      addBlock(startX + 3 * S, TABLE_Y - S * 2.5, S, S, 'stone');
      // Upper crown rows
      const row3: TowerBlockKind[] = ['loot', 'gold', 'gem', 'gold', 'loot'];
      row3.forEach((k, i) => addBlock(startX + i * S, TABLE_Y - S * 3.5, S, S, k));
      const row4: TowerBlockKind[] = ['stone', 'loot', 'stone'];
      row4.forEach((k, i) => addBlock(startX + (i + 1) * S, TABLE_Y - S * 4.5, S, S, k));
    } else if (pattern === 1) {
      // Twin Towers with TNT cores & Gem Bridge!
      const cols = [-2, -1, 1, 2];
      for (const c of cols) {
        const cx = STAGE_W / 2 + c * S;
        addBlock(cx, TABLE_Y - S * 0.5, S, S, Math.abs(c) === 2 ? 'stone' : 'loot');
        addBlock(cx, TABLE_Y - S * 1.5, S, S, Math.abs(c) === 1 ? 'tnt' : 'loot');
        addBlock(cx, TABLE_Y - S * 2.5, S, S, Math.abs(c) === 2 ? 'gold' : 'stone');
      }
      // Center bridge & top pyramid
      const bridge: TowerBlockKind[] = ['loot', 'gold', 'gem', 'gold', 'loot'];
      bridge.forEach((k, i) => addBlock(STAGE_W / 2 + (i - 2) * S, TABLE_Y - S * 3.5, S, S, k));
      addBlock(STAGE_W / 2 - S * 0.5, TABLE_Y - S * 4.5, S, S, 'loot');
      addBlock(STAGE_W / 2 + S * 0.5, TABLE_Y - S * 4.5, S, S, 'loot');
    } else if (pattern === 2) {
      // Royal Pyramid with Gem Apex & Hidden TNT!
      for (let row = 0; row < 5; row++) {
        const count = 5 - row;
        const leftX = STAGE_W / 2 - ((count - 1) * S) / 2;
        for (let i = 0; i < count; i++) {
          let kind: TowerBlockKind = (row + i) % 2 === 0 ? 'loot' : 'stone';
          if (row === 1 && i === 1) kind = 'tnt';
          else if (row === 1 && i === 2) kind = 'tnt';
          else if (row === 2 && i === 1) kind = 'gold';
          else if (row === 3) kind = 'gold';
          else if (row === 4) kind = 'gem';
          addBlock(leftX + i * S, TABLE_Y - S * (row + 0.5), S, S, kind);
        }
      }
    } else {
      // Tall Fortress with Dual Side Pillars & Double TNT!
      const startX = STAGE_W / 2 - 2 * S;
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          if (r === 4 && (c === 0 || c === 4)) continue;
          let kind: TowerBlockKind = (r + c) % 2 === 0 ? 'loot' : 'stone';
          if (r === 1 && c === 2) kind = 'tnt';
          else if (r === 3 && (c === 1 || c === 3)) kind = 'gold';
          else if (r === 4 && c === 2) kind = 'gem';
          addBlock(startX + c * S, TABLE_Y - S * (r + 0.5), S, S, kind);
        }
      }
    }
  }

  aimCannonAt(clientX: number, clientY: number): void {
    if (this.phase !== 'pour') return;
    const pt = this.clientToStage(clientX, clientY);
    if (!pt) return;
    this.cannonAimX = Math.max(40, Math.min(STAGE_W - 40, pt.x));
    this.cannonAimY = Math.max(120, Math.min(510, pt.y));
  }

  fireCannonAt(clientX: number, clientY: number): void {
    if (this.phase !== 'pour' || this.cannonBallsLeft <= 0) return;
    audio.unlock();
    const pt = this.clientToStage(clientX, clientY);
    if (pt) {
      this.cannonAimX = Math.max(40, Math.min(STAGE_W - 40, pt.x));
      this.cannonAimY = Math.max(120, Math.min(510, pt.y));
    }
    this.cannonBallsLeft -= 1;
    this.pourRemaining = this.cannonBallsLeft;
    this.cannonRecoil = 1;
    this.cannonShots.push({
      id: this.nextId++,
      startX: STAGE_W / 2,
      startY: 656,
      targetX: this.cannonAimX,
      targetY: this.cannonAimY,
      t: 0,
      duration: 0.24,
      x: STAGE_W / 2,
      y: 656,
      scale: 1.6,
    });
    this.spawnParticles(STAGE_W / 2, 636, '#E2E8F0', 10, 120);
    this.spawnParticles(STAGE_W / 2, 636, '#FACC15', 6, 95);
    audio.playAttack();
    void haptics.medium();
    this.emitHud(true);
  }

  private detonateCannonImpact(ix: number, iy: number, radius: number, power: number, isTnt: boolean): void {
    this.cannonImpactX = ix;
    this.cannonImpactY = iy;
    this.cannonImpactRing = 1;
    this.shakeMag = Math.max(this.shakeMag, isTnt ? 12 : 6.5);
    this.spawnRing(ix, iy, isTnt ? '#FDBA74' : '#FEF9C3', isTnt ? 110 : 60, isTnt ? 0.42 : 0.3);
    this.spawnSparks(ix, iy, isTnt ? '#FB923C' : '#FDE047', isTnt ? 16 : 8, isTnt ? 330 : 240);
    if (isTnt) this.flashScreen(0.4, '#FFE4C4');

    this.spawnParticles(ix, iy, isTnt ? '#EF4444' : '#FDE047', isTnt ? 24 : 14, isTnt ? 260 : 175);
    this.spawnParticles(ix, iy, isTnt ? '#F97316' : '#FFFFFF', isTnt ? 16 : 8, isTnt ? 210 : 130);

    const tntQueue: TowerBlock[] = [];
    for (const b of this.towerBlocks) {
      if (b.destroyed) continue;
      const dx = b.x - ix;
      const dy = b.y - iy;
      const dist = Math.hypot(dx, dy);
      if (dist <= radius + Math.max(b.w, b.h) * 0.45) {
        const falloff = Math.max(0.28, 1 - dist / (radius + 44));
        const dirX = Math.abs(dx) < 8 ? (b.x < STAGE_W / 2 ? -1 : 1) : dx / Math.max(1, dist);
        const dirY = dy / Math.max(1, dist);
        const mass = b.kind === 'stone' ? 0.78 : 1.05;

        b.awake = true;
        b.hitFlash = 1;
        b.vx += (dirX * power * 1.15 + (Math.random() - 0.5) * 90) * falloff * mass;
        b.vy += (dirY * power * 0.65 - 190) * falloff * mass;
        b.vRot += dirX * (4.5 + Math.random() * 4.5) * falloff;

        if (b.kind === 'tnt' && !b.scored) {
          b.scored = true;
          b.destroyed = true;
          tntQueue.push(b);
        }
      }
    }

    if (isTnt) {
      audio.playGateMultiply();
      void haptics.heavy();
    } else {
      audio.playPegPing();
    }

    // Chain-detonate any TNT barrels hit!
    for (const tnt of tntQueue) {
      this.scoreTowerBlock(tnt, true);
      this.detonateCannonImpact(tnt.x, tnt.y, 145, 520, true);
    }
  }

  private scoreTowerBlock(b: TowerBlock, fromTnt = false): void {
    const gateBoostBonus = this.build.gateBoost * 2;
    let balls = 6 + gateBoostBonus;
    let gold = 0;
    let gems = 0;
    let color = '#BAE6FD';
    let label = `+${balls}`;

    if (b.kind === 'loot') {
      balls = 9 + gateBoostBonus;
      label = `+${balls}`;
      color = '#38BDF8';
    } else if (b.kind === 'stone') {
      balls = 7 + gateBoostBonus;
      gold = Math.round((6 + this.save.chapter * 3) * this.getGoldMultiplier());
      label = `+${balls}`;
      color = '#CBD5E1';
    } else if (b.kind === 'gold') {
      balls = 10 + gateBoostBonus;
      gold = Math.round((20 + this.save.chapter * 8) * this.getGoldMultiplier());
      label = `+${gold} Altın`;
      color = '#FACC15';
    } else if (b.kind === 'gem') {
      balls = 12 + gateBoostBonus;
      gems = 2 + (this.save.chapter >= 3 ? 1 : 0);
      label = `+${gems} Elmas`;
      color = '#C084FC';
    } else if (b.kind === 'tnt') {
      balls = 14 + gateBoostBonus;
      label = fromTnt ? 'BOOM! +14' : `+${balls}`;
      color = '#F97316';
    }

    this.pourCollected += balls;
    this.save.stats.balls = (this.save.stats.balls ?? 0) + balls;
    if (gold > 0) {
      this.pourGoldCollected += gold;
      this.save.gold += gold;
      this.runGoldEarned += gold;
    }
    if (gems > 0) {
      this.pourGemsCollected += gems;
      this.save.gems += gems;
      this.runGemsEarned += gems;
    }

    this.floatingTexts.push({
      x: Math.max(54, Math.min(STAGE_W - 54, b.x)),
      y: Math.max(130, Math.min(540, b.y - 10)),
      vy: -42,
      text: label,
      color,
      scale: b.kind === 'gem' || b.kind === 'gold' || b.kind === 'tnt' ? 1.15 : 0.95,
      life: 0.85,
      maxLife: 0.85,
    });
    audio.playCollectBall();
    this.emitHud(true);
  }

  private clientToStage(clientX: number, clientY: number): { x: number; y: number } | null {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * STAGE_W,
      y: ((clientY - rect.top) / rect.height) * STAGE_H,
    };
  }

  beginSlashAt(clientX: number, clientY: number): void {
    if (this.phase !== 'pour') return;
    audio.unlock();
    const pt = this.clientToStage(clientX, clientY);
    if (!pt) return;
    this.slashLastX = pt.x;
    this.slashLastY = pt.y;
    this.slashTrail.push({ x: pt.x, y: pt.y, life: 0.22 });
  }

  moveSlashTo(clientX: number, clientY: number): void {
    if (this.phase !== 'pour') return;
    const pt = this.clientToStage(clientX, clientY);
    if (!pt) return;
    const prevX = this.slashLastX ?? pt.x;
    const prevY = this.slashLastY ?? pt.y;
    const moveDist = Math.hypot(pt.x - prevX, pt.y - prevY);
    if (moveDist < 2) return;

    this.slashTrail.push({ x: pt.x, y: pt.y, life: 0.22 });
    if (this.slashTrail.length > 26) this.slashTrail.shift();

    for (const t of this.slashTargets) {
      if (t.sliced) continue;
      const hitR = t.r + 14;
      const dx = pt.x - prevX;
      const dy = pt.y - prevY;
      const lenSq = dx * dx + dy * dy;
      const proj = lenSq > 0.001 ? Math.max(0, Math.min(1, ((t.x - prevX) * dx + (t.y - prevY) * dy) / lenSq)) : 0;
      const cx = prevX + proj * dx;
      const cy = prevY + proj * dy;
      if (Math.hypot(t.x - cx, t.y - cy) <= hitR) {
        this.sliceTarget(t, Math.atan2(dy, dx));
      }
    }

    this.slashLastX = pt.x;
    this.slashLastY = pt.y;
  }

  endSlash(): void {
    this.slashLastX = null;
    this.slashLastY = null;
  }

  private sliceTarget(t: SlashTarget, slashAngle: number): void {
    t.sliced = true;
    const isTr = this.save.lang === 'tr';

    if (t.kind === 'bomb') {
      this.slashBombFlash = 1;
      this.slashSwipeCombo = 0;
      this.slashComboTimer = 0;
      this.shakeMag = 12;
      const penalty = Math.min(14, Math.max(0, this.pourCollected - 20));
      this.pourCollected = Math.max(20, this.pourCollected - penalty);
      this.spawnParticles(t.x, t.y, '#EF4444', 24, 240);
      this.spawnParticles(t.x, t.y, '#F97316', 16, 190);
      this.floatingTexts.push({
        x: t.x,
        y: t.y - 10,
        vy: -44,
        text: isTr ? `BOMBA! -${penalty}` : `BOMB! -${penalty}`,
        color: '#F87171',
        scale: 1.35,
        life: 0.95,
        maxLife: 0.95,
      });
      audio.playAttack();
      void haptics.heavy();
      this.emitHud(true);
      return;
    }

    const perpX = -Math.sin(slashAngle);
    const perpY = Math.cos(slashAngle);
    for (const side of [-1, 1] as const) {
      this.slicedHalves.push({
        kind: t.kind,
        x: t.x + perpX * side * 8,
        y: t.y + perpY * side * 8,
        vx: t.vx * 0.55 + perpX * side * 125,
        vy: Math.min(-60, t.vy * 0.45) - 65,
        rot: t.rot,
        vRot: side * (5.2 + Math.random() * 2.5),
        side,
        r: t.r,
        life: 0.85,
        maxLife: 0.85,
      });
    }

    if (this.slashComboTimer > 0) {
      this.slashSwipeCombo += 1;
    } else {
      this.slashSwipeCombo = 1;
    }
    this.slashComboTimer = 0.3;

    const gateBoostBonus = this.build.gateBoost * 2;
    let ballsGain = 8 + gateBoostBonus;
    let goldGain = 0;
    let gemGain = 0;
    let pColor = '#FDE047';
    let label = '';

    if (t.kind === 'chest') {
      ballsGain = 10 + gateBoostBonus;
      goldGain = Math.round((10 + this.save.chapter * 5) * this.getGoldMultiplier());
      pColor = '#F59E0B';
      label = `+${ballsGain}`;
    } else if (t.kind === 'gold_bag') {
      ballsGain = 7 + gateBoostBonus;
      goldGain = Math.round((18 + this.save.chapter * 8) * this.getGoldMultiplier());
      pColor = '#FACC15';
      label = `+${goldGain} Altın`;
    } else if (t.kind === 'gem') {
      ballsGain = 12 + gateBoostBonus;
      gemGain = 2 + (this.save.chapter >= 3 ? 1 : 0);
      pColor = '#C084FC';
      label = `+${gemGain} Elmas`;
    } else if (t.kind === 'jackpot') {
      ballsGain = 24 + gateBoostBonus * 2;
      goldGain = Math.round((30 + this.save.chapter * 12) * this.getGoldMultiplier());
      pColor = '#38BDF8';
      label = `JACKPOT +${ballsGain}!`;
    }

    this.pourCollected += ballsGain;
    this.save.stats.balls = (this.save.stats.balls ?? 0) + ballsGain;
    if (goldGain > 0) {
      this.pourGoldCollected += goldGain;
      this.save.gold += goldGain;
      this.runGoldEarned += goldGain;
    }
    if (gemGain > 0) {
      this.pourGemsCollected += gemGain;
      this.save.gems += gemGain;
      this.runGemsEarned += gemGain;
    }

    this.spawnParticles(t.x, t.y, pColor, 14, 175);
    this.spawnParticles(t.x, t.y, '#FFFFFF', 7, 130);
    this.floatingTexts.push({
      x: t.x,
      y: t.y - 12,
      vy: -48,
      text: label,
      color: pColor,
      scale: t.kind === 'jackpot' ? 1.3 : 1.05,
      life: 0.85,
      maxLife: 0.85,
    });

    if (this.slashSwipeCombo >= 2) {
      const comboBonus = this.slashSwipeCombo * 6;
      this.pourCollected += comboBonus;
      this.floatingTexts.push({
        x: Math.max(84, Math.min(STAGE_W - 84, t.x)),
        y: t.y - 42,
        vy: -56,
        text: isTr ? `${this.slashSwipeCombo}x KOMBO! +${comboBonus}` : `${this.slashSwipeCombo}x COMBO! +${comboBonus}`,
        color: '#FDE047',
        scale: 1.22,
        life: 0.95,
        maxLife: 0.95,
      });
      audio.playGateMultiply();
      void haptics.medium();
    } else {
      audio.playCollectBall();
      void haptics.light();
    }

    this.emitHud(true);
  }

  private spawnSlashWave(): void {
    this.slashWaveCount += 1;
    const count = this.slashWaveCount === 1 ? 3 : 2 + (Math.random() < 0.55 ? 1 : 0);
    let hasBomb = false;

    for (let i = 0; i < count; i++) {
      const rRoll = Math.random();
      let kind: SlashTargetKind = 'chest';
      if (this.slashWaveCount >= 2 && !hasBomb && rRoll < 0.2) {
        kind = 'bomb';
        hasBomb = true;
      } else if (rRoll < 0.34) {
        kind = 'gem';
      } else if (rRoll < 0.46) {
        kind = 'jackpot';
      } else if (rRoll < 0.72) {
        kind = 'gold_bag';
      } else {
        kind = 'chest';
      }

      const spawnX = 68 + ((i + 0.5) / count) * (STAGE_W - 136) + (Math.random() - 0.5) * 44;
      const aimCenterBias = (STAGE_W * 0.5 - spawnX) * (0.45 + Math.random() * 0.35);
      const radius = kind === 'jackpot' ? 28 : kind === 'bomb' ? 25 : 26;

      this.slashTargets.push({
        id: this.nextId++,
        kind,
        x: Math.max(48, Math.min(STAGE_W - 48, spawnX)),
        y: STAGE_H + 34 + i * 26,
        vx: aimCenterBias + (Math.random() - 0.5) * 55,
        vy: -(820 + Math.random() * 145),
        r: radius,
        rot: (Math.random() - 0.5) * 0.5,
        vRot: (Math.random() - 0.5) * 3.8,
        sliced: false,
      });
    }
  }

  protected _legacyPourLayoutUnused(): void {
    const gBoost = Math.min(1, Math.floor(this.build.gateBoost));
    const stageBoost = this.stage >= 6 ? 1 : 0;
    this.pourLayoutIdx = (this.stage - 1) % POUR_LAYOUTS.length;

    this.pegs = [];
    this.spinners = [];
    this.pourTreasures = [];

    // Row 1: three full-width lanes. Aim the pour to pick your lane — the X3 lane moves between layouts.
    const laneW = (POUR_ARENA_RIGHT - POUR_ARENA_LEFT) / 3;
    const laneX = (i: number): number => POUR_ARENA_LEFT + laneW * (i + 0.5);
    const best = 3 + gBoost;
    const laneValues: number[][] = [
      [2, best, 2], // center lane is best
      [best, 2, 2], // left lane is best
      [2, 2, best], // right lane is best
      [best, 2, best], // both sides are best
    ];
    const values = laneValues[this.pourLayoutIdx];
    const colorFor = (v: number): string => (v >= 4 ? '#F59E0B' : v >= 3 ? '#A855F7' : '#22C55E');

    this.gates = values.map((v, i) => ({
      id: i + 1,
      row: 1,
      x: laneX(i),
      y: POUR_ROW1_Y,
      width: laneW - 8,
      height: 30,
      op: 'mul' as const,
      value: v,
      moveSpeed: 0,
      minX: laneX(i),
      maxX: laneX(i),
      color: colorFor(v),
      flash: 0,
    }));

    // Row 2: one sliding bonus bar — catch it for an extra multiplier. Alternates mystery / fixed X2.
    const mystery = this.pourLayoutIdx % 2 === 0;
    const row2W = 128;
    this.gates.push({
      id: 10,
      row: 2,
      x: STAGE_W / 2,
      y: POUR_ROW2_Y,
      width: row2W,
      height: 30,
      op: 'mul',
      value: 2 + stageBoost,
      moveSpeed: (this.pourLayoutIdx < 2 ? 78 : -92) * (1 + (this.stage - 1) * 0.03),
      minX: POUR_ARENA_LEFT + row2W / 2 + 4,
      maxX: POUR_ARENA_RIGHT - row2W / 2 - 4,
      color: mystery ? '#8B5CF6' : colorFor(2 + stageBoost),
      flash: 0,
      isMystery: mystery,
      revealed: false,
    });

    // Short lane dividers above row 1 (visual guides; balls only touch their tops) + bottom funnel into the cup.
    this.ramps = [
      { x1: POUR_ARENA_LEFT + laneW, y1: POUR_ROW1_Y - 46, x2: POUR_ARENA_LEFT + laneW, y2: POUR_ROW1_Y - 18 },
      { x1: POUR_ARENA_LEFT + laneW * 2, y1: POUR_ROW1_Y - 46, x2: POUR_ARENA_LEFT + laneW * 2, y2: POUR_ROW1_Y - 18 },
      { x1: 0, y1: 586, x2: 168, y2: 642 },
      { x1: STAGE_W, y1: 586, x2: STAGE_W - 168, y2: 642 },
    ];

    this.emitHud(true);
  }

  setPourAimFromClientX(clientX: number): void {
    if (this.phase !== 'pour') return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const sx = ((clientX - rect.left) / rect.width) * STAGE_W;
    if (!this.pourStarted) {
      this.cupAimX = Math.max(54, Math.min(STAGE_W - 54, sx));
    }
  }

  triggerPourDrop(): void {
    if (this.phase !== 'pour' || this.pourStarted) return;
    audio.unlock();
    this.pourStarted = true;
    this.pourEmitTimer = 0;
    void haptics.medium();
    this.emitHud(true);
  }

  triggerPourPulse(): void {
    if (this.phase !== 'pour' || !this.pourStarted || this.pulseCooldown > 0) return;
    this.pulseCooldown = 1.15;
    this.pulseWaveAnim = 1;
    let bounced = 0;
    for (const b of this.pourBalls) {
      const dx = b.x - this.collectorX;
      const dy = b.y - 654;
      const dist = Math.hypot(dx, dy);
      if (dist < 155) {
        const pushX = (dx / Math.max(20, dist)) * 145;
        b.vx = Math.max(-210, Math.min(210, b.vx * 0.4 + pushX));
        b.vy = -345 - Math.random() * 55;
        b.stuckTime = 0;
        b.passedGates.clear();
        bounced += 1;
      }
    }
    this.spawnParticles(this.collectorX, 650, '#FDE047', 16, 170);
    this.spawnParticles(this.collectorX, 650, '#38BDF8', 10, 140);
    if (bounced > 0) {
      this.shakeMag = Math.max(this.shakeMag, 4.5);
      this.floatingTexts.push({
        x: this.collectorX,
        y: 604,
        vy: -42,
        text: this.save.lang === 'tr' ? `ZIPLATMA! x${bounced}` : `BOUNCE! x${bounced}`,
        color: '#38BDF8',
        scale: 1.05,
        life: 0.75,
        maxLife: 0.75,
      });
    }
    audio.playGateMultiply();
    void haptics.medium();
  }

  // PHASE 3: AUTHENTIC CUP HEROES 3-CARD SKILL SHOP (Pick 1 card, OR Watch Rewarded Ad to GET ALL 3!)
  private rollWaveGoal(): void {
    this.waveGoal = null;
    if (this.stage < 2 || this.autoBattle || Math.random() > 0.7) return;
    const r = Math.random();
    const kind: 'perfect' | 'parry' | 'nohit' = r < 0.4 ? 'perfect' : r < 0.75 ? 'parry' : 'nohit';
    const need = kind === 'perfect' ? 2 : kind === 'parry' ? 1 : 0;
    this.waveGoal = { kind, need, got: 0, failed: false };
    const tr = this.save.lang === 'tr';
    const txt =
      kind === 'perfect'
        ? tr ? 'GÖREV: 2 MÜKEMMEL vuruş yap!' : 'GOAL: land 2 PERFECT strikes!'
        : kind === 'parry'
          ? tr ? 'GÖREV: 1 saldırıyı SAVUŞTUR!' : 'GOAL: PARRY 1 attack!'
          : tr ? 'GÖREV: Bu dalgada hasar alma!' : 'GOAL: take no damage this wave!';
    this.callbacks.onToast(`🎯 ${txt}`);
  }

  private bumpWaveGoal(kind: 'perfect' | 'parry'): void {
    const g = this.waveGoal;
    if (!g || g.kind !== kind || g.failed) return;
    g.got++;
    if (g.got === g.need) this.floatingTexts.push({ x: this.heroX, y: GROUND_Y - 120, vy: -24, text: this.save.lang === 'tr' ? 'GÖREV TAMAM!' : 'GOAL DONE!', color: '#86EFAC', scale: 1.1, life: 1.1, maxLife: 1.1 });
  }

  /** Pay out the wave challenge (called when the wave is cleared). */
  private settleWaveGoal(): void {
    const g = this.waveGoal;
    this.waveGoal = null;
    if (!g || g.failed || g.got < g.need) return;
    const balls = 6;
    const gold = 20 + this.save.chapter * 6;
    this.waveStrikeBalls += balls;
    this.save.gold += gold;
    this.runGoldEarned += gold;
    this.callbacks.onToast(this.save.lang === 'tr' ? `🎯 Görev ödülü: +${balls} top, +${gold} altın` : `🎯 Goal reward: +${balls} balls, +${gold} gold`);
  }

  private enterShopPhase(): void {
    this.phase = 'shop';
    this.shopPicked = false;
    if (this.shopAutoAdvanceTimer !== null) {
      window.clearTimeout(this.shopAutoAdvanceTimer);
      this.shopAutoAdvanceTimer = null;
    }
    // Add newly earned minigame balls to the player's existing wallet (never wipe!)
    const earned = Math.max(10, this.pourCollected);
    this.cupBalls += earned;
    this.rerollCost = Math.max(12, Math.min(28, 12 + this.stage * 2));
    this.rollShopOffers();
    this.shopGetAllOffered = !this.runGetAllUsed && this.stage >= 3 && this.stage % 3 === 0;
    if (this.gameMode === 'chapters' && this.caveStep === 0) this.spawnPreviewEnemiesForStage(Math.min(STAGES_PER_CHAPTER, this.stage + 1));
    else this.enemies = [];
    this.maybeRollWaveEvent();
    this.persist();
    audio.playFanfare();
    void haptics.success();
    this.emitHud(true);
  }

  private spawnPreviewEnemiesForStage(stageNum: number): void {
    this.enemies = [];
    const chap = this.save.chapter;
    const chapDef = CHAPTERS[(chap - 1) % CHAPTERS.length];
    const scale = this.getEnemyDifficultyScale(chap, stageNum);
    const isMajorBoss = stageNum === STAGES_PER_CHAPTER;
    const isMiniBoss = stageNum === 5;

    if (isMajorBoss || isMiniBoss) {
      const kind: EnemyKind = isMajorBoss ? 'boss_golem' : 'boss_troll';
      const bsp = pickBoss(chap, isMajorBoss);
      void chapDef;
      const nameTr = bsp.nameTr;
      const nameEn = bsp.nameEn;
      this.enemies.push({
        id: this.nextId++,
        kind,
        speciesId: bsp.id,
        isBoss: true,
        nameTr,
        nameEn,
        x: 332,
        homeX: 332,
        y: GROUND_Y + 14,
        hp: Math.round((isMajorBoss ? 440 : 270) * scale * bsp.hpMult),
        maxHp: Math.round((isMajorBoss ? 440 : 270) * scale * bsp.hpMult),
        atk: Math.round((isMajorBoss ? 30 : 23) * scale * bsp.atkMult),
        scale: (isMajorBoss ? 1.48 : 1.32) * bsp.scaleMult,
        ranged: false,
        frozen: false,
        burning: 0,
        hitFlash: 0,
        attackAnim: 0,
        walkPhase: 0,
        dead: false,
        deathAlpha: 1,
      });
    } else {
      const count = stageNum === 1 ? 1 : stageNum <= 8 ? 2 : 3;
      const slots = [
        { x: 292, y: GROUND_Y + 16 },
        { x: 334, y: GROUND_Y - 10 },
        { x: 372, y: GROUND_Y + 22 },
      ];
      const pool: EnemyKind[] =
        stageNum <= 2 ? ['goblin', 'skeleton'] : stageNum <= 6 ? ['goblin', 'skeleton', 'orc', 'imp'] : ['skeleton', 'orc', 'imp'];
      for (let i = 0; i < count; i++) {
        const k = pool[(i + stageNum + chap) % pool.length];
        const sp = pickSpecies(chap, stageNum, i, k as CombatRole);
        const hpBase = (k === 'orc' ? 98 : k === 'skeleton' ? 76 : k === 'imp' ? 62 : 60) * sp.hpMult;
        const atkBase = (k === 'orc' ? 18 : k === 'skeleton' ? 15 : k === 'imp' ? 14 : 13) * sp.atkMult;
        const slotX = k === 'imp' ? Math.max(346, slots[i % slots.length].x) : slots[i % slots.length].x;
        this.enemies.push({
          id: this.nextId++,
          kind: k,
          speciesId: sp.id,
          isBoss: false,
          nameTr: sp.nameTr,
          nameEn: sp.nameEn,
          x: slotX,
          homeX: slotX,
          y: slots[i % slots.length].y,
          hp: Math.round(hpBase * scale),
          maxHp: Math.round(hpBase * scale),
          atk: Math.round(atkBase * scale),
          scale: (k === 'orc' ? 1.12 : 0.96) * sp.scaleMult,
          ranged: k === 'imp',
          frozen: false,
          burning: 0,
          hitFlash: 0,
          attackAnim: 0,
          walkPhase: i * 1.4,
          dead: false,
          deathAlpha: 1,
        });
      }
    }
  }

  private rollShopOffers(): void {
    const heroId = this.save.selectedHero;
    const heroPool = getAvailableSkillCardsForHero(heroId);
    const avail = heroPool.filter((c) => (this.pickedSkills[c.id] ?? 0) < 5);
    const pool = avail.length >= 3 ? avail : heroPool;

    // Guarantee at least 1 Hero-Exclusive OR Class-Exclusive (Yakıncı / Menzilli) specialty skill card in the 3-card shop!
    const specialCards = pool.filter((c) => c.heroOnly === heroId || c.classOnly !== undefined);
    const generalCards = pool.filter((c) => !c.heroOnly && !c.classOnly);

    const picks: SkillCardDef[] = [];
    if (specialCards.length > 0) {
      const shuffledSpecial = [...specialCards].sort(() => Math.random() - 0.5);
      // Pick 1 guaranteed specialty skill (and 50% chance for a 2nd specialty skill so every hero feels distinct!)
      picks.push(shuffledSpecial[0]);
      if (shuffledSpecial.length > 1 && Math.random() < 0.55) {
        picks.push(shuffledSpecial[1]);
      }
    }

    const remainingPool = [...generalCards, ...specialCards.filter((c) => !picks.includes(c))].sort(
      () => Math.random() - 0.5,
    );
    for (const c of remainingPool) {
      if (picks.length >= 3) break;
      if (!picks.includes(c)) picks.push(c);
    }

    // Shuffle final 3 offers so specialty card can appear in slot 1, 2, or 3
    picks.sort(() => Math.random() - 0.5);

    const scale = 1 + (this.stage - 1) * 0.22 + this.build.cardsBought * 0.08;
    const freeIdx = this.stage === 1 ? 1 : Math.random() < 0.25 ? 1 : -1;
    const heroDisc = this.masteryStars >= 4 ? 0.75 : 1;
    this.shopOffers = picks.map((def, idx) => ({
      offerId: this.nextId++,
      def,
      cost: idx === freeIdx ? 0 : Math.max(14, Math.round(def.baseCost * 1.95 * scale * (def.heroOnly ? heroDisc : 1))),
      bought: false,
    }));
  }

  private applyShopSkillEffect(skillId: string): void {
    switch (skillId) {
      case 'st_bleed':
        this.stBoost.bleed += 1;
        break;
      case 'st_poison':
        this.stBoost.poison += 1;
        this.stBoost.poisonDmg += 0.25;
        break;
      case 'st_chill':
        this.stBoost.chill += 20;
        break;
      case 'st_stun':
        this.stBoost.stun += 0.08;
        break;
      case 'st_blind':
        this.stBoost.blind += 0.12;
        break;
      case 'true_dmg':
        this.stBoost.trueDmg += 0.15;
        break;
      case 'anti_heal':
        this.stBoost.antiHeal = Math.min(0.9, this.stBoost.antiHeal + 0.5);
        break;
      case 'haste':
        this.stBoost.haste += 0.25;
        break;
      case 'extra_shot':
        this.build.extraShots += 1;
        break;
      case 'armor':
        this.build.armorPct = Math.min(0.78, this.build.armorPct + 0.24);
        break;
      case 'atk_up':
        this.build.atkMult += 0.4;
        break;
      case 'hp_heal':
        this.heroMaxHp = Math.round(this.heroMaxHp * 1.35);
        this.heroHp = Math.min(this.heroMaxHp, this.heroHp + Math.round(this.heroMaxHp * 0.45));
        break;
      case 'lifesteal':
        this.build.lifestealPct = Math.min(0.45, this.build.lifestealPct + 0.12);
        break;
      case 'ricochet':
        this.build.ricochetCount += 1;
        break;
      case 'headshot':
        this.build.headshotChance = Math.min(0.32, this.build.headshotChance + 0.07);
        break;
      case 'balls_on_hit':
        this.build.ballsOnHit += 2;
        break;
      case 'bonus_cup':
        this.build.bonusCupBalls += 5;
        break;
      case 'crit':
        this.build.critChance = Math.min(0.85, this.build.critChance + 0.2);
        this.build.critMult += 0.5;
        break;
      case 'freeze':
        this.build.freezeChance = Math.min(0.65, this.build.freezeChance + 0.22);
        break;
      case 'dodge':
        this.build.dodgeChance = Math.min(0.55, this.build.dodgeChance + 0.15);
        break;
      case 'thorns':
        this.build.thornsPct = Math.min(1.5, this.build.thornsPct + 0.45);
        break;
      case 'burn':
        this.build.burnDamagePct += 0.3;
        break;
      case 'gold_drop':
        this.build.goldBonusPct += 0.5;
        break;
      case 'gate_boost':
        this.build.gateBoost += 1;
        break;

      // ---- KARAKTERE ÖZEL YETENEKLER ----
      case 'hero_woodie_rain': {
        const sk = this.build.sk;
        sk.waveVolley += 0.6;
        break;
      }
      case 'hero_woodie_hawk': {
        const sk = this.build.sk;
        sk.critEvery = sk.critEvery > 0 ? Math.max(2, sk.critEvery - 1) : 3;
        break;
      }
      case 'hero_barb_frenzy': {
        const sk = this.build.sk;
        sk.ramp += 0.12;
        break;
      }
      case 'hero_barb_roar': {
        const sk = this.build.sk;
        sk.cheatDeath += 1;
        break;
      }
      case 'hero_knight_aegis': {
        const sk = this.build.sk;
        sk.waveShield += 0.2;
        break;
      }
      case 'hero_knight_smite': {
        const sk = this.build.sk;
        sk.bossDmg += 0.5;
        break;
      }
      case 'hero_rogue_assassinate': {
        const sk = this.build.sk;
        sk.execute = Math.min(0.4, sk.execute + 0.12);
        break;
      }
      case 'hero_rogue_fan': {
        const sk = this.build.sk;
        sk.critDodge += 1;
        break;
      }
      case 'hero_mage_blizzard': {
        const sk = this.build.sk;
        sk.frozenBonus += 0.6; this.build.freezeChance = Math.min(0.7, this.build.freezeChance + 0.1);
        break;
      }
      case 'hero_mage_supernova': {
        const sk = this.build.sk;
        sk.splash += 0.25;
        break;
      }
      case 'hero_heroine_crimson': {
        const sk = this.build.sk;
        sk.critHeal += 0.06;
        break;
      }
      case 'hero_heroine_rose': {
        const sk = this.build.sk;
        sk.counter = Math.min(0.8, sk.counter + 0.3);
        break;
      }
      case 'hero_dk_hellblade': {
        const sk = this.build.sk;
        sk.pctMaxHp += 0.06;
        break;
      }
      case 'hero_dk_fortress': {
        const sk = this.build.sk;
        sk.armorStack += 0.05;
        break;
      }
      case 'hero_wolf_frenzy': {
        const sk = this.build.sk;
        sk.rage += 0.5;
        break;
      }
      case 'hero_wolf_howl': {
        const sk = this.build.sk;
        sk.killChain += 1;
        break;
      }
      case 'hero_reaper_harvest': {
        const sk = this.build.sk;
        sk.healOnKill += 0.08;
        break;
      }
      case 'hero_reaper_lantern': {
        const sk = this.build.sk;
        sk.superOnKill += 25;
        break;
      }
      case 'hero_toad_plague': {
        const sk = this.build.sk;
        this.build.burnDamagePct += 0.15; sk.contagion += 1;
        break;
      }
      case 'hero_toad_slime': {
        const sk = this.build.sk;
        sk.stick = Math.min(0.8, sk.stick + 0.35);
        break;
      }
      case 'hero_nightmare_stampede': {
        const sk = this.build.sk;
        sk.opener += 1.5;
        break;
      }
      case 'hero_nightmare_mist': {
        const sk = this.build.sk;
        this.build.dodgeChance = Math.min(0.6, this.build.dodgeChance + 0.1); sk.dodgeEmpower += 1;
        break;
      }
      case 'hero_dancer_cyclone': {
        const sk = this.build.sk;
        sk.mark += 0.25;
        break;
      }
      case 'hero_dancer_fortune': {
        const sk = this.build.sk;
        sk.perfectGold += 12;
        break;
      }
      case 'hero_sorc_flow': {
        const sk = this.build.sk;
        sk.superGain += 0.5;
        break;
      }
      case 'hero_sorc_curse': {
        const sk = this.build.sk;
        sk.weaken += 0.1;
        break;
      }
      case 'hero_witch_cauldron': {
        const sk = this.build.sk;
        sk.waveHeal += 0.15;
        break;
      }
      case 'hero_witch_hex': {
        const sk = this.build.sk;
        this.build.burnDamagePct += 0.15; sk.burnBonus += 0.35;
        break;
      }
    }
  }

  /** Rewarded ad: take one card you can't afford (shown only on unaffordable cards). */
  buyShopCardWithAd(offerId: number): boolean {
    if (this.phase !== 'shop' || this.shopPicked) return false;
    const offer = this.shopOffers.find((o) => o.offerId === offerId);
    if (!offer || offer.bought) return false;
    audio.unlock();
    offer.bought = true;
    this.shopPicked = true;
    this.build.cardsBought += 1;
    this.save.stats.cards = (this.save.stats.cards ?? 0) + 1;
    this.pickedSkills[offer.def.id] = (this.pickedSkills[offer.def.id] ?? 0) + 1;
    this.applyShopSkillEffect(offer.def.id);
    this.persist();
    audio.playBuyCard();
    void haptics.medium();
    this.emitHud(true);
    this.shopAutoAdvanceTimer = window.setTimeout(() => {
      this.shopAutoAdvanceTimer = null;
      if (this.phase === 'shop') this.advanceAfterShop();
    }, 650);
    return true;
  }

  buyShopCard(offerId: number): boolean {
    if (this.phase !== 'shop' || this.shopPicked) return false;
    const offer = this.shopOffers.find((o) => o.offerId === offerId);
    if (!offer || offer.bought || this.cupBalls < offer.cost) return false;

    audio.unlock();
    this.cupBalls -= offer.cost;
    offer.bought = true;
    this.shopPicked = true;
    this.build.cardsBought += 1;
    this.save.stats.cards = (this.save.stats.cards ?? 0) + 1;
    this.pickedSkills[offer.def.id] = (this.pickedSkills[offer.def.id] ?? 0) + 1;
    this.applyShopSkillEffect(offer.def.id);

    this.persist();
    audio.playBuyCard();
    void haptics.medium();
    this.emitHud(true);

    // Authentic Cup Heroes flow: 1 card chosen -> smoothly advance to next wave!
    this.shopAutoAdvanceTimer = window.setTimeout(() => {
      this.shopAutoAdvanceTimer = null;
      if (this.phase === 'shop') this.advanceAfterShop();
    }, 420);
    return true;
  }

  rerollShop(): boolean {
    if (this.phase !== 'shop' || this.shopPicked) return false;
    if (this.freeRerolls > 0) {
      this.freeRerolls -= 1;
      audio.unlock();
      this.rollShopOffers();
      audio.playPegPing();
      this.emitHud(true);
      return true;
    }
    if (this.cupBalls < this.rerollCost) return false;
    audio.unlock();
    this.cupBalls -= this.rerollCost;
    this.rerollCost = Math.round(this.rerollCost * 1.35);
    this.rollShopOffers();
    audio.playPegPing();
    void haptics.light();
    this.emitHud(true);
    return true;
  }

  /** Called ONLY after the player completes the Rewarded Video Ad — grants ALL 3 cards for FREE! */
  claimAllShopCardsFromAd(): boolean {
    if (this.phase !== 'shop' || this.shopPicked) return false;
    const unbought = this.shopOffers.filter((o) => !o.bought);
    if (unbought.length === 0 || !this.shopGetAllOffered) return false;
    this.runGetAllUsed = true;
    this.shopGetAllOffered = false;

    audio.unlock();
    this.shopPicked = true;
    for (const offer of unbought) {
      offer.bought = true;
      this.build.cardsBought += 1;
      this.save.stats.cards = (this.save.stats.cards ?? 0) + 1;
      this.pickedSkills[offer.def.id] = (this.pickedSkills[offer.def.id] ?? 0) + 1;
      this.applyShopSkillEffect(offer.def.id);
    }

    this.persist();
    audio.playFanfare();
    void haptics.heavy();
    this.callbacks.onToast(this.save.lang === 'tr' ? '3 Yetenek Birden Kazanıldı!' : 'All 3 Skills Claimed!');
    this.emitHud(true);

    this.shopAutoAdvanceTimer = window.setTimeout(() => {
      this.shopAutoAdvanceTimer = null;
      if (this.phase === 'shop') this.advanceAfterShop();
    }, 520);
    return true;
  }

  advanceAfterShop(): void {
    if (this.phase !== 'shop') return;
    if (this.shopAutoAdvanceTimer !== null) {
      window.clearTimeout(this.shopAutoAdvanceTimer);
      this.shopAutoAdvanceTimer = null;
    }
    // Preserve all unspent balls into the next wave!
    this.cupBalls = Math.max(0, this.cupBalls);
    this.seedCupInsideBalls(Math.min(22, Math.max(5, this.cupBalls)));
    this.beginWalkToStage(this.caveStep > 0 ? this.stage : this.stage + 1);
  }

  // Meta Upgrades & Progression
  getSave(): SaveData {
    return this.save;
  }

  getTalentCost(id: TalentId): number {
    const def = TALENT_DEFS.find((t) => t.id === id)!;
    const lv = this.save.talents[id] ?? 0;
    // Slower meta progression: talents cost ~60% more and ramp faster.
    return Math.round((def.baseCost + lv * def.costStep) * 1.6 + lv * lv * 4);
  }

  upgradeTalent(id: TalentId): boolean {
    const def = TALENT_DEFS.find((t) => t.id === id);
    if (!def) return false;
    const lv = this.save.talents[id] ?? 0;
    if (lv >= def.maxLevel) return false;
    const cost = this.getTalentCost(id);
    if (this.save.gold < cost) return false;

    audio.unlock();
    this.save.gold -= cost;
    this.save.talents[id] = lv + 1;

    // Immediately reflect permanent upgrade into active run!
    if (id === 'hp') {
      this.heroMaxHp += 30;
      this.heroHp = Math.min(this.heroMaxHp, this.heroHp + 30);
    } else if (id === 'armor') {
      this.build.armorPct = Math.min(0.78, this.build.armorPct + 0.03);
    } else if (id === 'startBalls') {
      this.build.bonusCupBalls += 2;
    } else if (id === 'crit') {
      this.build.critChance = Math.min(0.85, this.build.critChance + 0.03);
    }

    this.persist();
    audio.playBuyCard();
    void haptics.medium();
    this.emitHud(true);
    return true;
  }

  getClaimableQuestsCount(): number {
    let count = 0;
    for (const q of QUEST_DEFS) {
      const stage = this.save.questStage[q.id] ?? 0;
      if (stage >= q.targets.length) continue;
      if ((this.save.stats[q.id] ?? 0) >= q.targets[stage]) count++;
    }
    return count;
  }

  claimQuest(id: QuestId): number {
    const def = QUEST_DEFS.find((q) => q.id === id);
    if (!def) return 0;
    const stage = this.save.questStage[id] ?? 0;
    if (stage >= def.targets.length) return 0;
    if ((this.save.stats[id] ?? 0) < def.targets[stage]) return 0;

    audio.unlock();
    const reward = def.gemRewards[stage];
    this.save.gems += reward;
    this.save.questStage[id] = stage + 1;
    this.persist();
    audio.playFanfare();
    void haptics.heavy();
    this.emitHud(true);
    return reward;
  }

  selectOrUnlockHero(id: HeroId): boolean {
    const def = HEROES[id];
    if (!this.save.unlockedHeroes.includes(id)) {
      if (this.save.gems < def.unlockGems) return false;
      this.save.gems -= def.unlockGems;
      this.save.unlockedHeroes.push(id);
      audio.playFanfare();
      void haptics.heavy();
    } else {
      audio.playBuyCard();
      void haptics.light();
    }
    this.save.selectedHero = id;
    this.persist();
    this.startChapter(this.save.chapter);
    return true;
  }

  upgradeHeroLevel(id: HeroId): boolean {
    if (!this.save.unlockedHeroes.includes(id)) return false;
    const lv = this.save.heroLevels[id] ?? 1;
    const cost = getHeroUpgradeCost(lv);
    if (this.save.gold < cost) return false;
    this.save.gold -= cost;
    this.save.heroLevels[id] = lv + 1;
    if (id === this.save.selectedHero) {
      const updated = this.computeHeroBaseStats(id);
      const newMax = Math.round(updated.maxHp * petMaxHpMult(this.save.activePet));
      const diff = Math.max(0, newMax - this.heroMaxHp);
      this.heroMaxHp = newMax;
      this.heroHp = Math.min(this.heroMaxHp, this.heroHp + diff);
    }
    this.persist();
    audio.playBuyCard();
    void haptics.light();
    this.emitHud(true);
    return true;
  }

  private syncHeroHpAfterGearChange(): void {
    const updated = this.computeHeroBaseStats(this.save.selectedHero);
    const newMax = Math.round(updated.maxHp * petMaxHpMult(this.save.activePet));
    const diff = newMax - this.heroMaxHp;
    this.heroMaxHp = newMax;
    if (diff > 0) {
      this.heroHp = Math.min(this.heroMaxHp, this.heroHp + diff);
    } else {
      this.heroHp = Math.min(this.heroMaxHp, this.heroHp);
    }
  }

  getMatchingBagCount(slot: GearSlot, rarity: Rarity): number {
    const bag = this.save.gearBag ?? [];
    let count = 0;
    for (const b of bag) {
      if (b.slot === slot && b.rarity === rarity) count += 1;
    }
    return count;
  }

  unequipGear(slot: GearSlot): boolean {
    const item = this.save.gear[slot];
    if (!item || item.equipped === false) return false;
    if (!Array.isArray(this.save.gearBag)) this.save.gearBag = [];
    const bagCopy: OwnedGearItem = createOwnedGearItem(slot, item.rarity, item.level);
    bagCopy.rune = item.rune ? { ...item.rune } : rollGearRune(slot, item.rarity);
    bagCopy.sPerk = item.sPerk;
    bagCopy.unique = item.unique;
    this.save.gearBag.unshift(bagCopy);
    item.equipped = false;
    this.syncHeroHpAfterGearChange();
    this.persist();
    audio.playBuyCard();
    void haptics.light();
    this.emitHud(true);
    return true;
  }

  equipBagItem(uid: string): boolean {
    if (!Array.isArray(this.save.gearBag)) return false;
    const idx = this.save.gearBag.findIndex((b) => b.uid === uid);
    if (idx < 0) return false;
    const [bagItem] = this.save.gearBag.splice(idx, 1);
    const cur = this.save.gear[bagItem.slot];
    if (cur && cur.equipped !== false) {
      const swapped: OwnedGearItem = createOwnedGearItem(cur.slot, cur.rarity, cur.level);
      swapped.rune = cur.rune ? { ...cur.rune } : rollGearRune(cur.slot, cur.rarity);
      swapped.sPerk = cur.sPerk;
      swapped.unique = cur.unique;
      this.save.gearBag.unshift(swapped);
    }
    this.save.gear[bagItem.slot] = {
      slot: bagItem.slot,
      rarity: bagItem.rarity,
      level: bagItem.level,
      cards: cur?.cards ?? 0,
      equipped: true,
      rune: bagItem.rune ? { ...bagItem.rune } : rollGearRune(bagItem.slot, bagItem.rarity),
      sPerk: bagItem.sPerk,
      unique: bagItem.unique,
    };
    this.syncHeroHpAfterGearChange();
    this.persist();
    audio.playBuyCard();
    void haptics.medium();
    this.emitHud(true);
    return true;
  }

  rerollGearRune(slot: GearSlot): GearRune | null {
    const item = this.save.gear[slot];
    if (!item || item.equipped === false) return null;
    const cost = getRuneRerollCost(item.rarity);
    if (this.save.gold < cost) return null;
    audio.unlock();
    this.save.gold -= cost;
    const nextRune = rollGearRune(slot, item.rarity, item.rune);
    item.rune = nextRune;
    this.syncHeroHpAfterGearChange();
    this.persist();
    audio.playBuyCard();
    void haptics.medium();
    this.emitHud(true);
    return nextRune;
  }

  mergeBagPair(uid: string): boolean {
    if (!Array.isArray(this.save.gearBag)) return false;
    const firstIdx = this.save.gearBag.findIndex((b) => b.uid === uid);
    if (firstIdx < 0) return false;
    const first = this.save.gearBag[firstIdx];
    const rIdx = RARITY_ORDER.indexOf(first.rarity);
    const req = getGearMergeRequiredCount(first.rarity);
    if (req <= 0 || rIdx < 0 || rIdx >= RARITY_ORDER.length - 1) return false;

    const matchIndices: number[] = [firstIdx];
    for (let i = 0; i < this.save.gearBag.length && matchIndices.length < req; i++) {
      if (i === firstIdx) continue;
      const b = this.save.gearBag[i];
      if (b.slot === first.slot && b.rarity === first.rarity) {
        matchIndices.push(i);
      }
    }
    if (matchIndices.length < req) return false;

    let mergedLevel = first.level;
    for (const idx of matchIndices) {
      mergedLevel = Math.max(mergedLevel, this.save.gearBag[idx].level);
    }

    // Remove from highest index to lowest so earlier indices remain valid
    matchIndices.sort((a, b) => b - a);
    for (const idx of matchIndices) {
      this.save.gearBag.splice(idx, 1);
    }

    const nextRarity = RARITY_ORDER[rIdx + 1];
    const merged = createOwnedGearItem(first.slot, nextRarity, mergedLevel);
    this.save.gearBag.unshift(merged);
    audio.unlock();
    this.persist();
    audio.playFanfare();
    void haptics.heavy();
    this.emitHud(true);
    return true;
  }

  upgradeGear(slot: GearSlot): boolean {
    const item = this.save.gear[slot];
    if (!item || item.equipped === false) return false;
    const cost = getGearUpgradeCost(item);
    if (this.save.gold < cost) return false;
    this.save.gold -= cost;
    item.level += 1;
    this.syncHeroHpAfterGearChange();
    this.persist();
    audio.playBuyCard();
    void haptics.light();
    this.emitHud(true);
    return true;
  }

  evolveGear(slot: GearSlot): boolean {
    const item = this.save.gear[slot];
    if (!item || item.equipped === false) return false;
    const idx = RARITY_ORDER.indexOf(item.rarity);
    const req = getGearMergeRequiredCount(item.rarity);
    if (req <= 0 || idx < 0 || idx >= RARITY_ORDER.length - 1) return false;

    if (!Array.isArray(this.save.gearBag)) this.save.gearBag = [];
    const needFromBag = req - 1;
    const bagMatchIndices: number[] = [];
    for (let i = 0; i < this.save.gearBag.length && bagMatchIndices.length < needFromBag; i++) {
      const b = this.save.gearBag[i];
      if (b.slot === slot && b.rarity === item.rarity) {
        bagMatchIndices.push(i);
      }
    }

    if (bagMatchIndices.length >= needFromBag) {
      for (const bi of bagMatchIndices) {
        item.level = Math.max(item.level, this.save.gearBag[bi].level);
      }
      bagMatchIndices.sort((a, b) => b - a);
      for (const bi of bagMatchIndices) {
        this.save.gearBag.splice(bi, 1);
      }
    } else if (item.cards >= req) {
      item.cards -= req;
    } else {
      return false;
    }

    audio.unlock();
    item.rarity = RARITY_ORDER[idx + 1];
    item.rune = rollGearRune(slot, item.rarity);
    this.syncHeroHpAfterGearChange();
    this.persist();
    audio.playFanfare();
    void haptics.heavy();
    this.emitHud(true);
    return true;
  }

  /** Enchant a gear piece to the next rarity tier (Normal -> Nadir -> Epik -> Efsanevi -> Mitik) using Gems! */
  enchantGear(slot: GearSlot): boolean {
    const item = this.save.gear[slot];
    if (!item || item.equipped === false) return false;
    const idx = RARITY_ORDER.indexOf(item.rarity);
    if (idx < 0 || idx >= RARITY_ORDER.length - 1) return false;
    const nextRarity = RARITY_ORDER[idx + 1];
    const gemCost = RARITY_META[nextRarity].enchantGems;
    if (this.save.gems < gemCost) return false;

    audio.unlock();
    this.save.gems -= gemCost;
    item.rarity = nextRarity;
    item.rune = rollGearRune(slot, nextRarity);
    this.syncHeroHpAfterGearChange();
    this.persist();
    audio.playFanfare();
    void haptics.heavy();
    this.emitHud(true);
    return true;
  }

  openSilverChest(): { slot: GearSlot; rarity: Rarity; cardsAdded: number } | null {
    if (this.save.gold < SILVER_CHEST_COST_GOLD) return null;
    audio.unlock();
    this.save.gold -= SILVER_CHEST_COST_GOLD;
    const slotDef = GEAR_SLOTS[Math.floor(Math.random() * GEAR_SLOTS.length)];
    const roll = Math.random();
    const rarity: Rarity = roll < 0.08 ? 'epic' : roll < 0.38 ? 'rare' : 'common';
    if (!Array.isArray(this.save.gearBag)) this.save.gearBag = [];
    this.save.gearBag.unshift(createOwnedGearItem(slotDef.slot, rarity, 1));
    const cardsAdded = 1;
    this.save.stats.chests = (this.save.stats.chests ?? 0) + 1;
    this.persist();
    audio.playBuyCard();
    void haptics.medium();
    this.emitHud(true);
    return { slot: slotDef.slot, rarity, cardsAdded };
  }

  openGearChest(): { slot: GearSlot; rarity: Rarity; bonusGold: number; cardsAdded: number } | null {
    if (this.save.gems < CHEST_COST_GEMS) return null;
    audio.unlock();
    this.save.gems -= CHEST_COST_GEMS;
    const slotDef = GEAR_SLOTS[Math.floor(Math.random() * GEAR_SLOTS.length)];
    const roll = Math.random();
    const rarity: Rarity = roll < 0.16 ? 'legendary' : roll < 0.48 ? 'epic' : 'rare';
    if (!Array.isArray(this.save.gearBag)) this.save.gearBag = [];
    this.save.gearBag.unshift(createOwnedGearItem(slotDef.slot, rarity, 1));
    const cardsAdded = 1;
    const bonusGold = 55 + this.save.chapter * 25;
    this.save.gold += bonusGold;
    this.save.stats.chests = (this.save.stats.chests ?? 0) + 1;
    this.persist();
    audio.playFanfare();
    void haptics.heavy();
    this.emitHud(true);
    return { slot: slotDef.slot, rarity, bonusGold, cardsAdded };
  }

  toggleSpeed(): void {
    this.speedMultiplier = this.speedMultiplier === 1 ? 2 : this.speedMultiplier === 2 ? 3 : 1;
    this.emitHud(true);
  }

  getStrikeBarPos(): number {
    return this.strikeBarPos;
  }

  isWaitingForStrike(): boolean {
    return this.phase === 'combat' && this.turn === 'hero' && this.waitingForStrike;
  }

  toggleAutoBattle(): boolean {
    this.autoBattle = !this.autoBattle;
    if (this.autoBattle && this.phase === 'combat' && this.turn === 'hero' && this.waitingForStrike) {
      this.waitingForStrike = false;
      this.pendingStrikeMult = 1;
      this.pendingStrikeForceCrit = false;
      this.shotDelay = 0.04;
    }
    this.emitHud(true);
    return this.autoBattle;
  }

  triggerPlayerStrike(): { tier: 'perfect' | 'good' | 'normal'; mult: number } | null {
    if (this.phase !== 'combat' || this.turn !== 'hero' || !this.waitingForStrike) return null;
    audio.unlock();
    const dist = Math.abs(this.strikeBarPos - 0.5);
    let tier: 'perfect' | 'good' | 'normal' = 'normal';
    let mult = 1;
    let forceCrit = false;

    if (dist <= 0.1) {
      tier = 'perfect';
      mult = 1.5;
      forceCrit = true;
      this.shakeMag = Math.max(this.shakeMag, 5.5);
      void haptics.heavy();
      this.floatingTexts.push({
        x: this.heroX + 18,
        y: GROUND_Y - 78,
        vy: -38,
        text: this.save.lang === 'tr' ? 'MÜKEMMEL! ×1.5' : 'PERFECT! ×1.5',
        color: '#FDE047',
        scale: 1.22,
        life: 0.85,
        maxLife: 0.85,
      });
    } else if (dist <= 0.25) {
      tier = 'good';
      mult = 1.2;
      void haptics.medium();
      this.floatingTexts.push({
        x: this.heroX + 18,
        y: GROUND_Y - 74,
        vy: -32,
        text: this.save.lang === 'tr' ? 'İYİ! ×1.2' : 'GOOD! ×1.2',
        color: '#4ADE80',
        scale: 1.05,
        life: 0.72,
        maxLife: 0.72,
      });
    } else {
      void haptics.light();
    }

    // Strike rewards: timing well pays balls for the card shop
    const strikeBalls = tier === 'perfect' ? 2 : tier === 'good' ? 1 : 0;
    if (tier === 'perfect') this.addSuperEnergy(10);
    if (tier === 'perfect') this.bumpWaveGoal('perfect');
    if (tier === 'perfect' && this.build.sk.perfectGold > 0) {
      const g = Math.round(this.build.sk.perfectGold * (1 + this.save.chapter * 0.15));
      this.save.gold += g;
      this.runGoldEarned += g;
      this.waveStrikeBalls += 1;
      this.skillText(`+${g} 🪙`, '#FDE047');
    }
    if (strikeBalls > 0) {
      this.waveStrikeBalls += strikeBalls;
      this.floatingTexts.push({
        x: this.heroX - 14,
        y: GROUND_Y - 104,
        vy: -30,
        text: `+${strikeBalls} ⚪`,
        color: '#E0F2FE',
        scale: 0.95,
        life: 0.9,
        maxLife: 0.9,
      });
    }

    this.pendingStrikeMult = mult;
    this.pendingStrikeForceCrit = forceCrit;
    this.waitingForStrike = false;
    this.shotDelay = 0;
    this.emitHud(true);
    return { tier, mult };
  }

  setPaused(p: boolean): void {
    this.paused = p;
  }

  setLang(lang: Lang): void {
    this.save.lang = lang;
    this.persist();
    this.emitHud(true);
  }

  setSoundEnabled(v: boolean): void {
    this.save.soundEnabled = v;
    audio.setEnabled(v);
    this.persist();
    this.emitHud(true);
  }

  setHapticsEnabled(v: boolean): void {
    this.save.hapticsEnabled = v;
    haptics.setEnabled(v);
    this.persist();
    this.emitHud(true);
  }

  private persist(): void {
    writeSave(this.save);
  }

  // Main Simulation Update
  private tutorialHold = false;
  private update(rawDt: number): void {
    this.elapsedSec += rawDt;
    if (this.paused || this.tutorialHold) return;

    // Game-Feel Hit-Stop: brief 45-95ms time slow on Crits & Boss Kills (shake still decays in real time!)
    let timeScale = 1;
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - rawDt);
      timeScale = 0.06;
    }
    // Parry "bullet time": while an enemy hit is inside the parry window, slow the action down so the timing reads
    if (this.phase === 'combat' && this.parryCue !== null && this.parryCue < PARRY_WINDOW && this.parryArmedCue === null && !this.autoBattle) {
      timeScale *= 0.42;
    }
    // Base tempo: battles play ~35% faster than before (x2 still doubles on top).
    const dt = rawDt * this.speedMultiplier * timeScale * GAME_TEMPO * (1 + Math.min(0.6, this.stBoost.haste));
    this.updateQte();
    this.updateJumpAndFx(rawDt);
    for (const e of this.enemies) if (e.wakeT !== undefined && e.wakeT < 10) e.wakeT += rawDt;
    pixelFx.update(dt);

    // Game-Feel Smooth Trauma-Squared Summed-Sine Shake (no noisy per-frame random jitter!)
    if (this.shakeMag > 0.15) {
      const norm = Math.min(1, this.shakeMag / 12);
      const power = norm * norm * 12 * (this.save.shakeStrength ?? 0.8);
      const t = this.elapsedSec * 42;
      this.shakeX = power * Math.sin(t * 1.7);
      this.shakeY = power * 0.72 * Math.sin(t * 2.3);
      this.shakeMag = Math.max(0, this.shakeMag - rawDt * 24);
    } else {
      this.shakeMag = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }

    if (this.cupPulse > 0) this.cupPulse = Math.max(0, this.cupPulse - rawDt * 4.5);
    if (this.screenFlash > 0) this.screenFlash = Math.max(0, this.screenFlash - rawDt * (this.screenFlashColor === '#EF4444' ? 2.6 : 5.5));

    if (this.phase === 'intro_story') {
      this.updateIntroStory(rawDt);
    } else if (this.phase === 'walk') {
      this.updateWalking(dt);
      this.updateCupInsideBalls(dt);
    } else if (this.phase === 'combat') {
      this.updateCombat(dt);
      this.updateCupInsideBalls(dt);
    } else if (this.phase === 'pour') {
      // Keep Cup Drop at a smooth, watchable speed even if x2 battle speed is active!
      this.updatePour(rawDt * (this.speedMultiplier >= 2 ? 1.15 : 1));
    } else {
      this.updateCupInsideBalls(rawDt);
    }

    // Swap-remove (no splice shuffling) — order doesn't matter for particles.
    const parts = this.particles;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= rawDt;
      if (p.life <= 0) {
        parts[i] = parts[parts.length - 1];
        parts.pop();
        continue;
      }
      if (p.kind === 'dust') {
        const drag = Math.max(0, 1 - rawDt * 5);
        p.vx *= drag;
        p.vy *= drag;
      }
      p.vy += p.gravity * rawDt;
      p.x += p.vx * rawDt;
      p.y += p.vy * rawDt;
    }

    if (this.floatingTexts.length > 36) this.floatingTexts.splice(0, this.floatingTexts.length - 36);
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= rawDt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
        continue;
      }
      ft.y += ft.vy * rawDt;
      if (ft.vx) ft.x += ft.vx * rawDt;
    }

    const now = performance.now();
    if (
      (this.phase === 'walk' || this.phase === 'combat' || this.phase === 'pour') &&
      now - this.lastHudAt > 110
    ) {
      this.emitHud(false);
    }
  }

  private updateIntroStory(dt: number): void {
    this.heroWalkPhase += dt * 3.4;
    if (this.heroAttackAnim > 0) this.heroAttackAnim = Math.max(0, this.heroAttackAnim - dt * 2.2);

    if (this.introBeat === 2) {
      // Shadow Boss rushes in from the right right behind Princess Alana!
      this.bossCutsceneX = Math.max(338, this.bossCutsceneX - 420 * dt);
      if (this.bossCutsceneX <= 344) {
        // Gently pulled back toward the Shadow Boss's grasp with rising purple shadow wisps
        this.princessX += (306 - this.princessX) * Math.min(1, dt * 6);
        if (Math.random() < 0.22) {
          this.spawnParticles(this.princessX, GROUND_Y - 36, '#A855F7', 1, 45);
        }
      }
    } else if (this.introBeat >= 3) {
      // Shadow Boss drags Princess Alana rapidly off-screen to the right!
      this.bossCutsceneX += 310 * dt;
      this.princessX = this.bossCutsceneX - 36;
      if (this.princessX < STAGE_W + 40 && Math.random() < 0.35) {
        this.spawnParticles(this.princessX, GROUND_Y - 22, '#A855F7', 1, 60);
      }
    }
  }

  private updateWalking(dt: number): void {
    const walkSpeed = 185;
    this.scrollX += walkSpeed * dt;
    this.heroWalkPhase += dt * 10.5;
    this.walkTimer -= dt;
    this.walkElapsed += dt;

    if (this.signpostX !== null) {
      this.signpostX -= walkSpeed * dt;
    }

    this.dustTimer -= dt;
    if (this.dustTimer <= 0) {
      this.dustTimer = 0.085;
      for (let d = 0; d < 2; d++) {
        this.particles.push({
          x: this.heroX - 14 + (Math.random() - 0.5) * 14,
          y: GROUND_Y + 12 + (Math.random() - 0.5) * 5,
          vx: -65 - Math.random() * 48,
          vy: -22 - Math.random() * 24,
          r: 4.5 + Math.random() * 4,
          color: d === 0 ? '#F3E3C3' : '#DFC394',
          life: 0.42,
          maxLife: 0.42,
          gravity: 30,
        });
      }
    }

    let allArrived = true;
    for (const e of this.enemies) {
      // Enemies stand idle on the ground while our hero walks toward them (move at exact ground scroll speed!)
      e.walkPhase += dt * 2.2;
      if (e.x > e.homeX) {
        e.x = Math.max(e.homeX, e.x - walkSpeed * dt);
        allArrived = false;
      }
    }

    if (allArrived) {
      this.walkTimer = 0;
      this.phase = 'combat';
      this.turn = 'hero';
      this.onWaveStartSkills();
      // Our hero ALWAYS starts first on every new wave!
      this.shotsLeft = 1 + this.build.extraShots + (Math.random() < this.stBoost.haste ? 1 : 0);
      this.shotDelay = 0.04;
      this.turnTimer = 0.22;
      this.pendingStrikeMult = 1;
      this.pendingStrikeForceCrit = false;
      this.waitingForStrike = !this.autoBattle;
      this.strikeBarPos = 0.12;
      this.strikeBarDir = 1;
      this.emitHud(true);
    }
  }

  /** Minimum horizontal separation between hero and enemy/boss so sprites NEVER overlap! */
  private getEnemySafeGap(e: CombatEnemy): number {
    if (e.kind === 'boss_golem') return 148;
    if (e.kind === 'boss_troll' || e.isBoss) return 112;
    if (e.kind === 'orc') return 82;
    return 68;
  }

  /** Always select the alive enemy closest to our hero (smallest x)! */
  private getNearestAliveEnemy(excludeIds?: Set<number>): CombatEnemy | null {
    let best: CombatEnemy | null = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (excludeIds && excludeIds.has(e.id)) continue;
      const dist = Math.abs(e.x - this.heroX);
      if (dist < bestDist) {
        bestDist = dist;
        best = e;
      }
    }
    return best;
  }

  private updateCupInsideBalls(dt: number): void {
    for (let i = 0; i < this.cupInsideBalls.length; i++) {
      const b = this.cupInsideBalls[i];
      b.vy += 420 * dt;
      b.ox += b.vx * dt;
      b.oy += b.vy * dt;

      // Bottom of inside cup
      const floorY = 58 - b.r;
      if (b.oy > floorY) {
        b.oy = floorY;
        b.vy = -Math.abs(b.vy) * 0.32;
        b.vx *= 0.82;
      }

      // Trapezoid side walls of the big Cup
      const t = Math.max(0, Math.min(1, (b.oy + 56) / 124));
      const halfW = 68 - t * 18 - b.r;
      if (b.ox < -halfW) {
        b.ox = -halfW;
        b.vx = Math.abs(b.vx) * 0.45;
      } else if (b.ox > halfW) {
        b.ox = halfW;
        b.vx = -Math.abs(b.vx) * 0.45;
      }

      // Soft separation between balls inside cup so they pile naturally!
      for (let j = i + 1; j < this.cupInsideBalls.length; j++) {
        const o = this.cupInsideBalls[j];
        const dx = o.ox - b.ox;
        const dy = o.oy - b.oy;
        const minD = b.r + o.r;
        const dist = Math.hypot(dx, dy);
        if (dist < minD && dist > 0.01) {
          const push = (minD - dist) * 0.45;
          const nx = dx / dist;
          const ny = dy / dist;
          b.ox -= nx * push;
          b.oy -= ny * push;
          o.ox += nx * push;
          o.oy += ny * push;
        }
      }
    }
  }

  private updateCombat(dt: number): void {
    this.heroWalkPhase += dt * 3;
    // Reinforcements marching in: hold the turn flow until they're in position
    if (this.enemies.some((e) => e.entering)) {
      for (const e of this.enemies) {
        if (!e.entering) continue;
        e.walkPhase += dt * 10;
        e.x = Math.max(e.homeX, e.x - 300 * dt);
        if (e.x <= e.homeX) e.entering = false;
      }
      if (!this.enemies.some((e) => e.entering)) {
        this.turn = 'hero';
        this.shotsLeft = 1 + this.build.extraShots;
        this.turnTimer = 0.3;
        this.emitHud(true);
      }
      return;
    }
    if (this.heroAttackAnim > 0) this.heroAttackAnim = Math.max(0, this.heroAttackAnim - dt * 3.8);
    if (this.heroHitFlash > 0) this.heroHitFlash = Math.max(0, this.heroHitFlash - dt * 3.5);
    if (this.heroSlashArc > 0) this.heroSlashArc = Math.max(0, this.heroSlashArc - dt * 4.5);

    for (const e of this.enemies) {
      e.walkPhase += dt * 4.5;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 4);
      if (e.attackAnim > 0) e.attackAnim = Math.max(0, e.attackAnim - dt * 3.5);
      if (e.dead) e.deathAlpha = Math.max(0, e.deathAlpha - dt * 3);
    }
    this.enemies = this.enemies.filter((e) => !e.dead || e.deathAlpha > 0.05);

    // Update Dropped White / Gold / Gem Balls
    for (let i = this.droppedBalls.length - 1; i >= 0; i--) {
      const b = this.droppedBalls[i];
      b.timer += dt;
      if (b.phase === 'bounce') {
        b.vy += 680 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y > GROUND_Y + 14) {
          b.y = GROUND_Y + 14;
          b.vy = -Math.abs(b.vy) * 0.45;
          b.vx *= 0.7;
        }
        if (b.timer >= 0.36) b.phase = 'magnet';
      } else {
        const dx = CUP_ICON_X - b.x;
        const dy = CUP_ICON_Y - b.y;
        const d = Math.hypot(dx, dy);
        if (d < 28) {
          this.cupBalls += b.value;
          this.cupPulse = 1;
          this.save.stats.balls = (this.save.stats.balls ?? 0) + b.value;
          this.addInsideCupBall(b.ballType);
          if (b.ballType === 'gold') {
            const bonusG = Math.round(4 * this.getGoldMultiplier());
            this.save.gold += bonusG;
            this.runGoldEarned += bonusG;
          } else if (b.ballType === 'gem') {
            this.save.gems += 1;
            this.runGemsEarned += 1;
          }
          this.droppedBalls.splice(i, 1);
          audio.playCollectBall();
          this.emitHud(true);
        } else {
          b.x += (dx / d) * 650 * dt;
          b.y += (dy / d) * 650 * dt;
        }
      }
    }

    // Update Projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      if (p.fromEnemy) {
        const dx = this.heroX - p.x;
        const dy = GROUND_Y - 22 - p.y;
        const d = Math.hypot(dx, dy);
        if (d < 20) {
          const attacker = this.enemies.find((e) => e.id === p.targetId && !e.dead) ?? null;
          this.damageHero(p.damage, attacker);
          this.projectiles.splice(i, 1);
        } else {
          p.vx = (dx / d) * 430;
          p.vy = (dy / d) * 430;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
      } else {
        const target =
          this.enemies.find((e) => e.id === p.targetId && !e.dead) ?? this.getNearestAliveEnemy();
        if (!target) {
          this.projectiles.splice(i, 1);
          continue;
        }
        const tx = target.x;
        const ty = target.y - 30 * target.scale;
        const dx = tx - p.x;
        const dy = ty - p.y;
        const d = Math.hypot(dx, dy);
        if (d < 22) {
          p.hitIds.add(target.id);
          this.hitEnemy(target, p.damage, p.isCrit);

          if (p.bouncesLeft > 0) {
            const next = this.getNearestAliveEnemy(p.hitIds);
            if (next) {
              p.bouncesLeft -= 1;
              p.targetId = next.id;
              p.damage = Math.round(p.damage * 0.5);
              continue;
            }
          }
          this.projectiles.splice(i, 1);
        } else {
          p.vx = (dx / d) * 540;
          p.vy = (dy / d) * 540;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
      }
    }

    // Check Stage Clear!
    const aliveEnemies = this.enemies.filter((e) => !e.dead);
    if (aliveEnemies.length === 0 && this.projectiles.length === 0 && this.reserveEnemies.length > 0) {
      this.bringReinforcements();
      return;
    }
    if (aliveEnemies.length === 0 && this.projectiles.length === 0 && this.droppedBalls.length === 0) {
      if (this.caveStep > 0) {
        this.onCaveWaveCleared();
        return;
      }
      if (this.gameMode !== 'chapters') {
        const max = modeMaxStages(this.gameMode);
        if (this.gameMode === 'tower') {
          const floor = this.towerStart + this.stage - 1;
          this.onTowerFloorCleared(floor);
          if (floor >= TOWER_MAX_FLOOR) this.finishMode(true);
          else this.finishWaveRewards();
          return;
        }
        if (max > 0 && this.stage >= max) this.finishMode(true);
        else this.finishWaveRewards();
        return;
      }
      if (this.stage >= STAGES_PER_CHAPTER) {
        const chapGold = Math.round((80 + this.save.chapter * 40) * this.getGoldMultiplier());
        const chapGems = 12 + this.save.chapter * 4;
        if (this.save.chapter >= 6) {
          const stones = this.save.chapter % 15 === 0 ? 3 : 1;
          this.save.sStones = (this.save.sStones ?? 0) + stones;
        }
        this.save.gold += chapGold;
        this.save.gems += chapGems;
        this.runGoldEarned += chapGold;
        this.runGemsEarned += chapGems;
        // Award 1 Equipment Item Drop with ultra-low high-tier odds (never hands out Mythic/Legendary early!)
        const dropSlotDef = GEAR_SLOTS[Math.floor(Math.random() * GEAR_SLOTS.length)];
        const rRoll = Math.random();
        let dropRarity: Rarity = 'common';
        if (this.save.chapter <= 3) {
          // Ch 1..3: 85% Normal, 13.5% Nadir, 1.5% Epik, 0% Efsanevi, 0% Mitik
          if (rRoll < 0.015) dropRarity = 'epic';
          else if (rRoll < 0.15) dropRarity = 'rare';
          else dropRarity = 'common';
        } else if (this.save.chapter <= 9) {
          // Ch 4..9: 78% Normal, 18% Nadir, 3.55% Epik, 0.45% Efsanevi, 0% Mitik
          if (rRoll < 0.0045) dropRarity = 'legendary';
          else if (rRoll < 0.04) dropRarity = 'epic';
          else if (rRoll < 0.22) dropRarity = 'rare';
          else dropRarity = 'common';
        } else {
          // Ch 10+: 74% Normal, 20% Nadir, 5.2% Epik, 0.75% Efsanevi, 0.05% Mitik
          if (rRoll < 0.0005) dropRarity = 'mythic';
          else if (rRoll < 0.008) dropRarity = 'legendary';
          else if (rRoll < 0.06) dropRarity = 'epic';
          else if (rRoll < 0.26) dropRarity = 'rare';
          else dropRarity = 'common';
        }
        if (!Array.isArray(this.save.gearBag)) this.save.gearBag = [];
        this.save.gearBag.unshift(createOwnedGearItem(dropSlotDef.slot, dropRarity, 1));
        this.runGearDropWon = { slot: dropSlotDef.slot, rarity: dropRarity, autoUpgraded: false };

        // Award 1 Hero-Specific Stat or Ability Card on chapter victory!
        if (!this.save.heroCards) this.save.heroCards = {};
        const heroCardsPool = getHeroCardsForHero(this.save.selectedHero).filter(
          (c) => (this.save.heroCards[c.id] ?? 0) < HERO_CARD_MAX_LEVEL
        );
        if (heroCardsPool.length > 0) {
          const picked = heroCardsPool[Math.floor(Math.random() * heroCardsPool.length)];
          const newLevel = Math.min(HERO_CARD_MAX_LEVEL, (this.save.heroCards[picked.id] ?? 0) + 1);
          this.save.heroCards[picked.id] = newLevel;
          this.runHeroCardWon = { cardId: picked.id, newLevel };
        }
        if (this.save.chapter + 1 > this.save.bestChapter) {
          this.save.bestChapter = Math.min(CHAPTERS.length, this.save.chapter + 1);
          this.save.bestStage = 1;
        }
        this.save.chaptersCleared = (this.save.chaptersCleared ?? 0) + 1;
        this.persist();
        this.phase = 'chapter_clear';
        audio.playFanfare();
        void haptics.heavy();
        this.emitHud(true);
      } else {
        this.finishWaveRewards();
      }
      return;
    }

    // Handle active Hero melee dash (Barbarian / Knight sprinting in for heavy slam!)
    if (this.heroMeleePhase !== 'none') {
      const target =
        this.enemies.find((e) => e.id === this.heroMeleeTargetId && !e.dead) ?? this.getNearestAliveEnemy();
      if (this.heroMeleePhase === 'forward') {
        if (!target) {
          this.heroMeleePhase = 'back';
          return;
        }
        this.heroWalkPhase += dt * 12;
        this.heroX += 460 * dt;
        const stopX = target.x - this.getEnemySafeGap(target);
        if (this.heroX >= stopX) {
          this.heroX = Math.max(HERO_HOME_X, stopX);
          this.heroAttackAnim = 1;
          this.heroSlashArc = 1;
          this.shakeMag = Math.max(this.shakeMag, 4.5);
          const meleeFxId =
            this.save.selectedHero === 'werewolf' ||
            this.save.selectedHero === 'barbarian' ||
            this.save.selectedHero === 'toad' ||
            this.save.selectedHero === 'nightmare'
              ? 'claw-swipe'
              : 'sword-slash';
          pixelFx.spawn(meleeFxId, this.heroX + 12, GROUND_Y + 4, { scale: 0.92, speed: 1.45 });
          this.hitEnemy(target, this.heroMeleeDamage, this.heroMeleeCrit);
          // Ricochet/Cleave splashes to closest additional enemies on melee slam!
          if (this.build.ricochetCount > 0) {
            const extras = this.enemies
              .filter((e) => !e.dead && e.id !== target.id)
              .sort((a, b) => a.x - b.x)
              .slice(0, this.build.ricochetCount);
            for (const ex of extras) {
              this.hitEnemy(ex, Math.round(this.heroMeleeDamage * 0.78), false);
            }
          }
          this.heroMeleePhase = 'back';
        }
        return;
      } else {
        this.heroWalkPhase += dt * 11;
        this.heroX -= 440 * dt;
        if (this.heroX <= HERO_HOME_X) {
          this.heroX = HERO_HOME_X;
          this.heroMeleePhase = 'none';
          this.heroMeleeTargetId = null;
        }
        return;
      }
    }

    // Parry cue: how close the next enemy hit is (1 = far, 0 = landing now)
    this.parryCue = null;
    if (this.turn === 'enemy' && !this.autoBattle) {
      if (this.meleeAttackerId !== null && (this.meleeDashPhase === 'forward' || this.meleeDashPhase === 'windup')) {
        const a = this.enemies.find((e) => e.id === this.meleeAttackerId);
        if (a) {
          const dash = Math.max(0, a.x - (this.heroX + this.getEnemySafeGap(a))) / 360;
          const left = (this.meleeDashPhase === 'windup' ? Math.max(0, this.windupLeft) : 0) + dash;
          this.parryCue = Math.max(0, Math.min(1, left / (WINDUP_SEC + 0.08)));
          this.parryFrom = { x: a.x, y: a.y - 86 * a.scale };
        }
      }
      for (const p of this.projectiles) {
        if (!p.fromEnemy) continue;
        const t = Math.hypot(this.heroX - p.x, GROUND_Y - 22 - p.y) / 430 / 0.55;
        if (t < (this.parryCue ?? 2)) this.parryFrom = { x: p.x, y: p.y - 30 };
        this.parryCue = Math.min(this.parryCue ?? 1, Math.max(0, Math.min(1, t)));
      }
      if (this.parryCue === null) this.parryFrom = null;
      if (this.parryCue !== null && !this.parryTipShown && this.save.chapter <= 3 && this.save.tutorialDone) {
        this.parryTipShown = true;
        this.callbacks.onToast(this.save.lang === 'tr' ? 'İpucu: Halka sarı bölgeye girince (ŞİMDİ!) dokun → SAVUŞTUR!' : 'Tip: tap when the ring enters the yellow zone (NOW!) to PARRY!');
      }
    }

    // Handle active enemy melee walk-step or attack-dash animation
    if (this.meleeAttackerId !== null) {
      const attacker = this.enemies.find((e) => e.id === this.meleeAttackerId);
      if (!attacker || attacker.dead) {
        this.meleeAttackerId = null;
        this.meleeDashPhase = 'none';
      } else if (this.meleeDashPhase === 'step') {
        // 2-step walking approach: enemy walks 1 step closer and stops at new homeX!
        const minStandX = this.heroX + this.getEnemySafeGap(attacker) + 12;
        attacker.homeX = Math.max(minStandX, attacker.homeX);
        attacker.walkPhase += dt * 10.5;
        attacker.x -= 280 * dt;
        if (attacker.x <= attacker.homeX) {
          attacker.x = attacker.homeX;
          this.meleeAttackerId = null;
          this.meleeDashPhase = 'none';
          this.turnTimer = 0.16;
        }
        return;
      } else if (this.meleeDashPhase === 'windup') {
        this.windupLeft -= dt / this.speedMultiplier; // same readable tell at x2 / x3
        const k = 1 - Math.max(0, this.windupLeft) / WINDUP_SEC;
        attacker.x = attacker.homeX + Math.sin(k * Math.PI * 0.5) * 14; // rear back
        attacker.hitFlash = Math.max(attacker.hitFlash, k > 0.6 ? 0.25 : 0);
        if (this.windupLeft <= 0) this.meleeDashPhase = 'forward';
        return;
      } else if (this.meleeDashPhase === 'forward') {
        attacker.walkPhase += dt * 16;
        attacker.x -= 360 * dt;
        const hitStopX = this.heroX + this.getEnemySafeGap(attacker);
        if (attacker.x <= hitStopX) {
          attacker.x = hitStopX;
          attacker.attackAnim = 1;
          this.damageHero(this.enemyAtk(attacker), attacker);
          this.meleeDashPhase = 'back';
        }
        return;
      } else if (this.meleeDashPhase === 'back') {
        const minStandX = this.heroX + this.getEnemySafeGap(attacker) + 12;
        attacker.homeX = Math.max(minStandX, attacker.homeX);
        attacker.x += 520 * dt;
        if (attacker.x >= attacker.homeX) {
          attacker.x = attacker.homeX;
          this.meleeAttackerId = null;
          this.meleeDashPhase = 'none';
          this.turnTimer = 0.16;
        }
        return;
      }
    }

    if (this.projectiles.length > 0) return;

    // Turn-based flow (Hero ALWAYS goes first -> Enemies Walk 2 Steps or Shoot -> Hero Volley)
    if (this.turn === 'hero') {
      if (this.waitingForStrike && this.shotsLeft > 0) {
        // Oscillate the active timing bar smoothly while waiting for player's tap!
        const barSpeed = 1.42 / (Math.max(1, this.speedMultiplier) * GAME_TEMPO);
        this.strikeBarPos += this.strikeBarDir * barSpeed * dt;
        if (this.strikeBarPos >= 1) {
          this.strikeBarPos = 1;
          this.strikeBarDir = -1;
        } else if (this.strikeBarPos <= 0) {
          this.strikeBarPos = 0;
          this.strikeBarDir = 1;
        }
        return;
      }
      if (this.shotsLeft > 0) {
        this.shotDelay -= dt;
        if (this.shotDelay <= 0) {
          this.fireHeroAttack();
          this.shotsLeft -= 1;
          this.shotDelay = 0.16;
        }
      } else {
        if (!this.petActedThisTurn) {
          this.petActedThisTurn = true;
          this.petAct();
        }
        this.turnTimer -= dt;
        if (this.turnTimer <= 0) {
          this.petActedThisTurn = false;
          this.turn = 'enemy';
          this.activeEnemyIdx = 0;
          this.turnTimer = 0.28;
          this.emitHud(true);
        }
      }
    } else {
      this.turnTimer -= dt;
      if (this.turnTimer <= 0) {
        // Order enemy actions front-to-back (nearest to hero first)
        const alive = this.enemies.filter((e) => !e.dead).sort((a, b) => a.x - b.x);
        if (this.activeEnemyIdx < alive.length) {
          const attacker = alive[this.activeEnemyIdx++];

          // Healer species patch up their most wounded ally
          if (!attacker.dead && getSpecies(attacker.speciesId)?.trait === 'healer') {
            const hurt = alive
              .filter((o) => o !== attacker && !o.dead && o.hp < o.maxHp)
              .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
            if (hurt) {
              const heal = Math.max(1, Math.round(hurt.maxHp * 0.1));
              hurt.hp = Math.min(hurt.maxHp, hurt.hp + heal);
              pixelFx.spawn('heal', hurt.x, hurt.y + 4, { scale: 0.72, speed: 1.4 });
              this.floatingTexts.push({
                x: hurt.x,
                y: hurt.y - 70 * hurt.scale,
                vy: -28,
                text: `+${heal}`,
                color: '#4ADE80',
                scale: 0.9,
                life: 0.7,
                maxLife: 0.7,
              });
            }
          }
          if (attacker.wbLayers !== undefined) attacker.wbTurns = (attacker.wbTurns ?? 0) + 1;
          // Regenerating species heal a little at the start of their turn
          if (!attacker.dead && getSpecies(attacker.speciesId)?.trait === 'regen' && attacker.hp < attacker.maxHp) {
            const heal = Math.max(0, Math.round(attacker.maxHp * 0.06 * this.enemyHealMult()));
            attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
            this.floatingTexts.push({
              x: attacker.x,
              y: attacker.y - 70 * attacker.scale,
              vy: -28,
              text: `+${heal}`,
              color: '#4ADE80',
              scale: 0.9,
              life: 0.7,
              maxLife: 0.7,
            });
          }

          // Status ticks at the start of this foe's turn (poison, bleeding, stun, blind, root)
          if (!attacker.dead && attacker.st && this.tickEnemyStatus(attacker)) {
            this.turnTimer = 0.2;
            return;
          }

          // Apply Flame Burn DoT at start of enemy's turn!
          if (attacker.burning > 0 && !attacker.dead) {
            const base = this.computeHeroBaseStats(this.save.selectedHero);
            const burnDmg = Math.max(
              5,
              Math.round(base.atk * this.build.atkMult * Math.max(0.25, this.build.burnDamagePct) * attacker.burning),
            );
            attacker.hp -= burnDmg;
            attacker.hitFlash = 0.8;
            this.spawnParticles(attacker.x, attacker.y - 34, '#F97316', 6, 100);
            this.floatingTexts.push({
              x: attacker.x,
              y: attacker.y - 76 * attacker.scale,
              vy: -30,
              text: `-${burnDmg}`,
              color: '#FB923C',
              scale: 0.95,
              life: 0.65,
              maxLife: 0.65,
            });
            if (attacker.hp <= 0) {
              this.killEnemy(attacker);
              this.turnTimer = 0.18;
              return;
            }
          }

          if (attacker.st && attacker.st.stun > 0) {
            attacker.st.stun -= 1;
            this.statusText(attacker, this.save.lang === 'tr' ? 'SERSEM!' : 'STUNNED!', '#FDE047');
            this.turnTimer = 0.22;
          } else if (attacker.frozen || attacker.stuck) {
            const wasStuck = !attacker.frozen;
            attacker.frozen = false;
            attacker.stuck = false;
            this.floatingTexts.push({
              x: attacker.x,
              y: attacker.y - 68,
              vy: -26,
              text: wasStuck ? (this.save.lang === 'tr' ? 'YAPIŞTI!' : 'STUCK!') : this.save.lang === 'tr' ? 'DONDU!' : 'FROZEN!',
              color: '#7DD3FC',
              scale: 0.95,
              life: 0.72,
              maxLife: 0.72,
            });
            this.turnTimer = 0.22;
          } else if (attacker.ranged && attacker.wakeT !== undefined) {
            // Ice Dragon: rears up and calls icicles down on the hero
            attacker.attackAnim = 1;
            const per = Math.max(1, Math.round(this.enemyAtk(attacker) * 0.4));
            for (let k = 0; k < 3; k++) {
              this.projectiles.push({
                id: this.nextId++, x: this.heroX + (k - 1) * 14, y: GROUND_Y - 220 - k * 70, vx: 0, vy: 300,
                targetId: attacker.id, damage: per, isCrit: false, fromEnemy: true, kind: 'icicle', bouncesLeft: 0, hitIds: new Set(),
              });
            }
            this.shakeMag = Math.max(this.shakeMag, 4);
            this.turnTimer = 0.9;
          } else if (attacker.ranged) {
            // Ranged enemy shoots from afar!
            attacker.attackAnim = 1;
            this.projectiles.push({
              id: this.nextId++,
              x: attacker.x - 16,
              y: attacker.y - 34,
              vx: -380,
              vy: 0,
              targetId: attacker.id,
              damage: this.enemyAtk(attacker),
              isCrit: false,
              fromEnemy: true,
              kind: 'enemy_bolt',
              bouncesLeft: 0,
              hitIds: new Set(),
            });
            this.turnTimer = 0.28;
          } else {
            // Melee enemy has a 2-step walking distance to reach safe melee strike range (never overlapping hero!)
            const standX = this.heroX + this.getEnemySafeGap(attacker) + 12;
            const remDist = attacker.homeX - standX;
            if (remDist > 10 && attacker.st && attacker.st.root > 0) {
              // Rooted: can't advance this turn
              this.statusText(attacker, this.save.lang === 'tr' ? 'KÖK!' : 'ROOTED!', '#86EFAC');
              this.turnTimer = 0.2;
            } else if (remDist > 10) {
              // Step 1 advances halfway; Step 2 reaches standX!
              const stepDist = remDist > 75 ? Math.round(remDist * 0.52) : remDist;
              attacker.homeX = Math.max(standX, attacker.homeX - stepDist);
              this.meleeAttackerId = attacker.id;
              this.meleeDashPhase = 'step';
            } else {
              // Already closed the 2-step distance -> perform melee attack from safe distance!
              attacker.homeX = Math.max(standX, attacker.homeX);
              this.meleeAttackerId = attacker.id;
              // Short wind-up first: readable tell + time for the player to parry
              this.meleeDashPhase = this.autoBattle ? 'forward' : 'windup';
              this.windupLeft = WINDUP_SEC;
            }
          }
        } else {
          // Enemies finished their turn -> recharge hero shots for next Hero turn!
          const drain = this.mods.reduce((a, m) => a + (m.turnDrain ?? 0), 0);
          if (drain > 0 && this.heroHp > 1) {
            const d = Math.max(1, Math.round(this.heroMaxHp * drain));
            this.heroHp = Math.max(1, this.heroHp - d);
            this.floatingTexts.push({ x: this.heroX, y: GROUND_Y - 64, vy: -26, text: `-${d}`, color: '#A78BFA', scale: 0.85, life: 0.6, maxLife: 0.6 });
          }
          this.turn = 'hero';
          this.parryArmedCue = null;
          this.parryLockUntil = 0;
          this.skKillChainUsed = 0;
          this.shotsLeft = 1 + this.build.extraShots + (Math.random() < this.stBoost.haste ? 1 : 0);
          this.shotDelay = 0.04;
          this.turnTimer = 0.22;
          this.pendingStrikeMult = 1;
          this.pendingStrikeForceCrit = false;
          this.waitingForStrike = !this.autoBattle;
          this.strikeBarPos = 0.12;
          this.strikeBarDir = 1;
          if (this.heroFrozenTurns > 0) {
            this.heroFrozenTurns -= 1;
            this.shotsLeft = 0;
            this.waitingForStrike = false;
            this.turnTimer = 0.7;
            this.petActedThisTurn = true;
            this.spawnParticles(this.heroX, GROUND_Y - 40, '#A5F3FC', 14, 120);
            this.floatingTexts.push({ x: this.heroX + 6, y: GROUND_Y - 100, vy: -24, text: this.save.lang === 'tr' ? 'DONDUN! Tur geçti' : 'FROZEN! Turn skipped', color: '#A5F3FC', scale: 1, life: 1, maxLife: 1 });
          }
          this.emitHud(true);
        }
      }
    }
  }

  private fireHeroAttack(): void {
    // Always target the nearest alive enemy!
    const target = this.getNearestAliveEnemy();
    if (!target) return;
    const base = this.computeHeroBaseStats(this.save.selectedHero);

    let dmg = base.atk * this.build.atkMult * this.pendingStrikeMult;
    // Balance: only the first shot of a turn hits at full power; bonus shots deal 55%
    const totalShots = 1 + this.build.extraShots;
    if (this.shotsLeft < totalShots) dmg *= 0.55;
    const sk = this.build.sk;
    this.skAttackCount++;
    this.skWaveAttacks++;
    let isCrit = this.pendingStrikeForceCrit || Math.random() < this.build.critChance;
    if (sk.critEvery > 0 && this.skAttackCount % sk.critEvery === 0) isCrit = true;
    if (isCrit) dmg *= this.build.critMult;
    if (sk.ramp > 0) dmg *= 1 + sk.ramp * (this.skWaveAttacks - 1);
    if (sk.rage > 0 && this.heroHp < this.heroMaxHp * 0.5) dmg *= 1 + sk.rage;
    if (sk.opener > 0 && this.skOpenerReady) {
      this.skOpenerReady = false;
      dmg *= 1 + sk.opener;
      this.skillText(this.save.lang === 'tr' ? 'HÜCUM!' : 'CHARGE!', '#C4B5FD');
    }
    if (sk.dodgeEmpower > 0 && this.skDodgeEmpowered) {
      this.skDodgeEmpowered = false;
      dmg *= 1 + sk.dodgeEmpower;
      this.skillText(this.save.lang === 'tr' ? 'KABUS DARBESİ!' : 'NIGHTMARE STRIKE!', '#A78BFA');
    }
    if (isCrit && sk.critHeal > 0) {
      const h = Math.round(this.heroMaxHp * sk.critHeal);
      this.heroHp = Math.min(this.heroMaxHp, this.heroHp + h);
      pixelFx.spawn('heal', this.heroX, GROUND_Y + 4, { scale: 0.72, speed: 1.5 });
    }
    if (isCrit && sk.critDodge > 0) this.skCritDodgeCharges = Math.min(sk.critDodge, this.skCritDodgeCharges + 1);

    const heroDef = HEROES[this.save.selectedHero];
    this.heroAttackAnim = 1;
    audio.playAttack();

    if (!heroDef.ranged) {
      // Melee hero dashes across the road for a physical slash!
      this.heroMeleeTargetId = target.id;
      this.heroMeleeDamage = Math.round(dmg);
      this.heroMeleeCrit = isCrit;
      this.heroMeleePhase = 'forward';
      return;
    }

    const kindMap: Record<HeroId, Projectile['kind']> = {
      woodie: 'arrow',
      barbarian: 'axe',
      knight: 'axe',
      rogue: 'dagger',
      mage: 'bolt',
      heroine: 'dagger',
      dark_knight: 'axe',
      werewolf: 'axe',
      reaper: 'bolt',
      toad: 'axe',
      nightmare: 'axe',
      dancer: 'bolt',
      sorcerer: 'bolt',
      witch: 'bolt',
    };

    this.projectiles.push({
      id: this.nextId++,
      x: this.heroX + 20,
      y: GROUND_Y - 26,
      vx: 480,
      vy: 0,
      targetId: target.id,
      damage: Math.round(dmg),
      isCrit,
      fromEnemy: false,
      kind: kindMap[this.save.selectedHero],
      bouncesLeft: this.build.ricochetCount,
      hitIds: new Set(),
    });
  }

  private hitEnemy(enemy: CombatEnemy, damage: number, isCrit: boolean): void {
    if (enemy.dead) return;

    const sp = getSpecies(enemy.speciesId);
    // Swift species dodge some hits
    if (sp?.trait === 'swift' && Math.random() < 0.15) {
      this.floatingTexts.push({
        x: enemy.x,
        y: enemy.y - 64 * enemy.scale,
        vy: -32,
        text: this.save.lang === 'tr' ? 'KAÇTI!' : 'MISS!',
        color: '#E2E8F0',
        scale: 0.95,
        life: 0.6,
        maxLife: 0.6,
      });
      return;
    }
    // True damage: a slice of the hit that ignores armour and shields
    const trueSlice = this.stBoost.trueDmg > 0 ? Math.max(1, Math.round(damage * this.stBoost.trueDmg)) : 0;
    if (sp?.trait === 'armored') damage = Math.max(1, Math.round(damage * 0.75));
    // Shield species: the first hit only breaks the shield
    if (sp?.trait === 'shield' && enemy.shieldUp !== false) {
      if (trueSlice > 0) {
        enemy.hp -= trueSlice;
        this.floatingTexts.push({ x: enemy.x + 10, y: enemy.y - 58 * enemy.scale, vy: -26, text: `-${trueSlice}`, color: '#F5F5F5', scale: 0.8, life: 0.6, maxLife: 0.6 });
        if (enemy.hp <= 0) {
          this.killEnemy(enemy);
          return;
        }
      }
      enemy.shieldUp = false;
      enemy.hitFlash = 1;
      pixelFx.spawn('hit-spark', enemy.x - 10, enemy.y - 20, { scale: 0.9, speed: 1.3 });
      this.spawnParticles(enemy.x - 12, enemy.y - 30, '#93C5FD', 10, 150);
      this.floatingTexts.push({
        x: enemy.x,
        y: enemy.y - 70 * enemy.scale,
        vy: -30,
        text: this.save.lang === 'tr' ? 'KALKAN KIRILDI!' : 'SHIELD BROKEN!',
        color: '#93C5FD',
        scale: 0.95,
        life: 0.8,
        maxLife: 0.8,
      });
      this.addSuperEnergy(4);
      return;
    }
    this.addSuperEnergy(7);

    const sk = this.build.sk;
    if (sk.bossDmg > 0 && enemy.isBoss) damage *= 1 + sk.bossDmg;
    if (sk.frozenBonus > 0 && enemy.frozen) damage *= 1 + sk.frozenBonus;
    if (sk.burnBonus > 0 && enemy.burning > 0) damage *= 1 + sk.burnBonus;
    if (enemy.st) {
      if (enemy.st.bleedTurns > 0) damage *= BLEED_MULT;
      if (enemy.st.root > 0) damage *= ROOT_MULT;
    }
    if (sk.mark > 0) {
      if (enemy.marked) damage *= 1 + sk.mark;
      enemy.marked = true;
    }
    if (sk.pctMaxHp > 0) damage += enemy.maxHp * sk.pctMaxHp * (enemy.isBoss ? 0.4 : 1);
    damage = Math.max(1, Math.round(damage));
    let isHeadshot = !enemy.isBoss && this.build.headshotChance > 0 && Math.random() < this.build.headshotChance;
    if (!isHeadshot && sk.execute > 0 && !enemy.isBoss && enemy.hp - damage < enemy.maxHp * sk.execute) isHeadshot = true;
    let finalDmg = isHeadshot ? enemy.hp : damage;
    if (sk.weaken > 0 && (enemy.weakened ?? 0) < 3) {
      enemy.weakened = (enemy.weakened ?? 0) + 1;
      enemy.atk = Math.max(1, Math.round(enemy.atk * (1 - sk.weaken)));
    }
    if (sk.splash > 0) {
      const sp2 = Math.max(1, Math.round(damage * sk.splash));
      for (const o of this.enemies) {
        if (o === enemy || o.dead) continue;
        o.hp -= sp2;
        o.hitFlash = 0.8;
        this.spawnParticles(o.x, o.y - 30, '#C084FC', 5, 110);
        this.floatingTexts.push({ x: o.x, y: o.y - 60 * o.scale, vy: -30, text: `-${sp2}`, color: '#D8B4FE', scale: 0.85, life: 0.6, maxLife: 0.6 });
        if (o.hp <= 0) this.killEnemy(o);
      }
    }

    // Thorny species prick the hero back
    if (sp?.trait === 'thorns' && !isHeadshot) {
      const back = Math.max(1, Math.round(finalDmg * 0.08));
      this.heroHp = Math.max(1, this.heroHp - back);
      this.heroHitFlash = Math.max(this.heroHitFlash, 0.5);
    }

    if (trueSlice > 0 && !isHeadshot) finalDmg += trueSlice;
    enemy.hp -= finalDmg;
    enemy.hitFlash = 1;
    if (enemy.hp > 0) this.applyHeroStatus(enemy);
    if (enemy.hp > 0 && hasBh(enemy, 'counter') && Math.random() < 0.25 && this.heroHp > 0) {
      this.statusText(enemy, this.save.lang === 'tr' ? 'KARŞILIK!' : 'COUNTER!', '#FB923C');
      this.damageHero(Math.round(this.enemyAtk(enemy) * 0.35), null);
    }
    // Feedback tiers (game-feel): normal hit = small, crit/headshot = medium, boss kill = large.
    const hitY = enemy.y - 30 * enemy.scale;
    if (isCrit || isHeadshot) {
      this.shakeMag = Math.max(this.shakeMag, 6.2);
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.05);
      pixelFx.spawn('crit-hit', enemy.x, enemy.y - 6, { scale: 0.76, speed: 1.4 });
      this.spawnSparks(enemy.x, hitY, '#FDE047', 9, 260);
      this.spawnRing(enemy.x, hitY, '#FEF08A', 34 * enemy.scale, 0.26);
    } else {
      pixelFx.spawn('hit-spark', enemy.x, enemy.y - 10, { scale: 0.7, speed: 1.45 });
      this.spawnSparks(enemy.x, hitY, '#FFF7D6', 4, 190);
    }
    if (enemy.hp <= 0 && enemy.isBoss) {
      this.shakeMag = Math.max(this.shakeMag, 11);
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.12);
      this.spawnRing(enemy.x, hitY, '#FFFFFF', 120, 0.5);
      this.spawnRing(enemy.x, hitY, '#FACC15', 80, 0.38);
      this.spawnSparks(enemy.x, hitY, '#FACC15', 26, 340);
      this.flashScreen(0.55);
    }

    if (this.build.lifestealPct > 0) {
      const lsMult = this.mods.reduce((a, m) => a * (m.lifestealMult ?? 1), 1);
      const heal = Math.max(1, Math.round(finalDmg * this.build.lifestealPct * lsMult));
      this.heroHp = Math.min(this.heroMaxHp, this.heroHp + heal);
      pixelFx.spawn('heal', this.heroX, GROUND_Y + 4, { scale: 0.72, speed: 1.5 });
    }

    if (this.build.freezeChance > 0 && Math.random() < this.build.freezeChance) {
      enemy.frozen = true;
      pixelFx.spawn('frost-nova', enemy.x, enemy.y + 4, { scale: 0.5, speed: 1.6 });
    }

    if (this.build.burnDamagePct > 0) {
      enemy.burning = Math.min(5, enemy.burning + 1);
    }

    if (this.build.ballsOnHit > 0) {
      this.spawnDroppedBall(enemy.x, enemy.y - 26, this.build.ballsOnHit, Math.random() < 0.2 ? 'gold' : 'white');
    }

    this.spawnParticles(enemy.x, enemy.y - 28, isHeadshot ? '#FACC15' : '#FFFFFF', 7, 130);
    this.floatingTexts.push({
      x: enemy.x + (Math.random() - 0.5) * 14,
      y: enemy.y - 68 * enemy.scale,
      vy: -34,
      vx: (Math.random() - 0.5) * 46,
      text: isHeadshot ? (this.save.lang === 'tr' ? 'TEK ATTI!' : 'HEADSHOT!') : isCrit ? `${finalDmg}!` : `${finalDmg}`,
      color: isHeadshot ? '#FACC15' : isCrit ? '#FDE047' : '#FFFFFF',
      scale: isHeadshot ? 1.22 : isCrit ? 1.15 : 0.95,
      life: 0.78,
      maxLife: 0.78,
    });

    if (enemy.hp <= 0) {
      this.killEnemy(enemy);
    }
  }

  private killEnemy(enemy: CombatEnemy): void {
    if (enemy.dead) return;
    if (enemy.wbLayers !== undefined && this.heroHp > 0) {
      // World boss never falls: a health layer breaks and the next one fills in, angrier
      enemy.wbLayers += 1;
      enemy.hp = enemy.maxHp;
      enemy.burning = 0;
      enemy.frozen = false;
      this.shakeMag = Math.max(this.shakeMag, 10);
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.1);
      this.spawnRing(enemy.x, enemy.y - 40, '#FACC15', 110, 0.45);
      this.spawnSparks(enemy.x, enemy.y - 40, '#FDE047', 22, 320);
      this.flashScreen(0.35);
      const tr = this.save.lang === 'tr';
      this.callbacks.onToast(tr ? `KATMAN ${enemy.wbLayers} KIRILDI! Boss öfkeleniyor!` : `LAYER ${enemy.wbLayers} BROKEN! The boss grows angrier!`);
      audio.playFanfare();
      void haptics.heavy();
      this.emitHud(true);
      return;
    }
    enemy.dead = true;
    this.onEnemyDeathBehaviours(enemy);
    // Death puff: dust kicked up at the feet + a soft shockwave (medium tier)
    this.spawnDust(enemy.x, enemy.y, enemy.isBoss ? 14 : 7);
    if (!enemy.isBoss) this.spawnRing(enemy.x, enemy.y - 24 * enemy.scale, 'rgba(255,255,255,0.9)', 40 * enemy.scale, 0.3);
    if (getSpecies(enemy.speciesId)?.trait === 'bomber' && this.heroHp > 0) {
      pixelFx.spawn('small-explosion', enemy.x, enemy.y - 10, { scale: 0.8, speed: 1.3 });
      this.shakeMag = Math.max(this.shakeMag, 9);
      this.floatingTexts.push({
        x: enemy.x,
        y: enemy.y - 80 * enemy.scale,
        vy: -36,
        text: this.save.lang === 'tr' ? 'PATLADI!' : 'BOOM!',
        color: '#F97316',
        scale: 1.1,
        life: 0.8,
        maxLife: 0.8,
      });
      // Blast reaches the hero only if close; ranged heroes still feel a smaller hit
      const near = Math.abs(enemy.x - this.heroX) < 140;
      this.damageHero(Math.round(enemy.atk * (near ? 1.3 : 0.6)), null);
      if (this.heroHp <= 0) this.heroHp = 1;
    }
    this.onKillSkills(enemy);
    enemy.attackAnim = 0;
    pixelFx.spawn(enemy.isBoss ? 'small-explosion' : 'poof', enemy.x, enemy.y + 4, {
      scale: enemy.isBoss ? 0.62 : 0.72,
      speed: 1.4,
    });
    enemy.x = Math.max(enemy.x, this.heroX + this.getEnemySafeGap(enemy));
    this.save.stats.kills = (this.save.stats.kills ?? 0) + 1;
    if (enemy.isBoss) {
      this.save.stats.bosses = (this.save.stats.bosses ?? 0) + 1;
    }

    const baseGold = enemy.isBoss ? 45 + this.save.chapter * 16 : 8 + this.save.chapter * 3;
    const goldDrop = Math.round(baseGold * this.getGoldMultiplier());
    this.save.gold += goldDrop;
    this.runGoldEarned += goldDrop;
    if (enemy.isBoss) {
      this.save.gems += 8;
      this.runGemsEarned += 8;
    }
    this.persist();

    // Burst bouncing White / Gold / Gem balls out of killed monster!
    if (enemy.isBoss) {
      this.spawnDroppedBall(enemy.x, enemy.y - 28, 4, 'gem');
      this.spawnDroppedBall(enemy.x, enemy.y - 28, 1, 'gold');
      this.spawnDroppedBall(enemy.x, enemy.y - 28, 1, 'gold');
    } else {
      this.spawnDroppedBall(enemy.x, enemy.y - 28, 1, 'white');
      this.spawnDroppedBall(enemy.x, enemy.y - 28, 1, 'gold');
    }
  }

  private spawnDroppedBall(x: number, y: number, value: number, ballType: DroppedBall['ballType']): void {
    this.droppedBalls.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 120,
      vy: -(160 + Math.random() * 90),
      value,
      phase: 'bounce',
      timer: 0,
      ballType,
    });
  }

  /** Player tapped during the enemy turn: arm a parry for the next hit. */
  tryParry(): boolean {
    if (this.phase !== 'combat' || this.turn !== 'enemy' || this.autoBattle) return false;
    if (this.elapsedSec < this.parryLockUntil || this.parryArmedCue !== null) return false;
    if (this.parryCue === null) return false;
    const tr = this.save.lang === 'tr';
    if (this.parryCue >= PARRY_WINDOW) {
      // Too early: locked out for this hit
      this.parryLockUntil = this.elapsedSec + 0.9;
      this.floatingTexts.push({ x: this.heroX + 6, y: GROUND_Y - 100, vy: -24, text: tr ? 'ERKEN!' : 'TOO EARLY!', color: '#F87171', scale: 1, life: 0.7, maxLife: 0.7 });
      void haptics.light();
      return false;
    }
    this.parryArmedCue = this.parryCue;
    this.floatingTexts.push({ x: this.heroX + 6, y: GROUND_Y - 100, vy: -20, text: tr ? 'HAZIR!' : 'READY!', color: '#4ADE80', scale: 0.9, life: 0.5, maxLife: 0.5 });
    return true;
  }

  isParryWindow(): boolean {
    return this.phase === 'combat' && this.turn === 'enemy' && !this.autoBattle;
  }

  private damageHero(rawAtk: number, attacker: CombatEnemy | null): void {
    const sk = this.build.sk;
    // Blinded foes swing wild: 50% miss
    if (attacker && attacker.st && attacker.st.blind > 0 && Math.random() < 0.5) {
      this.statusText(attacker, this.save.lang === 'tr' ? 'ISKA!' : 'MISS!', '#CBD5E1');
      return;
    }
    // Signature hit effects: wolves claw, boars burst rock spikes out of the ground
    if (attacker && !attacker.ranged) {
      const n = attacker.nameEn;
      if (/wolf|hound/i.test(n)) this.attackFx.push({ kind: 'claw', x: this.heroX, y: GROUND_Y - 20, life: 0.55 });
      else if (/boar/i.test(n)) this.attackFx.push({ kind: 'rocks', x: this.heroX, y: GROUND_Y, life: 0.7 });
    }
    // Parry: tapped within ~0.32s before the hit -> block most of it and strike back
    if (attacker && !this.autoBattle && this.parryArmedCue !== null) {
      const perfect = this.parryArmedCue <= PARRY_PERFECT;
      this.parryArmedCue = null;
      rawAtk = perfect ? 0 : Math.round(rawAtk * 0.2);
      this.hitStopTimer = Math.max(this.hitStopTimer, perfect ? 0.12 : 0.07);
      this.spawnRing(this.heroX + 18, GROUND_Y - 40, perfect ? '#FFFFFF' : '#FDE047', perfect ? 90 : 60, 0.35);
      this.spawnSparks(this.heroX + 22, GROUND_Y - 44, '#FDE047', perfect ? 18 : 10, 300);
      if (perfect) this.flashScreen(0.35, '#FFF7D6');
      this.floatingTexts.push({ x: this.heroX + 6, y: GROUND_Y - 104, vy: -30, text: this.save.lang === 'tr' ? (perfect ? 'MÜKEMMEL SAVUŞTURMA!' : 'SAVUŞTURDU!') : perfect ? 'PERFECT PARRY!' : 'PARRY!', color: perfect ? '#FFFFFF' : '#FDE047', scale: perfect ? 1.3 : 1.2, life: 1, maxLife: 1 });
      this.spawnParticles(this.heroX + 18, GROUND_Y - 40, '#FDE047', 14, 220);
      this.shakeMag = Math.max(this.shakeMag, 3);
      this.addSuperEnergy(12);
      this.bumpWaveGoal('parry');
      audio.playAttack();
      void haptics.medium();
      if (!attacker.dead) {
        const b = this.computeHeroBaseStats(this.save.selectedHero);
        this.hitEnemy(attacker, Math.round(b.atk * this.build.atkMult * (perfect ? 1.2 : 0.6)), false);
      }
      if (perfect) return; // perfect parry: no damage at all
    }
    // Dodge check! (rogue: a crit grants a guaranteed dodge)
    const forcedDodge = this.skCritDodgeCharges > 0;
    if (forcedDodge || (this.build.dodgeChance > 0 && Math.random() < this.build.dodgeChance)) {
      if (forcedDodge) this.skCritDodgeCharges--;
      if (sk.dodgeEmpower > 0) this.skDodgeEmpowered = true;
      this.floatingTexts.push({
        x: this.heroX,
        y: GROUND_Y - 62,
        vy: -32,
        text: this.save.lang === 'tr' ? 'KAÇTI!' : 'DODGE!',
        color: '#38BDF8',
        scale: 1.08,
        life: 0.72,
        maxLife: 0.72,
      });
      audio.playPegPing();
      return;
    }

    const asp = attacker ? getSpecies(attacker.speciesId) : undefined;
    if (attacker && asp?.trait === 'frenzy' && attacker.hp < attacker.maxHp * 0.5) rawAtk *= 1.5;
    const armor = Math.min(0.85, this.build.armorPct + this.skArmorStacks * sk.armorStack);
    let mitigated = Math.max(1, Math.round(rawAtk * (1 - armor)));
    if (this.skShieldHp > 0) {
      const absorbed = Math.min(this.skShieldHp, mitigated);
      this.skShieldHp -= absorbed;
      mitigated -= absorbed;
      this.skillText(this.save.lang === 'tr' ? `KALKAN -${absorbed}` : `SHIELD -${absorbed}`, '#FDE68A');
      if (mitigated <= 0) {
        this.heroHitFlash = 0.4;
        this.emitHud(true);
        return;
      }
    }
    if (sk.armorStack > 0) this.skArmorStacks = Math.min(8, this.skArmorStacks + 1);
    if (this.waveGoal?.kind === 'nohit' && mitigated > 0) this.waveGoal.failed = true;
    this.heroHp = Math.max(0, this.heroHp - mitigated);
    if (attacker && !attacker.dead && sk.stick > 0 && Math.random() < sk.stick) attacker.stuck = true;
    if (attacker && !attacker.dead && sk.counter > 0 && this.heroHp > 0 && Math.random() < sk.counter) {
      const b = this.computeHeroBaseStats(this.save.selectedHero);
      this.skillText(this.save.lang === 'tr' ? 'KARŞI SALDIRI!' : 'COUNTER!', '#FDA4AF');
      this.hitEnemy(attacker, Math.round(b.atk * this.build.atkMult), false);
    }
    this.addSuperEnergy(9);
    if (attacker && !attacker.dead && asp?.trait === 'vampire') {
      attacker.hp = Math.min(attacker.maxHp, attacker.hp + Math.round(mitigated * 0.4 * this.enemyHealMult()));
    }
    this.heroHitFlash = 1;
    this.shakeMag = Math.max(this.shakeMag, 6);
    // Red edge pulse — reads as "I got hurt" without covering the action
    this.flashScreen(Math.min(0.55, 0.25 + (mitigated / Math.max(1, this.heroMaxHp)) * 2.5), '#EF4444');
    this.floatingTexts.push({
      x: this.heroX,
      y: GROUND_Y - 58,
      vy: -30,
      vx: -18,
      text: `-${mitigated}`,
      color: '#FB7185',
      scale: 1.08,
      life: 0.75,
      maxLife: 0.75,
    });
    void haptics.medium();

    // Thorns Reflection!
    if (attacker && !attacker.dead && this.build.thornsPct > 0) {
      const reflected = Math.max(2, Math.round(rawAtk * this.build.thornsPct));
      attacker.hp -= reflected;
      attacker.hitFlash = 0.9;
      this.spawnParticles(attacker.x, attacker.y - 30, '#C084FC', 6, 115);
      this.floatingTexts.push({
        x: attacker.x,
        y: attacker.y - 68 * attacker.scale,
        vy: -34,
        text: `-${reflected}`,
        color: '#E879F9',
        scale: 1.0,
        life: 0.7,
        maxLife: 0.7,
      });
      if (attacker.hp <= 0) this.killEnemy(attacker);
    }

    // Ice Dragon: its blows can freeze you solid (skip your next turn)
    if (attacker && attacker.nameTr === 'Buz Ejderi' && this.heroHp > 0 && this.heroFrozenTurns === 0 && Math.random() < 0.25) {
      this.heroFrozenTurns = 1;
      this.spawnParticles(this.heroX, GROUND_Y - 50, '#A5F3FC', 18, 160);
      this.skillText(this.save.lang === 'tr' ? 'DONDURULDUN!' : 'FROZEN SOLID!', '#A5F3FC');
    }
    if (this.heroHp <= 0 && sk.cheatDeath > 0) {
      sk.cheatDeath--;
      this.heroHp = Math.round(this.heroMaxHp * 0.4);
      this.shakeMag = Math.max(this.shakeMag, 8);
      this.skillText(this.save.lang === 'tr' ? 'ÖLÜMSÜZ İRADE!' : 'UNDYING WILL!', '#F87171');
    }
    if (this.heroHp <= 0) {
      this.phase = 'defeat';
      if (this.gameMode !== 'chapters') this.finishMode(false);
      this.persist();
      this.emitHud(true);
    } else {
      this.emitHud(true);
    }
  }

  // PHASE 2 PHYSICS: CLASSIC CUP POUR & MULTIPLIER PLINKO!
  private updatePour(dt: number): void {
    if (this.archery) {
      const a = this.archery;
      const before = a.balls;
      // Aiming mini-game runs at its original pace (not the faster battle tempo)
      a.update(dt / GAME_TEMPO);
      if (a.balls > before) {
        audio.playPegPing();
        void haptics.light();
      }
      this.pourCollected = a.balls;
      this.pourStarted = a.started;
      this.pourRemaining = a.arrowsLeft;
      if (a.finished) {
        this.archery = null;
        this.enterShopPhase();
      }
      return;
    }
    this._legacyPourPhysicsUnused(dt);
  }

  /** Archery mini game instance for the renderer (null outside the pour phase). */
  getArchery(): ArcheryGame | null {
    return this.archery;
  }

  protected _updateCannonUnused(dt: number): void {
    const TABLE_Y = 472;
    const TABLE_LEFT = 84;
    const TABLE_RIGHT = 356;

    if (this.cannonRecoil > 0) this.cannonRecoil = Math.max(0, this.cannonRecoil - dt * 5.2);
    if (this.cannonImpactRing > 0) this.cannonImpactRing = Math.max(0, this.cannonImpactRing - dt * 3.2);

    // 1. Update flying 3D cannonballs
    for (let i = this.cannonShots.length - 1; i >= 0; i--) {
      const s = this.cannonShots[i];
      s.t += dt / s.duration;
      const clamped = Math.min(1, s.t);
      const arc = Math.sin(clamped * Math.PI) * 38;
      s.x = s.startX + (s.targetX - s.startX) * clamped;
      s.y = s.startY + (s.targetY - s.startY) * clamped - arc;
      s.scale = 1.65 - clamped * 0.85;
      if (s.t >= 1) {
        this.detonateCannonImpact(s.targetX, s.targetY, 76, 360, false);
        this.cannonShots.splice(i, 1);
      }
    }

    // 2. Wake up any unsupported blocks so knocking the bottom collapses the top!
    for (const b of this.towerBlocks) {
      if (b.destroyed || b.awake) continue;
      const bottom = b.y + b.h / 2;
      if (bottom >= TABLE_Y - 2 && b.x >= TABLE_LEFT && b.x <= TABLE_RIGHT) continue;
      let supported = false;
      for (const other of this.towerBlocks) {
        if (other === b || other.destroyed) continue;
        const otherTop = other.y - other.h / 2;
        if (Math.abs(otherTop - bottom) < 10 && Math.abs(other.x - b.x) < (b.w + other.w) * 0.48) {
          supported = true;
          break;
        }
      }
      if (!supported) {
        b.awake = true;
        b.vx += (Math.random() - 0.5) * 40;
        b.vRot += (Math.random() - 0.5) * 2.4;
      }
    }

    // 3. Simulate tumbling blocks + momentum transfer + pedestal drop scoring!
    const GRAVITY = 960;
    let remainingOnTable = 0;
    let anyMoving = false;

    for (const b of this.towerBlocks) {
      if (b.destroyed) continue;
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 5);

      if (b.awake) {
        b.vy += GRAVITY * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += b.vRot * dt;

        // Table top bounce/slide while still over the wooden pedestal
        const onTableX = b.x >= TABLE_LEFT - 4 && b.x <= TABLE_RIGHT + 4;
        if (onTableX && b.y + b.h / 2 >= TABLE_Y && b.y < TABLE_Y + 14 && b.vy > 0) {
          b.y = TABLE_Y - b.h / 2;
          b.vy = -b.vy * 0.28;
          b.vx *= 0.86;
          b.vRot *= 0.82;
          if (Math.abs(b.vy) < 35) b.vy = 0;
        }

        // Knock other blocks when tumbling fast
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 95) {
          for (const other of this.towerBlocks) {
            if (other === b || other.destroyed) continue;
            const dx = other.x - b.x;
            const dy = other.y - b.y;
            if (Math.abs(dx) < (b.w + other.w) * 0.45 && Math.abs(dy) < (b.h + other.h) * 0.45) {
              other.awake = true;
              other.vx += b.vx * 0.35;
              other.vy += Math.min(-30, b.vy * 0.25);
              other.vRot += (dx >= 0 ? 1 : -1) * 1.8;
            }
          }
        }

        if (spd > 28 || b.y < TABLE_Y - b.h / 2 - 4) {
          anyMoving = true;
        }
      }

      // Score once the block tumbles off the wooden pedestal!
      const fellOff = b.y > TABLE_Y + 34 || b.x < 22 || b.x > STAGE_W - 22;
      if (fellOff && !b.scored) {
        b.scored = true;
        this.scoreTowerBlock(b, false);
      }
      if (b.y > STAGE_H + 90 || b.x < -80 || b.x > STAGE_W + 80) {
        b.destroyed = true;
      }
      if (!b.scored && !b.destroyed) {
        remainingOnTable += 1;
      }
    }

    // 4. Full Tower Clear Jackpot!
    if (remainingOnTable === 0 && !this.cannonClearBonusGiven) {
      this.cannonClearBonusGiven = true;
      const bonus = 30 + this.cannonBallsLeft * 8;
      this.pourCollected += bonus;
      this.floatingTexts.push({
        x: STAGE_W / 2,
        y: 260,
        vy: -30,
        text: this.save.lang === 'tr' ? `TAM YIKIM! +${bonus}` : `FULL CLEAR! +${bonus}`,
        color: '#FDE047',
        scale: 1.45,
        life: 1.2,
        maxLife: 1.2,
      });
      this.spawnParticles(STAGE_W / 2, 320, '#FACC15', 28, 220);
      audio.playFanfare();
      void haptics.heavy();
      this.emitHud(true);
    }

    // 5. Transition cleanly to 3-Card Skill Shop once cleared or out of ammo & settled!
    const done = remainingOnTable === 0 || (this.cannonBallsLeft <= 0 && this.cannonShots.length === 0 && !anyMoving);
    if (done) {
      this.pourEndGrace += dt;
      if (this.pourEndGrace >= (remainingOnTable === 0 ? 0.95 : 0.7)) {
        this.enterShopPhase();
      }
    } else if (this.cannonBallsLeft <= 0 && this.cannonShots.length === 0) {
      this.pourEndGrace += dt;
      if (this.pourEndGrace >= 2.2) {
        this.enterShopPhase();
      }
    }
  }

  protected _legacySlashPhysicsUnused(dt: number): void {
    this.slashTimeLeft = Math.max(0, this.slashTimeLeft - dt);
    if (this.slashBombFlash > 0) this.slashBombFlash = Math.max(0, this.slashBombFlash - dt * 2.6);
    if (this.slashComboTimer > 0) {
      this.slashComboTimer = Math.max(0, this.slashComboTimer - dt);
      if (this.slashComboTimer === 0) this.slashSwipeCombo = 0;
    }

    // Fade blade trail
    for (let i = this.slashTrail.length - 1; i >= 0; i--) {
      this.slashTrail[i].life -= dt;
      if (this.slashTrail[i].life <= 0) this.slashTrail.splice(i, 1);
    }

    // Spawn waves while timer is running
    if (this.slashTimeLeft > 0.75) {
      this.slashSpawnTimer -= dt;
      if (this.slashSpawnTimer <= 0) {
        this.spawnSlashWave();
        this.slashSpawnTimer = 0.82 + Math.random() * 0.28;
      }
    }

    // Update flying targets with smooth gravity
    const GRAVITY = 940;
    for (let i = this.slashTargets.length - 1; i >= 0; i--) {
      const t = this.slashTargets[i];
      if (t.sliced) {
        this.slashTargets.splice(i, 1);
        continue;
      }
      t.vy += GRAVITY * dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.rot += t.vRot * dt;

      // Gentle wall bounce so targets never vanish off the sides
      if (t.x < 34) {
        t.x = 34;
        t.vx = Math.abs(t.vx) * 0.8;
      } else if (t.x > STAGE_W - 34) {
        t.x = STAGE_W - 34;
        t.vx = -Math.abs(t.vx) * 0.8;
      }

      if (t.y > STAGE_H + 80 && t.vy > 0) {
        this.slashTargets.splice(i, 1);
      }
    }

    // Update sliced split-halves
    for (let i = this.slicedHalves.length - 1; i >= 0; i--) {
      const h = this.slicedHalves[i];
      h.life -= dt;
      h.vy += GRAVITY * 0.9 * dt;
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.rot += h.vRot * dt;
      if (h.life <= 0 || h.y > STAGE_H + 90) {
        this.slicedHalves.splice(i, 1);
      }
    }

    // End mini-game smoothly once time expires and remaining items clear
    if (this.slashTimeLeft <= 0 && (this.slashTargets.length === 0 || this.pourEndGrace >= 1.2)) {
      this.pourEndGrace += dt;
      if (this.pourEndGrace >= 0.45) {
        this.enterShopPhase();
      }
    } else if (this.slashTimeLeft <= 0) {
      this.pourEndGrace += dt;
    }
  }

  protected _legacyPourPhysicsUnused(dt: number): void {
    // Animate rocking wooden seesaw levers in the middle of the contraption!
    for (const ramp of this.ramps) {
      if (ramp.pivotX !== undefined && ramp.pivotY !== undefined && ramp.halfLen !== undefined) {
        const ang =
          (ramp.baseAngle ?? 0) +
          Math.sin(this.elapsedSec * (ramp.swingSpeed ?? 2.4) + (ramp.phase ?? 0)) * (ramp.swingAmp ?? 0.45);
        const dx = Math.cos(ang) * ramp.halfLen;
        const dy = Math.sin(ang) * ramp.halfLen;
        ramp.x1 = ramp.pivotX - dx;
        ramp.y1 = ramp.pivotY - dy;
        ramp.x2 = ramp.pivotX + dx;
        ramp.y2 = ramp.pivotY + dy;
      }
    }

    for (const gate of this.gates) {
      if (gate.flash > 0) gate.flash = Math.max(0, gate.flash - dt * 4);
      if (gate.moveSpeed !== 0) {
        gate.x += gate.moveSpeed * dt;
        if (gate.x <= gate.minX) {
          gate.x = gate.minX;
          gate.moveSpeed = Math.abs(gate.moveSpeed);
        } else if (gate.x >= gate.maxX) {
          gate.x = gate.maxX;
          gate.moveSpeed = -Math.abs(gate.moveSpeed);
        }
      }
    }

    for (const peg of this.pegs) {
      if (peg.hitGlow > 0) peg.hitGlow = Math.max(0, peg.hitGlow - dt * 4);
    }

    for (const sp of this.spinners) {
      sp.angle += sp.speed * dt;
    }

    // Smoothly move player-controlled Royal Golden Goblet & decay Arcane Pulse timers
    this.collectorX += (this.collectorTargetX - this.collectorX) * Math.min(1, dt * 18);
    if (this.pulseCooldown > 0) this.pulseCooldown = Math.max(0, this.pulseCooldown - dt);
    if (this.pulseWaveAnim > 0) this.pulseWaveAnim = Math.max(0, this.pulseWaveAnim - dt * 2.8);

    // Animate floating interactive Treasure Chests & Arcane Crystals!
    for (const tr of this.pourTreasures) {
      if (tr.broken) continue;
      if (tr.hitGlow > 0) tr.hitGlow = Math.max(0, tr.hitGlow - dt * 4.5);
      tr.driftPhase += dt * 1.5;
      tr.x = tr.baseX + Math.sin(tr.driftPhase) * 12;
    }

    // Top Dropper stays right where the player aimed — zero automatic oscillation!
    if (!this.pourStarted) {
      return;
    }

    this.cupTilt = Math.min(1, this.cupTilt + dt * 5.2);

    if (this.pourRemaining > 0 && this.cupTilt > 0.45) {
      this.pourEmitTimer -= dt;
      if (this.pourEmitTimer <= 0) {
        const w = this.pourRemaining > 48 ? 2 : 1;
        const cnt = Math.min(w, this.pourRemaining);
        this.pourRemaining -= cnt;
        this.pourEmitIndex += 1;

        const ballType: PourBall['ballType'] =
          this.pourEmitIndex % 32 === 0 ? 'gem' : this.pourEmitIndex % 7 === 0 ? 'gold' : 'white';

        this.pourBalls.push({
          id: this.nextId++,
          x: Math.max(30, Math.min(STAGE_W - 30, this.cupAimX + (Math.random() - 0.5) * 18)),
          y: 106 + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 46,
          vy: 64 + Math.random() * 28,
          r: 6.8,
          weight: cnt,
          passedGates: new Set(),
          ballType,
        });
        this.pourEmitTimer = 0.068;
      }
    }

    const spawned: PourBall[] = [];
    for (let i = this.pourBalls.length - 1; i >= 0; i--) {
      const b = this.pourBalls[i];
      b.age = (b.age ?? 0) + dt;
      const prevY = b.y;
      // Gentle gravity + terminal velocity cap so balls cascade at a smooth, readable pace!
      b.vy = Math.min(285, b.vy + 420 * dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Track stuck/slow balls so NOTHING can ever get trapped!
      const speed = Math.hypot(b.vx, b.vy);
      if (speed < 55 || Math.abs(b.vy) < 18) {
        b.stuckTime = (b.stuckTime ?? 0) + dt;
      } else {
        b.stuckTime = Math.max(0, (b.stuckTime ?? 0) - dt * 2.2);
      }

      const forceDrop = (b.stuckTime ?? 0) > 1.05 || (b.age ?? 0) > 7.5;
      if (forceDrop) {
        b.vx = Math.max(-160, Math.min(160, (STAGE_W / 2 - b.x) * 2));
        b.vy = Math.max(b.vy, 360);
      } else if ((b.stuckTime ?? 0) > 0.42) {
        const dirToCenter = b.x < STAGE_W / 2 ? 1 : -1;
        b.vx += dirToCenter * 115;
        b.vy = Math.max(b.vy, 175);
        b.stuckTime = 0.14;
      }

      // Clean full-width arena walls (zero stuck-funnel traps!)
      const leftWall = 20;
      const rightWall = STAGE_W - 20;
      if (b.x < leftWall + b.r) {
        b.x = leftWall + b.r;
        b.vx = Math.abs(b.vx) * 0.68 + 18;
      } else if (b.x > rightWall - b.r) {
        b.x = rightWall - b.r;
        b.vx = -Math.abs(b.vx) * 0.68 - 18;
      }

      // Collide with Interactive Floating Treasure Chests & Arcane Crystals!
      for (const tr of this.pourTreasures) {
        if (tr.broken) continue;
        const dx = b.x - tr.x;
        const dy = b.y - tr.y;
        const dist = Math.hypot(dx, dy);
        const minDist = b.r + tr.r;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          b.x = tr.x + nx * minDist;
          b.y = tr.y + ny * minDist;
          b.vx = nx * 175 + (Math.random() - 0.5) * 30;
          b.vy = ny * 175 - 40;
          tr.hp -= 1;
          tr.hitGlow = 1;
          audio.playGateMultiply();
          void haptics.light();
          this.spawnParticles(tr.x, tr.y, tr.kind === 'crystal' ? '#C084FC' : '#FACC15', 8, 120);

          if (tr.hp <= 0) {
            tr.broken = true;
            this.shakeMag = Math.max(this.shakeMag, 5);
            if (tr.kind === 'crystal') {
              const gBonus = 3;
              this.pourGemsCollected += gBonus;
              this.save.gems += gBonus;
              this.runGemsEarned += gBonus;
              this.floatingTexts.push({
                x: tr.x,
                y: tr.y - 12,
                vy: -36,
                text: `+${gBonus} Elmas!`,
                color: '#C084FC',
                scale: 1.2,
                life: 0.95,
                maxLife: 0.95,
              });
            } else {
              const goldBonus = Math.round((24 + this.save.chapter * 12) * this.getGoldMultiplier());
              this.pourGoldCollected += goldBonus;
              this.save.gold += goldBonus;
              this.runGoldEarned += goldBonus;
              this.floatingTexts.push({
                x: tr.x,
                y: tr.y - 12,
                vy: -36,
                text: `+${goldBonus} Altın!`,
                color: '#FACC15',
                scale: 1.2,
                life: 0.95,
                maxLife: 0.95,
              });
            }
            // Burst 3 bonus orbs out of the shattered treasure!
            for (let k = 0; k < 3; k++) {
              spawned.push({
                id: this.nextId++,
                x: tr.x + (k - 1) * 10,
                y: tr.y,
                vx: (k - 1) * 85 + (Math.random() - 0.5) * 25,
                vy: -135 - Math.random() * 45,
                r: 6.8,
                weight: 2,
                passedGates: new Set(),
                ballType: tr.kind === 'crystal' ? 'gem' : 'gold',
              });
            }
            this.spawnParticles(tr.x, tr.y, tr.kind === 'crystal' ? '#E879F9' : '#FDE047', 18, 180);
            audio.playBuyCard();
          }
        }
      }

      if (!forceDrop) {
        // Wooden vertical dividers & angled slides!
        for (const ramp of this.ramps) {
          const rx = ramp.x2 - ramp.x1;
          const ry = ramp.y2 - ramp.y1;
          const lenSq = rx * rx + ry * ry || 1;
          const len = Math.sqrt(lenSq);
          const t = Math.max(0, Math.min(1, ((b.x - ramp.x1) * rx + (b.y - ramp.y1) * ry) / lenSq));
          const px = ramp.x1 + t * rx;
          const py = ramp.y1 + t * ry;
          const dx = b.x - px;
          const dy = b.y - py;
          const dist = Math.hypot(dx, dy);
          const pad = b.r + 8.5;
          if (dist < pad && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            b.x = px + nx * pad;
            b.y = py + ny * pad;
            const dot = b.vx * nx + b.vy * ny;
            const signDown = ry >= 0 ? 1 : -1;
            const tx = (rx / len) * signDown;
            const ty = (ry / len) * signDown;
            const isVertical = Math.abs(rx) < 4;
            if (isVertical) {
              // Bounce cleanly off vertical wooden post & keep falling down the chute!
              const sideNudge = Math.abs(nx) < 0.2 ? (b.x < STAGE_W / 2 ? -45 : 45) : 0;
              b.vx = (b.vx - 2 * dot * nx) * 0.52 + sideNudge;
              b.vy = Math.max(b.vy * 0.92, 95);
            } else {
              // Angled wooden slide: roll smoothly downhill!
              b.vx = (b.vx - 2 * dot * nx) * 0.62 + tx * 68;
              b.vy = (b.vy - 2 * dot * ny) * 0.62 + ty * 68;
            }
          }
        }

        // Bouncy Golden Jackpot Bumpers & Wooden Plinko Pegs!
        for (const peg of this.pegs) {
          const dx = b.x - peg.x;
          const dy = b.y - peg.y;
          const dist = Math.hypot(dx, dy);
          const minD = b.r + peg.r;
          if (dist < minD && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            b.x = peg.x + nx * (minD + 0.5);
            b.y = peg.y + ny * (minD + 0.5);
            const bounce = peg.isBumper ? 138 : 88;
            b.vx = nx * bounce + (Math.random() - 0.5) * 28;
            b.vy = Math.max(45, ny * bounce * 0.72);
            if (peg.hitGlow < 0.35) {
              audio.playPegPing();
              // Golden bumpers occasionally gild a white ball into a Gold Coin ball!
              if (peg.isBumper && b.ballType === 'white' && Math.random() < 0.16) {
                b.ballType = 'gold';
                this.spawnParticles(peg.x, peg.y, '#FACC15', 4, 85);
              }
            }
            peg.hitGlow = 1;
          }
        }

        // Rotating 4-Blade Wooden Windmill Spinners!
        for (const sp of this.spinners) {
          for (let blade = 0; blade < 2; blade++) {
            const ang = sp.angle + blade * (Math.PI * 0.5);
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            const x1 = sp.x - ca * sp.radius;
            const y1 = sp.y - sa * sp.radius;
            const x2 = sp.x + ca * sp.radius;
            const y2 = sp.y + sa * sp.radius;
            const rx = x2 - x1;
            const ry = y2 - y1;
            const lenSq = rx * rx + ry * ry || 1;
            const t = Math.max(0, Math.min(1, ((b.x - x1) * rx + (b.y - y1) * ry) / lenSq));
            const px = x1 + t * rx;
            const py = y1 + t * ry;
            const dx = b.x - px;
            const dy = b.y - py;
            const dist = Math.hypot(dx, dy);
            const pad = b.r + 6.5;
            if (dist < pad && dist > 0.001) {
              const nx = dx / dist;
              const ny = dy / dist;
              b.x = px + nx * pad;
              b.y = py + ny * pad;
              const armX = px - sp.x;
              const armY = py - sp.y;
              const tipVx = -armY * sp.speed;
              const tipVy = armX * sp.speed;
              b.vx = nx * 92 + tipVx * 0.65;
              b.vy = Math.max(45, ny * 72 + tipVy * 0.45);
            }
          }
        }
      }

      // Multiplier rows: a ball crossing a row's line takes exactly one gate in that row (no misses, no double hits).
      for (const gate of this.gates) {
        const rowKey = -(gate.row ?? gate.id) - 1000;
        if (b.passedGates.has(rowKey)) continue;
        if (!(prevY < gate.y && b.y >= gate.y)) continue;
        if (Math.abs(b.x - gate.x) > gate.width / 2 + b.r * 0.5) continue;
        b.passedGates.add(rowKey);
        b.passedGates.add(gate.id);
        gate.flash = 1;
        // A moving gate locks in place as soon as the first ball goes through it
        if (gate.moveSpeed !== 0) {
          gate.moveSpeed = 0;
          this.spawnParticles(gate.x, gate.y, '#FDE047', 10, 130);
        }

        // Reveal Mystery ??? gate on first ball hit!
        if (gate.isMystery && !gate.revealed) {
          gate.revealed = true;
          gate.value = [2, 3][Math.floor(Math.random() * 2)] + Math.min(1, Math.floor(this.build.gateBoost));
          this.spawnParticles(gate.x, gate.y, '#C084FC', 12, 160);
          this.floatingTexts.push({
            x: gate.x,
            y: gate.y - 18,
            vy: -32,
            text: `X${gate.value}!`,
            color: '#FDE047',
            scale: 1.15,
            life: 0.85,
            maxLife: 0.85,
          });
        }

        audio.playGateMultiply();
        void haptics.light();

        // X{n}: the ball splits into n balls (folded into weight once the physics cap is reached).
        const clones = Math.max(0, Math.round(gate.value) - 1);
        const room = MAX_POUR_BALLS - (this.pourBalls.length + spawned.length);
        const real = Math.max(0, Math.min(clones, room));
        for (let k = 0; k < real; k++) {
          const spread = (k + 1) * (k % 2 === 0 ? 1 : -1);
          spawned.push({
            id: this.nextId++,
            x: Math.max(POUR_ARENA_LEFT + b.r, Math.min(POUR_ARENA_RIGHT - b.r, b.x + spread * 6)),
            y: b.y + 2,
            vx: b.vx + spread * 34,
            vy: Math.max(80, b.vy * 0.9),
            r: b.r,
            weight: b.weight,
            passedGates: new Set(b.passedGates),
            ballType: b.ballType === 'gem' ? 'white' : b.ballType,
          });
        }
        if (real < clones) {
          b.weight *= 1 + (clones - real);
        }
        break;
      }

      // Smooth funnel guide into the stationary center cup (zero wasted balls!)
      if (b.y > 578) {
        const dxCup = this.collectorX - b.x;
        b.vx += dxCup * 6.5 * dt;
      }

      // Catch in Stationary Center Cup — 100% of balls get funneled & collected!
      const caughtInCup = b.y >= 634 && Math.abs(b.x - this.collectorX) <= 58;
      if (caughtInCup || b.y >= 688) {
        this.pourCombo += 1;
        const gained = b.weight;
        this.pourCollected += gained;
        this.cupPulse = 1;
        this.save.stats.balls = (this.save.stats.balls ?? 0) + gained;

        if (b.ballType === 'gold') {
          const g = Math.max(1, Math.round(gained * (1.2 + this.save.chapter * 0.5) * this.getGoldMultiplier()));
          this.pourGoldCollected += g;
          this.save.gold += g;
          this.runGoldEarned += g;
        } else if (b.ballType === 'gem' && this.pourGemsCollected < 2) {
          this.pourGemsCollected += 1;
          this.save.gems += 1;
          this.runGemsEarned += 1;
        }
        const pColor = b.ballType === 'gold' ? '#FACC15' : b.ballType === 'gem' ? '#C084FC' : '#FDE047';
        this.spawnParticles(this.collectorX + (Math.random() - 0.5) * 26, 640, pColor, 3, 72);
        this.pourBalls.splice(i, 1);
        audio.playCollectBall();
      }
    }

    if (spawned.length > 0) this.pourBalls.push(...spawned);

    // Packed White Ball Avalanche: real ball-to-ball collision separation (Exact Cup Heroes flood look!)
    const n = this.pourBalls.length;
    for (let i = 0; i < n; i++) {
      const a = this.pourBalls[i];
      for (let j = i + 1; j < n; j++) {
        const b = this.pourBalls[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minD = a.r + b.r - 0.4;
        const dSq = dx * dx + dy * dy;
        if (dSq < minD * minD && dSq > 0.0001) {
          const dist = Math.sqrt(dSq);
          const overlap = (minD - dist) * 0.48;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const imp = vn * 0.35;
            a.vx += imp * nx;
            a.vy += imp * ny;
            b.vx -= imp * nx;
            b.vy -= imp * ny;
          }
        }
      }
    }

    if (this.pourRemaining <= 0 && this.pourBalls.length === 0) {
      this.pourEndGrace += dt;
      if (this.pourEndGrace >= 0.42) {
        this.enterShopPhase();
      }
    }
  }

  private onEnemyDeathBehaviours(enemy: CombatEnemy): void {
    const tr = this.save.lang === 'tr';
    const allies = this.enemies.filter((o) => o !== enemy && !o.dead);
    if (hasBh(enemy, 'explode') && this.heroHp > 0 && getSpecies(enemy.speciesId)?.trait !== 'bomber') {
      const dmg = Math.max(1, Math.round(this.heroMaxHp * (enemy.isBoss ? 0.1 : 0.05)));
      pixelFx.spawn('small-explosion', enemy.x, enemy.y - 10, { scale: 0.7, speed: 1.4 });
      this.spawnRing(enemy.x, enemy.y - 20, '#FB923C', 60, 0.3);
      this.shakeMag = Math.max(this.shakeMag, 6);
      this.heroHp = Math.max(1, this.heroHp - dmg);
      this.heroHitFlash = 0.8;
      this.floatingTexts.push({ x: this.heroX, y: GROUND_Y - 70, vy: -30, vx: -12, text: `-${dmg}`, color: '#FB923C', scale: 1, life: 0.7, maxLife: 0.7 });
    }
    if (hasBh(enemy, 'deathheal')) {
      for (const o of allies) {
        const heal = Math.max(0, Math.round(o.maxHp * 0.12 * this.enemyHealMult()));
        o.hp = Math.min(o.maxHp, o.hp + heal);
        pixelFx.spawn('heal', o.x, o.y + 4, { scale: 0.6, speed: 1.4 });
        this.floatingTexts.push({ x: o.x, y: o.y - 70 * o.scale, vy: -28, text: `+${heal}`, color: '#4ADE80', scale: 0.9, life: 0.7, maxLife: 0.7 });
      }
    }
    for (const o of allies) {
      if (hasBh(o, 'avenge') && (o.enraged ?? 0) < 3) {
        o.enraged = (o.enraged ?? 0) + 1;
        this.statusText(o, tr ? 'ÖFKELENDİ!' : 'ENRAGED!', '#F87171');
      }
    }
    const extraBalls = this.mods.reduce((a, m) => a + (m.ballsPerKill ?? 0), 0);
    if (extraBalls > 0) this.spawnDroppedBall(enemy.x, enemy.y - 26, extraBalls, 'white');
  }

  /** Which waves of this chapter are double (for the top wave bar). */
  private getDoubleWaveList(): number[] {
    if (this.gameMode !== 'chapters') return this.subWaveTotal > 1 ? [this.stage] : [];
    const ch = this.save.chapter;
    if (ch < 2) return [];
    return ch >= 8 ? [3, 7, 8] : [3, 7];
  }

  /** Some normal waves come in two parts (shown on the top wave bar). */
  private splitIntoSubWaves(): void {
    this.reserveEnemies = [];
    this.subWave = 1;
    this.subWaveTotal = 1;
    if (this.waveKind !== 'normal' || this.gameMode === 'arena') return;
    const w = this.stage;
    const ch = this.save.chapter;
    const double =
      this.gameMode === 'chapters'
        ? ch >= 2 && (w === 3 || w === 7 || (ch >= 8 && w === 8))
        : w % 4 === 3;
    if (!double) return;
    const live = this.enemies.filter((e) => !e.dead);
    if (live.length === 0) return;
    // Second group: the back half of this wave + one extra, a little tougher
    const cut = Math.max(1, Math.ceil(live.length / 2));
    const second = live.length >= 2 ? live.slice(cut) : [];
    const template = live[live.length - 1];
    const extra: CombatEnemy = { ...template, id: this.nextId++, st: undefined, enraged: undefined, bh: template.bh ? [...template.bh] : undefined };
    second.push(extra);
    for (const e of second) {
      e.maxHp = Math.round(e.maxHp * 1.1);
      e.hp = e.maxHp;
    }
    this.enemies = live.slice(0, cut);
    this.reserveEnemies = second;
    this.subWaveTotal = 2;
  }

  private bringReinforcements(): void {
    const tr = this.save.lang === 'tr';
    const slots = [332, 372, 412, 452];
    this.enemies = this.enemies.filter((e) => !e.dead);
    this.reserveEnemies.forEach((e, i) => {
      e.homeX = slots[Math.min(slots.length - 1, i)];
      e.x = e.homeX + 260 + i * 30;
      e.dead = false;
      e.deathAlpha = 1;
      e.entering = true;
      this.enemies.push(e);
    });
    this.reserveEnemies = [];
    this.subWave = 2;
    this.turn = 'enemy';
    this.turnTimer = 99;
    this.callbacks.onToast(tr ? 'TAKVİYE GELİYOR! (2/2)' : 'REINFORCEMENTS! (2/2)');
    this.shakeMag = Math.max(this.shakeMag, 4);
    audio.playPegPing();
    this.emitHud(true);
  }

  /** Anti-heal: enemies heal less when the hero has wound-inflicting cards. */
  private enemyHealMult(): number {
    return Math.max(0.1, 1 - this.stBoost.antiHeal);
  }

  // ───────── Status effects ─────────
  private statusText(e: CombatEnemy, text: string, color: string): void {
    this.floatingTexts.push({ x: e.x, y: e.y - 82 * e.scale, vy: -26, text, color, scale: 0.85, life: 0.75, maxLife: 0.75 });
  }

  /** Apply the selected hero's signature statuses (+ run boosts) on a direct hit. */
  private applyHeroStatus(enemy: CombatEnemy): void {
    const kit = HERO_STATUS[this.save.selectedHero];
    const b = this.stBoost;
    const s = st(enemy);
    const tr = this.save.lang === 'tr';
    const bleedAdd = (kit.bleed ?? 0) + b.bleed;
    if (bleedAdd > 0 && s.bleedTurns <= 0) {
      s.bleed += bleedAdd;
      if (s.bleed >= bleedThreshold(enemy)) {
        s.bleed = 0;
        s.bleedTurns = 2;
        this.statusText(enemy, tr ? 'KANIYOR!' : 'BLEEDING!', '#F87171');
        this.spawnSparks(enemy.x, enemy.y - 30 * enemy.scale, '#DC2626', 8, 200);
      }
    }
    const poisonAdd = (kit.poison ?? 0) + b.poison;
    if (poisonAdd > 0) s.poison = Math.min(30, s.poison + poisonAdd);
    if (kit.burn) enemy.burning = Math.min(5, enemy.burning + kit.burn);
    const chillAdd = (kit.chill ?? 0) + b.chill;
    if (chillAdd > 0 && !enemy.frozen) {
      s.chill += enemy.isBoss ? chillAdd * 0.5 : chillAdd;
      if (s.chill >= 100) {
        s.chill = 0;
        enemy.frozen = true;
        this.statusText(enemy, tr ? 'DONDU!' : 'FROZEN!', '#7DD3FC');
        pixelFx.spawn('frost-nova', enemy.x, enemy.y + 4, { scale: 0.5, speed: 1.6 });
      }
    }
    const stunCh = (kit.stunChance ?? 0) + b.stun;
    if (stunCh > 0 && s.stun <= 0 && Math.random() < (enemy.isBoss ? stunCh * 0.4 : stunCh)) {
      s.stun = 1;
      this.statusText(enemy, tr ? 'SERSEMLEDİ!' : 'STUN!', '#FDE047');
    }
    const blindCh = (kit.blindChance ?? 0) + b.blind;
    if (blindCh > 0 && s.blind <= 0 && Math.random() < blindCh) {
      s.blind = 2;
      this.statusText(enemy, tr ? 'KÖR!' : 'BLIND!', '#E2E8F0');
    }
    if (kit.rootChance && s.root <= 0 && !enemy.isBoss && Math.random() < kit.rootChance) {
      s.root = 2;
      this.statusText(enemy, tr ? 'KÖK SALDI!' : 'ROOTED!', '#86EFAC');
    }
  }

  /** Start-of-turn ticks. Returns true if the foe died from it. */
  private tickEnemyStatus(e: CombatEnemy): boolean {
    const s = e.st!;
    if (s.poison > 0) {
      const base = this.computeHeroBaseStats(this.save.selectedHero);
      const dmg = Math.max(2, Math.round(base.atk * this.build.atkMult * POISON_ATK_PER_STACK * (1 + this.stBoost.poisonDmg) * s.poison));
      e.hp -= dmg;
      e.hitFlash = 0.6;
      s.poison -= 1;
      this.spawnParticles(e.x, e.y - 30, '#84CC16', 5, 80);
      this.floatingTexts.push({ x: e.x + 8, y: e.y - 70 * e.scale, vy: -28, text: `-${dmg}`, color: '#A3E635', scale: 0.9, life: 0.65, maxLife: 0.65 });
      if (e.hp <= 0) {
        this.killEnemy(e);
        return true;
      }
    }
    if (s.bleedTurns > 0) s.bleedTurns -= 1;
    if (s.blind > 0) s.blind -= 1;
    if (s.root > 0) s.root -= 1;
    return false;
  }

  // ───────── Game-feel helpers (juice): sparks, shockwave rings, dust puffs, screen flash ─────────
  private spawnSparks(x: number, y: number, color: string, count: number, speed: number): void {
    const room = 200 - this.particles.length;
    if (room <= 0) return;
    if (count > room) count = room;
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.6;
      const spd = speed * (0.55 + Math.random() * 0.75);
      const maxLife = 0.16 + Math.random() * 0.16;
      this.particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 1.6 + Math.random() * 1.6, color, life: maxLife, maxLife, gravity: 520, kind: 'spark' });
    }
  }

  private spawnRing(x: number, y: number, color: string, radius: number, life = 0.32): void {
    if (this.particles.length >= 200) return;
    this.particles.push({ x, y, vx: 0, vy: 0, r: radius, color, life, maxLife: life, gravity: 0, kind: 'ring' });
  }

  private spawnDust(x: number, y: number, count: number, color = 'rgba(214, 200, 170, 0.9)'): void {
    const room = 200 - this.particles.length;
    if (room <= 0) return;
    if (count > room) count = room;
    for (let i = 0; i < count; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const maxLife = 0.38 + Math.random() * 0.3;
      this.particles.push({ x: x + dir * Math.random() * 10, y: y - Math.random() * 4, vx: dir * (40 + Math.random() * 90), vy: -(18 + Math.random() * 40), r: 5 + Math.random() * 5, color, life: maxLife, maxLife, gravity: -14, kind: 'dust' });
    }
  }

  /** Brief full-screen flash. Never more than 3 per second; "reduce flashing" turns it into a faint tint. */
  private flashScreen(amount: number, color = '#FFFFFF'): void {
    const now = this.elapsedSec;
    this.flashTimes = this.flashTimes.filter((t) => now - t < 1);
    if (this.flashTimes.length >= 3) return;
    this.flashTimes.push(now);
    const a = this.save.reduceFlash ? Math.min(0.12, amount * 0.25) : amount;
    this.screenFlash = Math.max(this.screenFlash, a);
    this.screenFlashColor = color;
  }

  private spawnParticles(x: number, y: number, color: string, count: number, speed: number): void {
    // Perf cap: never keep more than ~200 live particles (pour phase can spawn hundreds)
    const room = 200 - this.particles.length;
    if (room <= 0) return;
    if (count > room) count = room;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.7);
      const maxLife = 0.25 + Math.random() * 0.25;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        r: 2.5 + Math.random() * 3,
        color,
        life: maxLife,
        maxLife,
        gravity: 220,
      });
    }
  }

  /** Buy a pet (gold or gems). Equips it right away. */
  buyPet(id: string): boolean {
    const pet = getPet(id);
    if (!pet) return false;
    const owned = (this.save.ownedPets ??= []);
    if (owned.includes(id)) return this.equipPet(id);
    if (pet.currency === 'money') {
      // Real-money pet: granted after a store purchase (demo grant until Play Billing is wired in, like other store packs).
    } else if (pet.currency === 'gold') {
      if (this.save.gold < pet.cost) return false;
      this.save.gold -= pet.cost;
    } else {
      if (this.save.gems < pet.cost) return false;
      this.save.gems -= pet.cost;
    }
    owned.push(id);
    this.save.activePet = id;
    this.persist();
    audio.playBuyCard();
    void haptics.light();
    this.emitHud(true);
    return true;
  }

  equipPet(id: string | null): boolean {
    if (id && !(this.save.ownedPets ?? []).includes(id)) return false;
    this.save.activePet = this.save.activePet === id ? null : id;
    this.persist();
    this.emitHud(true);
    return true;
  }

  // ── Frozen Cave (secret area) ──
  /** 0 = not in the cave; 1/2 = cave waves; 3 = Ice Dragon fight */
  private caveStep = 0;
  private caveSeenThisRun = false;
  private caveLoot = { gold: 0, gems: 0, stones: 0 };
  /** Hero frozen solid: skips this many turns */
  private heroFrozenTurns = 0;
  private petTurns = 0;
  private petActedThisTurn = false;
  private heroJumpY = 0;
  private heroJumpT = -1;
  private qteResult: { kind: 'dodged' | 'hit'; at: number } | null = null;
  private qteStart = 0;
  private attackFx: Array<{ kind: 'claw' | 'rocks'; x: number; y: number; life: number }> = [];
  /** Pet attack animation (drawn by the renderer) and the hits that land when it connects. */
  private petAnim: { t: number; dur: number; style: PetAttackStyle; tx: number; ty: number; color: string; ult: boolean; targets: Array<{ x: number; y: number }> } | null = null;
  private petHits: Array<{ at: number; fn: () => void }> = [];

  private getQteDive(): { t: number; result: 'none' | 'dodged' | 'hit'; since: number } | null {
    if (this.qte && !this.qte.done) return { t: (this.elapsedSec - this.qteStart) / Math.max(0.1, this.qte.until - this.qteStart), result: 'none', since: 0 };
    if (this.qteResult && this.elapsedSec - this.qteResult.at < 0.8) return { t: 1, result: this.qteResult.kind, since: this.elapsedSec - this.qteResult.at };
    return null;
  }

  /** Per-frame: hero jump arc + attack effect lifetimes. */
  private updateJumpAndFx(rawDt: number): void {
    if (this.heroJumpT >= 0) {
      this.heroJumpT += rawDt / 0.55;
      this.heroJumpY = this.heroJumpT >= 1 ? 0 : Math.sin(this.heroJumpT * Math.PI) * 46;
      if (this.heroJumpT >= 1) this.heroJumpT = -1;
    }
    for (const f of this.attackFx) f.life -= rawDt;
    if (this.attackFx.length) this.attackFx = this.attackFx.filter((f) => f.life > 0);
    if (this.petAnim) {
      this.petAnim.t += rawDt;
      if (this.petAnim.t >= this.petAnim.dur) this.petAnim = null;
    }
    if (this.petHits.length) {
      const el = this.petAnim ? this.petAnim.t : 99;
      const due = this.petHits.filter((h) => h.at <= el);
      this.petHits = this.petHits.filter((h) => h.at > el);
      for (const h of due) h.fn();
    }
  }

  /** Starts the pet's attack animation; returns when (seconds) the hit should land. */
  private startPetAnim(id: string, ult: boolean, targets: CombatEnemy[], color: string): number {
    const st = PET_STYLE[id] ?? { basic: 'dash', ult: 'dash' };
    const style = ult ? st.ult : st.basic;
    const t0 = targets[0];
    const tx = t0 ? t0.x - 26 * t0.scale : this.heroX + 80;
    const ty = t0 ? t0.y - 40 * t0.scale : GROUND_Y - 40;
    const dur = style === 'buff' ? 0.8 : style === 'breath' ? 0.95 : style === 'beam' ? 0.75 : 0.7;
    const impact = style === 'buff' ? 0.35 : style === 'breath' ? 0.45 : style === 'beam' ? 0.35 : style === 'shoot' ? 0.42 : 0.3;
    this.petAnim = { t: 0, dur, style, tx, ty, color, ult, targets: targets.map((e) => ({ x: e.x, y: e.y - 40 * e.scale })) };
    // keep the enemies waiting until the pet is back in place
    this.turnTimer = Math.max(this.turnTimer, dur + 0.1);
    return impact;
  }

  isInCave(): boolean {
    return this.caveStep > 0;
  }

  /** Ice-cave enemies: tougher season-2 creatures, or the Ice Dragon itself. */
  private spawnCaveWave(): void {
    const tr = this.save.lang === 'tr';
    const chap = Math.max(16, this.save.chapter);
    const scale = this.getEnemyDifficultyScale(chap, 8) * 1.2;
    if (this.caveStep >= CAVE_WAVES + 1) {
      const bsp = getBossByName('Buz Ejderi');
      if (!bsp) return;
      const hp = Math.round(440 * scale * 1.8);
      this.waveKind = 'boss';
      // Lies asleep where the hero will meet it, then wakes (renderer plays the wake-up)
      this.enemies.push({
        id: this.nextId++, kind: 'boss_golem', speciesId: bsp.id, isBoss: true, nameTr: bsp.nameTr, nameEn: bsp.nameEn,
        x: 318, homeX: 318, y: GROUND_Y + 18, hp, maxHp: hp, atk: Math.round(30 * scale * 0.95),
        scale: 1.9, ranged: true, frozen: false, burning: 0, hitFlash: 0, attackAnim: 0, walkPhase: 0, dead: false, deathAlpha: 1,
        wakeT: 0,
      });
      this.callbacks.onToast(tr ? 'BUZ EJDERİ UYANIYOR!' : 'THE ICE DRAGON STIRS!');
      return;
    }
    this.waveKind = 'normal';
    const count = [3, 2, 3, 2, 3][(this.caveStep - 1) % 5];
    const slots = [{ x: 292, y: GROUND_Y + 16 }, { x: 334, y: GROUND_Y - 10 }, { x: 372, y: GROUND_Y + 22 }];
    const roles: CombatRole[] = ['skeleton', 'orc', 'imp'];
    for (let i = 0; i < count; i++) {
      const k = roles[(i + this.caveStep) % roles.length];
      const sp = pickSpecies(chap, 8, i, k);
      const hpBase = (k === 'orc' ? 98 : k === 'skeleton' ? 76 : 62) * sp.hpMult;
      const atkBase = (k === 'orc' ? 18 : k === 'skeleton' ? 15 : 14) * sp.atkMult;
      const slot = slots[i % slots.length];
      this.enemies.push({
        id: this.nextId++, kind: k as EnemyKind, speciesId: sp.id, isBoss: false, nameTr: sp.nameTr, nameEn: sp.nameEn,
        x: slot.x + 215, homeX: k === 'imp' ? Math.max(346, slot.x) : slot.x, y: slot.y,
        hp: Math.round(hpBase * scale), maxHp: Math.round(hpBase * scale), atk: Math.round(atkBase * scale),
        scale: (k === 'orc' ? 1.12 : 0.96) * sp.scaleMult, ranged: k === 'imp', frozen: false, burning: 0, hitFlash: 0, attackAnim: 0,
        walkPhase: i * 1.4, dead: false, deathAlpha: 1,
      });
    }
    if (this.caveStep === 2 || this.caveStep === 4) {
      // Icicles break off the ceiling: a guaranteed ZIPLA! right away
      this.qte = { until: this.elapsedSec + 1.4, x: 0.25 + Math.random() * 0.5, y: 0.2 + Math.random() * 0.2, done: false };
      this.qteStart = this.elapsedSec;
      this.qteResult = null;
      this.callbacks.onToast(tr ? 'Tavandan buz sarkıtları düşüyor! ZIPLA!' : 'Icicles are falling from the ceiling! JUMP!');
    } else this.callbacks.onToast(tr ? 'Donmuş Mağara · Buz yaratıkları!' : 'Frozen Cave · Ice creatures!');
  }

  /** A cave wave fell: loot, then deeper — or the dragon question. */
  private onCaveWaveCleared(): void {
    const tr = this.save.lang === 'tr';
    const gm = this.getGoldMultiplier();
    const step = this.caveStep;
    this.caveLoot.gold += Math.round((150 + this.save.chapter * 30) * gm);
    this.caveLoot.gems += 20;
    if (step >= CAVE_WAVES + 1) {
      // Dragon slain: the egg (incubates in the Pets screen) + pet food
      this.caveLoot.gems += 100;
      this.caveLoot.stones += 3;
      this.save.petFood = (this.save.petFood ?? 0) + 3;
      const owned = this.save.ownedPets ?? [];
      const eggs = (this.save.petEggs ??= []);
      const newEgg = !owned.includes('icedragon') && !eggs.some((e) => e.pet === 'icedragon');
      if (newEgg) eggs.push({ pet: 'icedragon', readyAt: Date.now() + EGG_HATCH_MS });
      this.payCaveLoot();
      this.caveStep = 0;
      this.callbacks.onToast(
        newEgg
          ? tr ? 'EJDER YUMURTASI senin! Petler’de kuluçkada.' : 'A DRAGON EGG is yours! Incubating in Pets.'
          : tr ? 'Buz Ejderi yenildi! Hazine + 3 Ejder Yemi.' : 'Ice Dragon defeated! Hoard + 3 Dragon Treats.',
      );
      this.callbacks.onEgg?.(newEgg ? 'icedragon' : null);
      this.finishWaveRewards();
      return;
    }
    if (step < CAVE_WAVES) {
      this.caveStep = step + 1;
      this.finishWaveRewards();
      return;
    }
    // last cave wave cleared → shop, then the dragon question
    this.finishWaveRewards();
    this.pendingEvent = {
      kind: 'dragon',
      titleTr: 'Uyuyan Ejder',
      titleEn: 'The Sleeping Dragon',
      descTr: 'Mağaranın dibinde dev bir Buz Ejderi uyuyor. Altında parlayan bir yumurta var… Uyandırmak ister misin?',
      descEn: 'At the bottom of the cave a huge Ice Dragon sleeps on a glowing egg… Wake it up?',
      choices: [
        { labelTr: 'Uyandır! (boss)', labelEn: 'Wake it! (boss)' },
        { labelTr: 'Ganimetle çık', labelEn: 'Leave with the loot' },
      ],
    };
    this.callbacks.onWaveEvent?.(this.pendingEvent);
  }

  private payCaveLoot(): void {
    const l = this.caveLoot;
    this.save.gold += l.gold;
    this.save.gems += l.gems;
    this.save.sStones = (this.save.sStones ?? 0) + l.stones;
    this.runGoldEarned += l.gold;
    this.runGemsEarned += l.gems;
    this.caveLoot = { gold: 0, gems: 0, stones: 0 };
    this.persist();
  }

  /** The pet's own attack (every hero turn) and ultimate (every few turns). */
  private petAct(): void {
    const id = this.save.activePet as PetId | null | undefined;
    if (!id || !PET_COMBAT[id]) return;
    const alive = this.enemies.filter((e) => !e.dead);
    if (!alive.length) return;
    const kit = PET_COMBAT[id];
    const tr = this.save.lang === 'tr';
    const base = this.computeHeroBaseStats(this.save.selectedHero);
    const atk = base.atk * this.build.atkMult * (1 + 0.15 * ((this.save.petLevels?.[id] ?? 1) - 1));
    this.petTurns += 1;
    const px = this.heroX - 42;
    const py = GROUND_Y - 30;
    let hitAt = 0;
    const zapNow = (e: CombatEnemy, mult: number, color: string): void => {
      if (e.dead) return;
      const d = Math.max(1, Math.round(atk * mult));
      e.hp -= d;
      e.hitFlash = 1;
      this.spawnParticles(e.x, e.y - 40 * e.scale, color, 8, 150);
      this.floatingTexts.push({ x: e.x + 10, y: e.y - 70 * e.scale, vy: -30, text: `-${d}`, color, scale: 0.85, life: 0.7, maxLife: 0.7 });
      if (e.hp <= 0) this.killEnemy(e);
    };
    const zap = (e: CombatEnemy, mult: number, color: string): void => {
      this.petHits.push({ at: hitAt, fn: () => zapNow(e, mult, color) });
    };
    if (this.petTurns % kit.ultEvery !== 0) {
      const t = alive[Math.floor(Math.random() * alive.length)];
      hitAt = this.startPetAnim(id, false, [t], kit.color);
      this.spawnSparks(px, py, kit.color, 5, 120);
      zap(t, kit.hitPct, kit.color);
      return;
    }
    {
      const ultTargets = id === 'eye' ? [alive.reduce((a, b) => (b.hp > a.hp ? b : a), alive[0])] : id === 'seabird' ? [alive[alive.length - 1]] : id === 'crow' || id === 'wolf' ? [alive[0]] : alive;
      hitAt = this.startPetAnim(id, true, ultTargets, kit.color);
    }
    // Ultimate
    this.floatingTexts.push({ x: px + 20, y: GROUND_Y - 104, vy: -24, text: tr ? kit.ultTr : kit.ultEn, color: kit.color, scale: 1.05, life: 1, maxLife: 1 });
    this.spawnRing(px, py, kit.color, 60, 0.4);
    void haptics.light();
    switch (id) {
      case 'bee':
        for (let i = 0; i < 3; i++) zap(alive[i % alive.length], kit.hitPct * 1.5, kit.color);
        break;
      case 'snail': {
        const sh = Math.round(this.heroMaxHp * 0.12);
        this.skShieldHp += sh;
        this.skillText(tr ? `+${sh} KALKAN` : `+${sh} SHIELD`, kit.color);
        break;
      }
      case 'crow': {
        zap(alive[0], kit.hitPct * 3, kit.color);
        const g = Math.round((10 + this.save.chapter * 3) * this.getGoldMultiplier());
        this.save.gold += g;
        this.runGoldEarned += g;
        break;
      }
      case 'emberskull':
        for (const e of alive) {
          e.burning = Math.max(e.burning, 3);
          zap(e, kit.hitPct * 1.5, kit.color);
        }
        break;
      case 'ghost': {
        const h = Math.round(this.heroMaxHp * 0.1);
        this.heroHp = Math.min(this.heroMaxHp, this.heroHp + h);
        this.skillText(`+${h}`, kit.color);
        break;
      }
      case 'eye': {
        const t = alive.reduce((a, b) => (b.hp > a.hp ? b : a), alive[0]);
        zap(t, kit.hitPct * 6, kit.color);
        break;
      }
      case 'wolf':
        this.build.atkMult += 0.03;
        zap(alive[0], kit.hitPct * 2, kit.color);
        this.skillText(tr ? '+%3 SALDIRI' : '+3% ATK', kit.color);
        break;
      case 'seabird':
        zap(alive[alive.length - 1], kit.hitPct * 4, kit.color);
        break;
      case 'golddragon':
        for (const e of alive) zap(e, kit.hitPct * 2.5, kit.color);
        break;
      case 'phoenix': {
        const h = Math.round(this.heroMaxHp * 0.08);
        this.heroHp = Math.min(this.heroMaxHp, this.heroHp + h);
        for (const e of alive) {
          e.burning = Math.max(e.burning, 2);
          zap(e, kit.hitPct * 1.5, kit.color);
        }
        break;
      }
      case 'icedragon':
        for (const e of alive) {
          if (!e.isBoss || Math.random() < 0.5) e.frozen = true;
          zap(e, kit.hitPct * 2.5, kit.color);
        }
        break;
    }
  }

  // ── Pet eggs & feeding ──
  /** Eggs waiting to hatch (real time). */
  getPetEggs(): Array<{ pet: string; readyAt: number }> {
    return this.save.petEggs ?? [];
  }

  /** Hatch an egg: free when ready, otherwise costs gems to rush. */
  hatchEgg(pet: string, rush: boolean): boolean {
    const eggs = this.save.petEggs ?? [];
    const i = eggs.findIndex((e) => e.pet === pet);
    if (i < 0) return false;
    const ready = Date.now() >= eggs[i].readyAt;
    if (!ready) {
      if (!rush || this.save.gems < EGG_RUSH_GEMS) return false;
      this.save.gems -= EGG_RUSH_GEMS;
    }
    eggs.splice(i, 1);
    const owned = (this.save.ownedPets ??= []);
    if (!owned.includes(pet)) owned.push(pet);
    this.save.petLevels = { ...(this.save.petLevels ?? {}), [pet]: this.save.petLevels?.[pet] ?? 1 };
    this.persist();
    audio.playFanfare();
    void haptics.success();
    this.emitHud(true);
    return true;
  }

  getPetLevel(pet: string): number {
    return this.save.petLevels?.[pet] ?? 1;
  }

  /** Feed a pet: food grows it (max level 10). Food: Ejder Yemi, or gold if none. */
  feedPet(pet: string): 'fed' | 'max' | 'nofood' {
    if (!(this.save.ownedPets ?? []).includes(pet)) return 'nofood';
    const lv = this.getPetLevel(pet);
    if (lv >= PET_MAX_LEVEL) return 'max';
    const need = petFoodCost(lv);
    const food = this.save.petFood ?? 0;
    if (food >= need) this.save.petFood = food - need;
    else {
      const gold = petGoldCost(lv);
      if (this.save.gold < gold) return 'nofood';
      this.save.gold -= gold;
    }
    this.save.petLevels = { ...(this.save.petLevels ?? {}), [pet]: lv + 1 };
    this.persist();
    audio.playBuyCard();
    void haptics.medium();
    this.emitHud(true);
    return 'fed';
  }

  /** Behaviours (enemy trait icons) on the field right now — for the legend. */
  getVisibleBehaviours(): string[] {
    const out = new Set<string>();
    for (const e of this.enemies) if (!e.dead && e.bh) for (const b of e.bh) out.add(b);
    return [...out];
  }

  /** Relics picked up this run (shown as icons in the HUD). */
  runRelics: string[] = [];

  /** Swooping-flyer dodge prompt: active while not null. */
  private qte: { until: number; x: number; y: number; done: boolean } | null = null;
  private qteNextAt = 0;

  getQte(): { x: number; y: number; left: number } | null {
    if (!this.qte || this.qte.done) return null;
    return { x: this.qte.x, y: this.qte.y, left: Math.max(0, this.qte.until - this.elapsedSec) };
  }

  /** Player tapped ZIPLA! in time. */
  resolveQte(): boolean {
    if (!this.qte || this.qte.done || this.elapsedSec > this.qte.until) return false;
    this.qte.done = true;
    this.qteResult = { kind: 'dodged', at: this.elapsedSec };
    this.heroJumpT = 0;
    const tr = this.save.lang === 'tr';
    const balls = 3 + Math.floor(Math.random() * 4);
    this.cupBalls += balls;
    this.floatingTexts.push({ x: this.heroX + 8, y: GROUND_Y - 110, vy: -30, text: tr ? `ZIPLADIN! +${balls} top` : `DODGED! +${balls} balls`, color: '#86EFAC', scale: 1.05, life: 1, maxLife: 1 });
    this.spawnSparks(this.heroX, GROUND_Y - 90, '#A5F3FC', 14, 220);
    audio.playPegPing();
    void haptics.medium();
    return true;
  }

  /** Called every frame: spawns / expires the swooping-flyer prompt during the walk between waves. */
  private updateQte(): void {
    if (this.qte) {
      if (!this.qte.done && this.elapsedSec > this.qte.until) {
        this.qte.done = true;
        this.qteResult = { kind: 'hit', at: this.elapsedSec };
        this.attackFx.push({ kind: 'claw', x: this.heroX, y: GROUND_Y - 20, life: 0.55 });
        const dmg = Math.max(1, Math.round(this.heroMaxHp * 0.1));
        this.heroHp = Math.max(1, this.heroHp - dmg);
        this.heroHitFlash = 1;
        this.shakeMag = Math.max(this.shakeMag, 6);
        const tr = this.save.lang === 'tr';
        this.floatingTexts.push({ x: this.heroX + 8, y: GROUND_Y - 100, vy: -30, text: tr ? `Pençelendin! -${dmg}` : `Clawed! -${dmg}`, color: '#F87171', scale: 1, life: 0.9, maxLife: 0.9 });
        void haptics.heavy();
        this.emitHud(true);
      }
      if (this.qte.done && this.elapsedSec > this.qte.until + 0.6) this.qte = null;
      return;
    }
    if (this.phase !== 'walk' || this.autoBattle || this.gameMode === 'arena' || this.gameMode === 'worldboss' || this.stage < 2) return;
    if (this.qteNextAt === 0) this.qteNextAt = this.elapsedSec + 2 + Math.random() * 3;
    if (this.elapsedSec < this.qteNextAt) return;
    this.qteNextAt = this.elapsedSec + 20 + Math.random() * 25;
    if (Math.random() > 0.45) return;
    // somewhere random, but never under the HUD or the hero
    this.qte = { until: this.elapsedSec + 1.5, x: 0.18 + Math.random() * 0.64, y: 0.22 + Math.random() * 0.3, done: false };
    this.qteStart = this.elapsedSec;
    this.qteResult = null;
    const tr = this.save.lang === 'tr';
    this.callbacks.onToast(tr ? 'Yukarıdan bir yaratık dalıyor! ZIPLA!' : 'Something dives from above! JUMP!');
    void haptics.light();
  }

  /** Take a relic: apply its effects to this run. */
  /** Per-relic effect deltas so a relic can be taken off and put back on mid-run. */
  private relicFx = new Map<string, { delta: Record<string, number>; hpMult: number; on: boolean }>();

  private applyRelicFx(id: string, sign: 1 | -1): void {
    const fx = this.relicFx.get(id);
    if (!fx) return;
    const b = this.build as unknown as Record<string, number>;
    for (const [k, v] of Object.entries(fx.delta)) b[k] = (b[k] ?? 0) + v * sign;
    if (fx.hpMult !== 1) {
      const ratio = this.heroHp / Math.max(1, this.heroMaxHp);
      this.heroMaxHp = Math.max(1, Math.round(sign > 0 ? this.heroMaxHp * fx.hpMult : this.heroMaxHp / fx.hpMult));
      this.heroHp = Math.max(1, Math.round(this.heroMaxHp * ratio));
    }
    fx.on = sign > 0;
  }

  private takeRelic(id: string): string {
    const def = getRelic(id);
    if (!def) return '';
    // measure what the relic changes on the run build (numeric fields only)
    const before = { ...(this.build as unknown as Record<string, unknown>) };
    const hpMult = def.apply(this.build);
    const after = this.build as unknown as Record<string, unknown>;
    const delta: Record<string, number> = {};
    for (const k of Object.keys(after)) {
      if (typeof after[k] === 'number' && typeof before[k] === 'number' && after[k] !== before[k]) delta[k] = (after[k] as number) - (before[k] as number);
    }
    // undo, then apply through the delta path so on/off stays symmetric
    for (const [k, v] of Object.entries(delta)) (after as Record<string, number>)[k] -= v;
    this.relicFx.set(id, { delta, hpMult, on: false });
    this.applyRelicFx(id, 1);
    this.runRelics.push(id);
    audio.playBuyCard();
    void haptics.success();
    this.emitHud(true);
    const tr = this.save.lang === 'tr';
    return tr ? `${def.nameTr} kuşanıldı! ${def.plusTr}. (${def.minusTr})` : `${def.nameEn} equipped! ${def.plusEn}. (${def.minusEn})`;
  }

  /** Run inventory: relics picked up this run and whether each is worn. */
  getRunRelics(): Array<{ id: string; on: boolean }> {
    return this.runRelics.map((id) => ({ id, on: this.relicFx.get(id)?.on ?? true }));
  }

  /** Take a relic off / put it back on (not during an enemy's attack). */
  toggleRelic(id: string): boolean {
    const fx = this.relicFx.get(id);
    if (!fx) return false;
    if (this.phase === 'combat' && this.turn === 'enemy') return false;
    this.applyRelicFx(id, fx.on ? -1 : 1);
    audio.playBuyCard();
    void haptics.light();
    this.emitHud(true);
    return true;
  }

  private maybeRollWaveEvent(): void {
    this.pendingEvent = null;
    if (this.caveStep > 0) return;
    // Secret: a crack in the ice (snowy season only, once per run)
    const season = Math.floor((this.save.chapter - 1) / 15) + 1;
    if (this.gameMode === 'chapters' && season === 2 && !this.caveSeenThisRun && this.stage >= 2 && this.stage <= 7 && Math.random() < 0.015) {
      this.caveSeenThisRun = true;
      this.pendingEvent = {
        kind: 'cave',
        titleTr: 'Buzdaki Yarık',
        titleEn: 'A Crack in the Ice',
        descTr: 'Ayaklarının altındaki buz çatladı… Aşağıda mavi ışıklı bir mağara var. GİZLİ BÖLÜM: daha çok ganimet, güçlü yaratıklar ve belki daha fazlası. İnmek ister misin?',
        descEn: 'The ice cracked under your feet… a blue-lit cave lies below. SECRET AREA: more loot, tough creatures and maybe more. Go down?',
        choices: [
          { labelTr: 'Mağaraya in!', labelEn: 'Go down!' },
          { labelTr: 'Yoluna devam et', labelEn: 'Keep going' },
        ],
      };
      this.callbacks.onWaveEvent?.(this.pendingEvent);
      return;
    }
    // Not before the first wave, not right before the boss
    if (this.gameMode === 'arena' || this.gameMode === 'worldboss' || this.stage < 2 || (this.gameMode === 'chapters' && this.stage >= STAGES_PER_CHAPTER - 1) || Math.random() > 0.3) return;
    const r = Math.random();
    const kind: WaveEventKind = r < 0.24 ? 'chest' : r < 0.46 ? 'trap' : r < 0.6 ? 'merchant' : r < 0.74 ? 'potion' : r < 0.91 ? 'loot' : 'secret';
    if (kind === 'trap') {
      this.pendingEvent = this.makeTrapEvent();
      this.callbacks.onWaveEvent?.(this.pendingEvent);
      return;
    }
    if (kind === 'potion') {
      this.pendingEvent = {
        kind,
        titleTr: 'Gizemli İksir',
        titleEn: 'Mysterious Potion',
        descTr: 'Yerde fokurdayan bir şişe… Etiketi yok. Ne yapacağı bilinmiyor. İçecek misin?',
        descEn: 'A bubbling bottle on the ground… no label. Nobody knows what it does. Drink it?',
        choices: [
          { labelTr: 'İç! (risk al)', labelEn: 'Drink! (risky)' },
          { labelTr: 'Bırak, dokunma', labelEn: 'Leave it' },
        ],
      };
      this.callbacks.onWaveEvent?.(this.pendingEvent);
      return;
    }
    if (kind === 'loot' || kind === 'secret') {
      const offers = randomRelics(kind === 'loot' ? 1 : 3, this.runRelics);
      if (!offers.length) return;
      const tr = this.save.lang === 'tr';
      this.pendingEvent =
        kind === 'loot'
          ? {
              kind,
              relics: [offers[0].id],
              titleTr: 'Eşya Düştü!',
              titleEn: 'Item Drop!',
              descTr: `${offers[0].nameTr}\n▲ ${offers[0].plusTr}\n▼ ${offers[0].minusTr}`,
              descEn: `${offers[0].nameEn}\n▲ ${offers[0].plusEn}\n▼ ${offers[0].minusEn}`,
              choices: [
                { labelTr: 'Al ve kuşan', labelEn: 'Take & equip' },
                { labelTr: 'Bırak', labelEn: 'Leave it' },
              ],
            }
          : {
              kind,
              relics: offers.map((o) => o.id),
              titleTr: 'Gizli Tüccar',
              titleEn: 'Secret Merchant',
              descTr: 'Gölgelerden biri fısıldıyor: “Bunlar hiçbir dükkânda yok…” Bu koşu boyunca geçerli.',
              descEn: 'A voice from the shadows: “You won’t find these in any shop…” Lasts this run.',
              choices: [
                ...offers.map((o) => ({ labelTr: `${o.nameTr} (${o.price} top)`, labelEn: `${o.nameEn} (${o.price} balls)` })),
                { labelTr: tr ? 'Hiçbiri' : 'Nothing', labelEn: 'Nothing' },
              ],
            };
      this.callbacks.onWaveEvent?.(this.pendingEvent);
      return;
    }
    const ev: WaveEvent =
      kind === 'chest'
        ? {
            kind,
            titleTr: 'Gizemli Sandık',
            titleEn: 'Mysterious Chest',
            descTr: 'Yolun kenarında eski bir sandık buldun. İçinden ne çıkacak?',
            descEn: 'You found an old chest by the road. What could be inside?',
            choices: [{ labelTr: 'Sandığı Aç', labelEn: 'Open It' }],
          }
        : (kind as WaveEventKind) === 'trap'
          ? {
              kind,
              titleTr: 'Tuzak!',
              titleEn: 'Trap!',
              descTr: 'Önündeki köprü çürük görünüyor. Atlamayı dene ya da dolaş.',
              descEn: 'The bridge ahead looks rotten. Try to jump it or go around.',
              choices: [
                { labelTr: 'Atla (%50 şans)', labelEn: 'Jump (50%)' },
                { labelTr: 'Dolaş (-6 top)', labelEn: 'Go Around (-6 balls)' },
              ],
            }
          : {
              kind,
              titleTr: 'Gizemli Tüccar',
              titleEn: 'Wandering Merchant',
              descTr: 'Pelerinli bir tüccar sana iksirlerini gösteriyor.',
              descEn: 'A hooded merchant shows you his potions.',
              choices: [
                { labelTr: 'Güç İksiri (15 top) +%15 Saldırı', labelEn: 'Power Potion (15 balls) +15% ATK' },
                { labelTr: 'Can İksiri (12 top) %40 Can', labelEn: 'Health Potion (12 balls) 40% HP' },
                { labelTr: 'Teşekkürler, geç', labelEn: 'No thanks' },
              ],
            };
    this.pendingEvent = ev;
    this.callbacks.onWaveEvent?.(ev);
  }

  private makeTrapEvent(): WaveEvent {
    const variants = ['bridge', 'swamp', 'rocks', 'altar'];
    const v = variants[Math.floor(Math.random() * variants.length)];
    const base = { kind: 'trap' as const, variant: v };
    if (v === 'swamp')
      return { ...base, titleTr: 'Zehirli Bataklık', titleEn: 'Poison Swamp', descTr: 'Yol yeşil, fokurdayan bir bataklıktan geçiyor. İçinden yürü ya da dolaş.', descEn: 'The road runs through a bubbling green swamp. Wade through or go around.',
        choices: [{ labelTr: 'İçinden geç (%60 şans)', labelEn: 'Wade through (60%)' }, { labelTr: 'Dolaş (-8 top)', labelEn: 'Go around (-8 balls)' }] };
    if (v === 'rocks')
      return { ...base, titleTr: 'Kaya Yağmuru!', titleEn: 'Rockfall!', descTr: 'Tepeden kayalar yuvarlanıyor! Koşarak geçebilir ya da durulmasını bekleyebilirsin.', descEn: 'Rocks are tumbling down! Sprint through or wait it out.',
        choices: [{ labelTr: 'Koş! (%55 şans)', labelEn: 'Sprint! (55%)' }, { labelTr: 'Bekle (can %10 yenilenmez)', labelEn: 'Wait (skip 10% heal)' }] };
    if (v === 'altar')
      return { ...base, titleTr: 'Lanetli Sunak', titleEn: 'Cursed Altar', descTr: 'Kara bir sunak parlıyor. Dua edersen ya güç verir ya da canını yakar.', descEn: 'A dark altar glows. Pray, and it either empowers you or burns you.',
        choices: [{ labelTr: 'Dua et (%50 şans)', labelEn: 'Pray (50%)' }, { labelTr: 'Uzak dur', labelEn: 'Stay away' }] };
    return { ...base, titleTr: 'Tuzak!', titleEn: 'Trap!', descTr: 'Önündeki köprü çürük görünüyor. Atlamayı dene ya da dolaş.', descEn: 'The bridge ahead looks rotten. Try to jump it or go around.',
      choices: [{ labelTr: 'Atla (%50 şans)', labelEn: 'Jump (50%)' }, { labelTr: 'Dolaş (-6 top)', labelEn: 'Go Around (-6 balls)' }] };
  }

  /** Applies the player's choice for the pending event and returns a short result line. */
  resolveWaveEvent(choice: number): string {
    const ev = this.pendingEvent;
    if (!ev) return '';
    this.pendingEvent = null;
    const tr = this.save.lang === 'tr';
    let msg = '';
    if (ev.kind === 'chest') {
      const roll = Math.random();
      if (roll < 0.45) {
        const gold = Math.round((25 + this.save.chapter * 6) * this.getGoldMultiplier());
        this.save.gold += gold;
        this.runGoldEarned += gold;
        msg = tr ? `Sandıktan +${gold} altın çıktı!` : `+${gold} gold inside!`;
      } else if (roll < 0.85) {
        const balls = 8 + Math.floor(Math.random() * 8);
        this.cupBalls += balls;
        msg = tr ? `Sandıktan +${balls} top çıktı!` : `+${balls} balls inside!`;
      } else {
        const gems = 5;
        this.save.gems += gems;
        this.runGemsEarned += gems;
        msg = tr ? `Şanslısın! +${gems} elmas!` : `Lucky! +${gems} gems!`;
      }
    } else if (ev.kind === 'trap' && ev.variant && ev.variant !== 'bridge') {
      const v = ev.variant;
      const gm = this.getGoldMultiplier();
      if (choice === 0) {
        const odds = v === 'swamp' ? 0.6 : v === 'rocks' ? 0.55 : 0.5;
        if (Math.random() < odds) {
          if (v === 'altar') {
            this.build.atkMult += 0.2;
            msg = tr ? 'Sunak seni kutsadı! +%20 saldırı.' : 'The altar blessed you! +20% ATK.';
          } else {
            const gold = Math.round((20 + this.save.chapter * 5) * gm);
            this.save.gold += gold;
            this.runGoldEarned += gold;
            msg = v === 'swamp' ? (tr ? `Bataklıktan temiz çıktın, çamurda +${gold} altın buldun!` : `Made it through, and found +${gold} gold in the mud!`) : tr ? `Kayaların arasından sıyrıldın! +${gold} altın.` : `You dodged every rock! +${gold} gold.`;
          }
        } else {
          const pct = v === 'rocks' ? 0.2 : v === 'altar' ? 0.15 : 0.12;
          const dmg = Math.max(1, Math.round(this.heroMaxHp * pct));
          this.heroHp = Math.max(1, this.heroHp - dmg);
          this.heroHitFlash = 1;
          if (v === 'swamp') {
            this.build.atkMult = Math.max(0.3, this.build.atkMult - 0.05);
            msg = tr ? `Zehirlendin! -${dmg} can, -%5 saldırı.` : `Poisoned! -${dmg} HP, -5% ATK.`;
          } else msg = v === 'rocks' ? (tr ? `Bir kaya çarptı! -${dmg} can.` : `A rock hit you! -${dmg} HP.`) : tr ? `Sunak canını yaktı! -${dmg} can.` : `The altar burned you! -${dmg} HP.`;
        }
      } else if (v === 'swamp') {
        this.cupBalls = Math.max(0, this.cupBalls - 8);
        msg = tr ? 'Bataklığı dolaştın (-8 top).' : 'You went around the swamp (-8 balls).';
      } else msg = tr ? 'Güvenli olanı seçtin.' : 'You played it safe.';
    } else if (ev.kind === 'cave') {
      if (choice === 0) {
        this.caveStep = 1;
        this.caveLoot = { gold: 0, gems: 0, stones: 0 };
        msg = tr ? 'Halata tutunup aşağı indin… Donmuş Mağara’dasın!' : 'You climbed down the rope… welcome to the Frozen Cave!';
      } else msg = tr ? 'Yarığı geride bıraktın.' : 'You left the crack behind.';
    } else if (ev.kind === 'dragon') {
      if (choice === 0) {
        this.caveStep = CAVE_WAVES + 1;
        msg = tr ? 'Ejderin burnuna dokundun… GÖZLERİ AÇILIYOR!' : 'You poked the dragon’s snout… ITS EYES ARE OPENING!';
      } else {
        const l = { ...this.caveLoot };
        this.payCaveLoot();
        this.caveStep = 0;
        msg = tr ? `Sessizce çıktın: +${l.gold} altın, +${l.gems} elmas.` : `You sneaked out: +${l.gold} gold, +${l.gems} gems.`;
      }
    } else if (ev.kind === 'potion') {
      if (choice === 0) {
        const o = rollPotion();
        msg = tr ? o.tr : o.en;
        if (o.id === 'atk') this.build.atkMult += 0.3;
        else if (o.id === 'hp') {
          const add = Math.round(this.heroMaxHp * 0.35);
          this.heroMaxHp += add;
          this.heroHp += add;
        } else if (o.id === 'heal') this.heroHp = this.heroMaxHp;
        else if (o.id === 'crit') this.build.critChance = Math.min(0.9, this.build.critChance + 0.15);
        else if (o.id === 'steal') this.build.lifestealPct += 0.1;
        else if (o.id === 'gold') {
          const gold = Math.round((40 + this.save.chapter * 8) * this.getGoldMultiplier());
          this.save.gold += gold;
          this.runGoldEarned += gold;
          msg += tr ? ` +${gold} altın` : ` +${gold} gold`;
        } else if (o.id === 'poison') {
          const dmg = Math.round(this.heroHp * 0.3);
          this.heroHp = Math.max(1, this.heroHp - dmg);
          this.heroHitFlash = 1;
        } else if (o.id === 'weak') this.build.atkMult = Math.max(0.3, this.build.atkMult - 0.12);
        else if (o.id === 'frog') this.cupBalls = Math.max(0, this.cupBalls - 10);
        if (o.good) void haptics.success();
        else void haptics.heavy();
      } else msg = tr ? 'Şişeyi yerinde bıraktın. Belki de iyi oldu…' : 'You left the bottle. Maybe for the best…';
    } else if (ev.kind === 'loot') {
      msg = choice === 0 && ev.relics?.[0] ? this.takeRelic(ev.relics[0]) : tr ? 'Eşyayı yerde bıraktın.' : 'You left the item.';
    } else if (ev.kind === 'secret') {
      const id = ev.relics?.[choice];
      const def = id ? getRelic(id) : undefined;
      if (!def) msg = tr ? 'Tüccar gölgelere karıştı…' : 'The merchant melts into the shadows…';
      else if (this.cupBalls < def.price) msg = tr ? 'Yeterli topun yok.' : 'Not enough balls.';
      else {
        this.cupBalls -= def.price;
        msg = this.takeRelic(def.id);
      }
    } else if (ev.kind === 'trap') {
      if (choice === 0) {
        if (Math.random() < 0.5) {
          const gold = Math.round((15 + this.save.chapter * 4) * this.getGoldMultiplier());
          this.save.gold += gold;
          this.runGoldEarned += gold;
          msg = tr ? `Harika atlayış! Karşıda +${gold} altın buldun.` : `Great jump! Found +${gold} gold.`;
        } else {
          const dmg = Math.max(1, Math.round(this.heroMaxHp * 0.15));
          this.heroHp = Math.max(1, this.heroHp - dmg);
          this.heroHitFlash = 1;
          msg = tr ? `Köprü çöktü! -${dmg} can.` : `The bridge broke! -${dmg} HP.`;
        }
      } else {
        this.cupBalls = Math.max(0, this.cupBalls - 6);
        msg = tr ? 'Güvenli yoldan dolaştın (-6 top).' : 'You took the safe path (-6 balls).';
      }
    } else if (ev.kind === 'merchant') {
      if (choice === 0) {
        if (this.cupBalls >= 15) {
          this.cupBalls -= 15;
          this.build.atkMult *= 1.15;
          msg = tr ? 'Güç iksiri içildi: +%15 saldırı!' : 'Power potion: +15% ATK!';
        } else msg = tr ? 'Yeterli topun yok.' : 'Not enough balls.';
      } else if (choice === 1) {
        if (this.cupBalls >= 12) {
          this.cupBalls -= 12;
          const heal = Math.round(this.heroMaxHp * 0.4);
          this.heroHp = Math.min(this.heroMaxHp, this.heroHp + heal);
          msg = tr ? `Can iksiri: +${heal} can!` : `Health potion: +${heal} HP!`;
        } else msg = tr ? 'Yeterli topun yok.' : 'Not enough balls.';
      } else {
        msg = tr ? 'Tüccar yoluna devam etti.' : 'The merchant moves on.';
      }
    }
    this.persist();
    this.emitHud(true);
    return msg;
  }

  private skillText(text: string, color: string): void {
    this.floatingTexts.push({ x: this.heroX + 10, y: GROUND_Y - 96, vy: -34, text, color, scale: 1.05, life: 0.9, maxLife: 0.9 });
  }

  /** Hero-exclusive skills that trigger when a new wave begins. */
  private onWaveStartSkills(): void {
    const sk = this.build.sk;
    this.rollWaveGoal();
    this.skWaveAttacks = 0;
    this.skArmorStacks = 0;
    this.skOpenerReady = sk.opener > 0;
    this.skShieldHp = sk.waveShield > 0 ? Math.round(this.heroMaxHp * sk.waveShield) : 0;
    if (this.skShieldHp > 0) this.skillText(this.save.lang === 'tr' ? 'KUTSAL KALKAN' : 'HOLY SHIELD', '#FDE68A');
    if (sk.waveHeal > 0) {
      const h = Math.round(this.heroMaxHp * sk.waveHeal);
      this.heroHp = Math.min(this.heroMaxHp, this.heroHp + h);
      pixelFx.spawn('heal', this.heroX, GROUND_Y + 4, { scale: 0.8, speed: 1.4 });
    }
    if (sk.waveVolley > 0) {
      const b = this.computeHeroBaseStats(this.save.selectedHero);
      const d = Math.max(1, Math.round(b.atk * this.build.atkMult * sk.waveVolley));
      this.skillText(this.save.lang === 'tr' ? 'OK YAĞMURU!' : 'ARROW RAIN!', '#86EFAC');
      for (const e of this.enemies) {
        if (e.dead) continue;
        e.hp -= d;
        e.hitFlash = 1;
        this.spawnParticles(e.x, e.y - 40, '#4ADE80', 8, 140);
        this.floatingTexts.push({ x: e.x, y: e.y - 64 * e.scale, vy: -32, text: `-${d}`, color: '#86EFAC', scale: 0.95, life: 0.7, maxLife: 0.7 });
        if (e.hp <= 0) this.killEnemy(e);
      }
    }
  }

  /** Hero-exclusive skills that trigger on a kill. */
  private onKillSkills(enemy: CombatEnemy): void {
    const sk = this.build.sk;
    if (sk.healOnKill > 0 && this.heroHp > 0) {
      this.heroHp = Math.min(this.heroMaxHp, this.heroHp + Math.round(this.heroMaxHp * sk.healOnKill));
      pixelFx.spawn('heal', this.heroX, GROUND_Y + 4, { scale: 0.72, speed: 1.5 });
    }
    if (sk.superOnKill > 0) this.addSuperEnergy(sk.superOnKill);
    if (sk.contagion > 0 && enemy.st && enemy.st.poison > 0) {
      for (const o of this.enemies) {
        if (o === enemy || o.dead) continue;
        st(o).poison = Math.min(30, st(o).poison + Math.max(1, Math.round(enemy.st.poison * sk.contagion)));
      }
    }
    if (sk.contagion > 0 && enemy.burning > 0) {
      for (const o of this.enemies) {
        if (o === enemy || o.dead) continue;
        o.burning = Math.min(5, o.burning + Math.max(1, Math.round(enemy.burning * sk.contagion)));
        this.spawnParticles(o.x, o.y - 30, '#84CC16', 6, 100);
      }
      this.skillText(this.save.lang === 'tr' ? 'VEBA YAYILDI!' : 'PLAGUE SPREAD!', '#A3E635');
    }
    if (sk.killChain > 0 && this.turn === 'hero' && this.skKillChainUsed < sk.killChain && this.enemies.some((e) => !e.dead && e !== enemy)) {
      this.skKillChainUsed++;
      this.shotsLeft += 1;
      this.skillText(this.save.lang === 'tr' ? 'AV ZİNCİRİ!' : 'HUNT CHAIN!', '#FCA5A5');
    }
  }

  private addSuperEnergy(n: number): void {
    const before = this.superEnergy;
    if (this.build?.sk?.superGain) n *= 1 + this.build.sk.superGain;
    this.superEnergy = Math.min(100, this.superEnergy + n);
    if (before < 100 && this.superEnergy >= 100) {
      void haptics.success();
      this.emitHud(true);
    }
  }

  /** ⚡ Super ability: a hero-themed blast that hits every enemy on the field. */
  getEquippedUnique(): UniqueId | null {
    const w = this.save.gear.weapon;
    return w && w.equipped !== false && w.unique && w.unique in UNIQUES ? (w.unique as UniqueId) : null;
  }

  /** Unique weapon ultimates (replace the normal SÜPER). */
  private useUniqueUlt(id: UniqueId, alive: CombatEnemy[]): void {
    const tr = this.save.lang === 'tr';
    const u = UNIQUES[id];
    const base = this.computeHeroBaseStats(this.save.selectedHero);
    const atk = base.atk * this.build.atkMult;
    this.heroAttackAnim = 1;
    this.shakeMag = Math.max(this.shakeMag, 14);
    this.hitStopTimer = Math.max(this.hitStopTimer, 0.1);
    this.flashScreen(0.4);
    this.floatingTexts.push({ x: this.heroX + 40, y: GROUND_Y - 116, vy: -22, text: tr ? u.ultTr : u.ultEn, color: u.color, scale: 1.4, life: 1.3, maxLife: 1.3 });
    if (id === 'blood') {
      const cost = Math.max(1, Math.round(this.heroHp * 0.3));
      this.heroHp = Math.max(1, this.heroHp - cost);
      this.heroHitFlash = 1;
      this.floatingTexts.push({ x: this.heroX, y: GROUND_Y - 80, vy: -30, text: `-${cost}`, color: '#EF4444', scale: 1.1, life: 0.9, maxLife: 0.9 });
      for (const e of alive) {
        this.spawnParticles(e.x, e.y - 40, '#DC2626', 16, 220);
        e.shieldUp = false;
        this.hitEnemy(e, Math.round(atk * 5), true);
      }
    } else if (id === 'frost') {
      for (const e of alive) {
        e.frozen = true;
        this.spawnParticles(e.x, e.y - 40, '#A5F3FC', 14, 180);
        e.shieldUp = false;
        this.hitEnemy(e, Math.round(atk * 3), true);
      }
    } else if (id === 'storm') {
      for (let i = 0; i < 7; i++) {
        const live = this.enemies.filter((e) => !e.dead);
        if (!live.length) break;
        const e = live[Math.floor(Math.random() * live.length)];
        pixelFx.spawn('small-explosion', e.x, e.y - 6, { scale: 0.6, speed: 1.6 });
        this.spawnParticles(e.x, e.y - 60, '#FDE047', 8, 260);
        this.hitEnemy(e, Math.round(atk * 1.3), Math.random() < 0.5);
      }
    } else {
      const target = alive.reduce((a, b) => (b.hp > a.hp ? b : a), alive[0]);
      pixelFx.spawn('small-explosion', target.x, target.y - 6, { scale: 1.1, speed: 1.1 });
      this.spawnRing(target.x, target.y - 40, '#FB923C', 120, 0.5);
      target.shieldUp = false;
      stStatus(target).stun = Math.max(stStatus(target).stun, 1);
      this.hitEnemy(target, Math.round(atk * 6), true);
    }
    this.emitHud(true);
  }

  useSuper(): boolean {
    if (this.phase !== 'combat' || this.superEnergy < 100) return false;
    const alive = this.enemies.filter((e) => !e.dead);
    if (alive.length === 0) return false;
    this.superEnergy = 0;
    audio.unlock();
    audio.playFanfare();
    void haptics.success();
    const uq = this.getEquippedUnique();
    if (uq) {
      this.useUniqueUlt(uq, alive);
      return true;
    }
    const base = this.computeHeroBaseStats(this.save.selectedHero);
    const dmg = Math.round(base.atk * this.build.atkMult * 2.6);
    this.heroAttackAnim = 1;
    this.shakeMag = Math.max(this.shakeMag, 12);
    this.hitStopTimer = Math.max(this.hitStopTimer, 0.08);
    this.floatingTexts.push({
      x: this.heroX + 40,
      y: GROUND_Y - 110,
      vy: -24,
      text: this.save.lang === 'tr' ? 'SÜPER SALDIRI!' : 'SUPER ATTACK!',
      color: '#FDE047',
      scale: 1.35,
      life: 1.1,
      maxLife: 1.1,
    });
    for (const e of alive) {
      pixelFx.spawn('small-explosion', e.x, e.y - 6, { scale: 0.7, speed: 1.3 });
      e.shieldUp = false;
      this.hitEnemy(e, dmg, true);
    }
    this.emitHud(true);
    return true;
  }

  /** Paint immediately (used right after screen switches so no blank frame shows). */
  renderNow(): void {
    try {
      this.render();
    } catch {
      /* ignore */
    }
  }

  private lastSkin = '';
  private render(): void {
    if (this.lastSkin !== (this.save.ballSkin ?? 'classic')) {
      this.lastSkin = this.save.ballSkin ?? 'classic';
      setBallSkin(this.lastSkin);
    }
    const layout = POUR_LAYOUTS[this.pourLayoutIdx];
    this.renderer.render({
      petId: this.save.activePet ?? null,
      archery: this.archery,
      phase: this.phase,
      introBeat: this.introBeat,
      princessX: this.princessX,
      bossCutsceneX: this.bossCutsceneX,
      chapter: this.save.chapter,
      stage: this.stage,
      scrollX: this.scrollX,
      signpostX: this.signpostX,
      signpostLabel: this.signpostLabel,
      walkElapsed: this.walkElapsed,
      heroId: this.save.selectedHero,
      heroAscension: this.save.ascension?.[this.save.selectedHero] ?? 0,
      cave: this.caveStep > 0,
      petLevel: this.save.petLevels?.[this.save.activePet ?? ''] ?? 1,
      petAnim: this.petAnim ? { ...this.petAnim, shot: PET_STYLE[this.save.activePet ?? '']?.shot } : null,
      qteDive: this.getQteDive(),
      heroJumpY: this.heroJumpY,
      attackFx: this.attackFx,
      heroX: this.heroX,
      heroHp: this.heroHp,
      heroMaxHp: this.heroMaxHp,
      heroArmorPct: this.build.armorPct,
      heroWalkPhase: this.heroWalkPhase,
      heroIsWalking: this.phase === 'walk',
      heroAttackAnim: this.heroAttackAnim,
      heroHitFlash: this.heroHitFlash,
      heroSlashArc: this.heroSlashArc,
      cupBalls: this.cupBalls,
      cupPulse: this.cupPulse,
      cupInsideBalls: this.cupInsideBalls,
      enemies: this.enemies,
      projectiles: this.projectiles,
      droppedBalls: this.droppedBalls,
      cupAimX: this.cupAimX,
      cupTilt: this.cupTilt,
      pourStarted: this.pourStarted,
      pourRemaining: this.pourRemaining,
      pourCollected: this.pourCollected,
      pourGoldCollected: this.pourGoldCollected,
      pourGemsCollected: this.pourGemsCollected,
      pourLayoutLabel: this.save.lang === 'tr' ? layout.nameTr : layout.nameEn,
      pegs: this.pegs,
      ramps: this.ramps,
      spinners: this.spinners,
      gates: this.gates,
      pourBalls: this.pourBalls,
      pourTreasures: this.pourTreasures,
      collectorX: this.collectorX,
      pourCombo: this.pourCombo,
      pulseReady: this.pulseCooldown <= 0,
      pulseWaveAnim: this.pulseWaveAnim,
      slashTargets: this.slashTargets,
      slicedHalves: this.slicedHalves,
      slashTrail: this.slashTrail,
      slashTimeLeft: this.slashTimeLeft,
      slashDuration: this.slashDuration,
      slashBombFlash: this.slashBombFlash,
      towerBlocks: this.towerBlocks,
      cannonShots: this.cannonShots,
      cannonBallsLeft: this.cannonBallsLeft,
      cannonAimX: this.cannonAimX,
      cannonAimY: this.cannonAimY,
      cannonRecoil: this.cannonRecoil,
      cannonImpactRing: this.cannonImpactRing,
      cannonImpactX: this.cannonImpactX,
      cannonImpactY: this.cannonImpactY,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      shakeX: this.shakeX,
      shakeY: this.shakeY,
      time: this.elapsedSec,
      screenFlash: this.screenFlash,
      waveKind: this.waveKind,
      gameMode: this.gameMode,
      screenFlashColor: this.screenFlashColor,
      parryCue: this.parryCue,
      parryArmed: this.parryArmedCue !== null,
      parryFromX: this.parryFrom?.x ?? null,
      parryFromY: this.parryFrom?.y ?? null,
    });
  }

  private getModeLabel(): string | undefined {
    const tr = this.save.lang === 'tr';
    if (this.caveStep > 0) return this.caveStep > CAVE_WAVES ? (tr ? 'BUZ EJDERİ' : 'ICE DRAGON') : tr ? `MAĞARA ${this.caveStep}/${CAVE_WAVES}` : `CAVE ${this.caveStep}/${CAVE_WAVES}`;
    if (this.gameMode === 'tower') {
      const floor = this.towerStart + Math.max(1, this.stage) - 1 + (this.phase === 'shop' ? 1 : 0);
      return tr ? `KAT ${Math.min(TOWER_MAX_FLOOR, floor)}/${TOWER_MAX_FLOOR}` : `FLOOR ${Math.min(TOWER_MAX_FLOOR, floor)}/${TOWER_MAX_FLOOR}`;
    }
    if (this.gameMode === 'worldboss') {
      const b = this.enemies.find((e) => e.wbLayers !== undefined);
      if (!b) return tr ? 'DÜNYA BOSS’U' : 'WORLD BOSS';
      const dmg = Math.round((b.wbLayers ?? 0) * b.maxHp + Math.max(0, b.maxHp - Math.max(0, b.hp)));
      const f = dmg >= 1e6 ? `${(dmg / 1e6).toFixed(2)}M` : dmg >= 1e3 ? `${(dmg / 1e3).toFixed(1)}K` : String(dmg);
      return tr ? `HASAR ${f}` : `DMG ${f}`;
    }
    return undefined;
  }

  getHudSnapshot(): HudSnapshot {
    const base = this.computeHeroBaseStats(this.save.selectedHero);
    const activeBoss = this.enemies.find((e) => e.isBoss && !e.dead) ?? null;
    const layout = POUR_LAYOUTS[this.pourLayoutIdx];

    return {
      phase: this.phase,
      introBeat: this.introBeat,
      chapter: this.save.chapter,
      bestChapter: this.save.bestChapter,
      stage: this.stage,
      maxStages: this.gameMode === 'chapters' ? STAGES_PER_CHAPTER : modeMaxStages(this.gameMode),
      gameMode: this.gameMode,
      modeLabel: this.getModeLabel(),
      waveKind: this.waveKind,
      subWave: this.subWave,
      subWaveTotal: this.subWaveTotal,
      doubleWaves: this.getDoubleWaveList(),
      gold: this.save.gold,
      gems: this.save.gems,
      heroId: this.save.selectedHero,
      heroHp: this.heroHp,
      heroMaxHp: this.heroMaxHp,
      heroAtk: Math.round(base.atk * this.build.atkMult),
      heroArmorPct: this.build.armorPct,
      build: { ...this.build },
      pickedSkills: { ...this.pickedSkills },
      cupBalls: this.phase === 'pour' ? this.pourCollected : this.cupBalls,
      pourRemaining: this.pourRemaining,
      pourCollected: this.pourCollected,
      pourGoldCollected: this.pourGoldCollected,
      pourGemsCollected: this.pourGemsCollected,
      pourStarted: this.pourStarted,
      pourLayoutNameTr: layout.nameTr,
      pourLayoutNameEn: layout.nameEn,
      shopOffers: this.shopOffers,
      rerollCost: this.freeRerolls > 0 ? 0 : this.rerollCost,
      getAllOffered: this.shopGetAllOffered,
      speedMultiplier: this.speedMultiplier,
      combatTurn: this.turn,
      waitingForStrike: this.waitingForStrike,
      superEnergy: Math.round(this.superEnergy),
      autoBattle: this.autoBattle,
      claimableQuests: this.getClaimableQuestsCount(),
      boss: activeBoss
        ? { nameTr: activeBoss.nameTr, nameEn: activeBoss.nameEn, hp: Math.max(0, Math.ceil(activeBoss.hp)), maxHp: activeBoss.maxHp }
        : null,
      runSummary:
        this.phase === 'chapter_clear' || this.phase === 'defeat'
          ? {
              goldEarned: this.runGoldEarned,
              gemsEarned: this.runGemsEarned,
              cleared: this.phase === 'chapter_clear',
              canRevive: this.phase === 'defeat' && this.revivesUsed < 2,
              revivesLeft: Math.max(0, 2 - this.revivesUsed),
              heroCardWon: this.phase === 'chapter_clear' ? this.runHeroCardWon : null,
              gearDropWon: this.phase === 'chapter_clear' ? this.runGearDropWon : null,
            }
          : null,
      lang: this.save.lang,
    };
  }

  private emitHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudAt < 100) return;
    this.lastHudAt = now;
    this.callbacks.onHud(this.getHudSnapshot());
  }
}

export { RARITY_META };
