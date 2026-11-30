import type { IconName } from '../ui/icons';

export type Lang = 'tr' | 'en';

export type GamePhase = 'intro_story' | 'walk' | 'combat' | 'pour' | 'shop' | 'chapter_clear' | 'defeat';

export type HeroId =
  | 'woodie'
  | 'barbarian'
  | 'knight'
  | 'rogue'
  | 'mage'
  | 'heroine'
  | 'dark_knight'
  | 'werewolf'
  | 'reaper'
  | 'toad'
  | 'nightmare'
  | 'dancer'
  | 'sorcerer'
  | 'witch';

export type GameMode = 'chapters' | 'endless' | 'rush' | 'arena' | 'tower' | 'worldboss';

export type EnemyKind = 'goblin' | 'skeleton' | 'orc' | 'imp' | 'boss_troll' | 'boss_golem';

export type GearSlot = 'weapon' | 'armor' | 'helm' | 'boots' | 'ring' | 'amulet';

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';

export type GearRuneStat = 'atk' | 'hp' | 'armor' | 'crit' | 'lifesteal' | 'dodge' | 'thorns' | 'balls' | 'gold';

export interface GearRune {
  stat: GearRuneStat;
  value: number;
}

export interface OwnedGearItem {
  uid: string;
  slot: GearSlot;
  rarity: Rarity;
  level: number;
  rune: GearRune;
  /** S-Gear perk id (see progression.ts) */
  sPerk?: string;
  /** Unique weapon id (see uniques.ts) */
  unique?: string;
}

export type TalentId = 'atk' | 'hp' | 'armor' | 'startBalls' | 'goldGain' | 'crit';

export type QuestId = 'kills' | 'balls' | 'cards' | 'bosses' | 'chests';

export type HeroCardKind = 'stat' | 'skill';

export interface HeroCardDef {
  id: string;
  heroId: HeroId;
  kind: HeroCardKind;
  rarity: 'common' | 'rare' | 'epic';
  icon: IconName;
  nameTr: string;
  nameEn: string;
  /** Per-level bonuses applied to this hero */
  hpPctPerLv?: number;
  atkPctPerLv?: number;
  armorPctPerLv?: number;
  critPctPerLv?: number;
  lifestealPctPerLv?: number;
  bonusBallsPerLv?: number;
  extraShotsAtLv?: number; // grants +1 extra shot at Lv.1, +2 at Lv.5
  ricochetAtLv?: number; // grants +1 ricochet at Lv.1, +2 at Lv.5
  freezePctPerLv?: number;
  burnPctPerLv?: number;
  thornsPctPerLv?: number;
  dodgePctPerLv?: number;
  headshotPctPerLv?: number;
  descTr: (lv: number) => string;
  descEn: (lv: number) => string;
}

export interface HeroDef {
  id: HeroId;
  nameTr: string;
  nameEn: string;
  roleTr: string;
  roleEn: string;
  passiveTr: string;
  passiveEn: string;
  accentColor: string;
  baseHp: number;
  baseAtk: number;
  unlockGems: number;
  ranged: boolean;
}

export interface GearItem {
  slot: GearSlot;
  rarity: Rarity;
  level: number;
  cards: number; // Duplicates collected toward rarity evolution (0..2)
  equipped?: boolean; // false when unequipped into gearBag
  rune?: GearRune; // Rolled slot-appropriate rune substat
  /** S-Gear perk id (see progression.ts) */
  sPerk?: string;
  /** Unique weapon id (see uniques.ts) */
  unique?: string;
}

export interface SaveData {
  /** Clan (guild) membership + daily duel bookkeeping */
  guildId?: string | null;
  guildName?: string | null;
  guildTag?: string | null;
  guildEmblem?: number;
  duelPoints?: number;
  duelDay?: string;
  duelsToday?: number;
  duelWins?: number;
  duelLosses?: number;
  /** Pets: owned ids and the one following the hero */
  ownedPets?: string[];
  /** Pet eggs incubating (real time) */
  petEggs?: Array<{ pet: string; readyAt: number }>;
  /** Pet growth level (1..10) and treats */
  petLevels?: Record<string, number>;
  petFood?: number;
  activePet?: string | null;
  /** ms timestamp of the last local write (cloud-save conflict resolution) */
  lastSavedAt?: number;
  playerName: string;
  playerNameSet?: boolean;
  gold: number;
  gems: number;
  chapter: number;
  bestChapter: number;
  bestStage: number;
  selectedHero: HeroId;
  unlockedHeroes: HeroId[];
  heroLevels: Record<HeroId, number>;
  heroCards: Record<string, number>;
  gear: Record<GearSlot, GearItem>;
  gearBag: OwnedGearItem[];
  talents: Record<TalentId, number>;
  stats: Record<QuestId, number>;
  questStage: Record<QuestId, number>;
  lastDailyClaimDate: string;
  /** Epoch ms of the last free 250-gold shop claim (12h cooldown). */
  lastFreeGiftAt?: number;
  /** Epoch ms of the last Ödül TV claim (24h cooldown). */
  lastRewardTvAt?: number;
  dailyStreak: number;
  noAdsOwned: boolean;
  starterPackOwned: boolean;
  battlePassPremium: boolean;
  battlePassFreeClaimed: number[];
  battlePassPremClaimed: number[];
  /** 7-day login calendar: days claimed in the current cycle (0..7) and the last claim date (YYYY-MM-DD). */
  loginCalendarDay?: number;
  loginCalendarLastDate?: string;
  /** Achievement ids whose reward has been claimed. */
  achievementsClaimed?: string[];
  /** Lifetime counters for the statistics screen. */
  runsPlayed?: number;
  chaptersCleared?: number;
  lang: Lang;
  soundEnabled: boolean;
  /** 0..1 sliders in settings */
  sfxVolume?: number;
  musicVolume?: number;
  /** First-time tutorial: steps already shown, or true when finished/skipped */
  tutorialSeen?: string[];
  tutorialDone?: boolean;
  /** Cosmetic ball skin id */
  ballSkin?: string;
  ownedBallSkins?: string[];
  /** Mailbox: claimed mail ids */
  mailClaimed?: string[];
  /** Patch notes: last version the player saw */
  seenPatch?: string;
  /** Extra modes */
  endlessBest?: number;
  rushDay?: string;
  rushBest?: number;
  rushRunsToday?: number;
  arenaTrophies?: number;
  arenaDay?: string;
  arenaPlays?: number;
  /** Kule (tower): weekly progress */
  towerWeek?: string;
  towerCheckpoint?: number;
  towerBest?: number;
  towerAllBest?: number;
  /** Dünya Boss'u (world boss) */
  wbWeek?: string;
  wbDay?: string;
  wbPlays?: number;
  wbDamage?: number;
  wbLayers?: number;
  wbBestHit?: number;
  wbClaimed?: number[];
  /** Ascension tier per hero (0..5) */
  ascension?: Partial<Record<HeroId, number>>;
  /** S-Stones for S-Gear imbuing */
  sStones?: number;
  /** Accessibility: screen-shake strength 0..1 (default 0.8) and photosensitivity-safe flashes */
  shakeStrength?: number;
  reduceFlash?: boolean;
  hapticsEnabled: boolean;
}

export interface SkillCardDef {
  id: string;
  icon: IconName;
  rarity: Rarity;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
  baseCost: number;
  /** Optional class filter: 'melee' = Yakıncı Özel, 'ranged' = Menzilli Özel */
  classOnly?: 'melee' | 'ranged';
  /** Optional hero filter: only offered when playing this specific hero! */
  heroOnly?: HeroId;
}

export interface ShopOffer {
  offerId: number;
  def: SkillCardDef;
  cost: number;
  bought: boolean;
}

export interface RunBuild {
  extraShots: number;
  atkMult: number;
  armorPct: number;
  critChance: number;
  critMult: number;
  lifestealPct: number;
  ricochetCount: number;
  headshotChance: number;
  freezeChance: number;
  dodgeChance: number;
  thornsPct: number;
  burnDamagePct: number;
  goldBonusPct: number;
  gateBoost: number;
  ballsOnHit: number;
  bonusCupBalls: number;
  cardsBought: number;
  /** Hero-exclusive skill mechanics (bought in-run, all start at 0) */
  sk: HeroSkillStats;
}

export interface HeroSkillStats {
  waveVolley: number; // woodie: wave start arrow rain (% atk to all)
  critEvery: number; // woodie: every Nth attack is a crit (0 = off)
  ramp: number; // barbarian: +% dmg per attack in this wave
  cheatDeath: number; // barbarian: revives left
  waveShield: number; // knight: shield = % max HP each wave
  bossDmg: number; // knight: +% vs bosses
  execute: number; // rogue: kill non-boss below % hp
  critDodge: number; // rogue: after a crit, dodge next hit (stacks = charges)
  frozenBonus: number; // mage: +% dmg vs frozen
  splash: number; // mage: % dmg to all other enemies
  critHeal: number; // heroine: crit heals % max hp
  counter: number; // heroine: chance to strike back when hit
  pctMaxHp: number; // dark knight: +% of target max hp per hit
  armorStack: number; // dark knight: +armor each time hit (per wave)
  rage: number; // werewolf: +% dmg below 50% hp
  killChain: number; // werewolf: extra attack on kill (per turn cap)
  healOnKill: number; // reaper: % max hp per kill
  superOnKill: number; // reaper: super energy per kill
  contagion: number; // toad: burn stacks spread on death
  stick: number; // toad: chance attacker gets stuck (skips turn)
  opener: number; // nightmare: first attack each wave +%
  dodgeEmpower: number; // nightmare: after dodge next attack +%
  mark: number; // dancer: hit enemies take +% dmg
  perfectGold: number; // dancer: gold per perfect strike
  superGain: number; // sorcerer: super energy +%
  weaken: number; // sorcerer: each hit lowers enemy atk %
  waveHeal: number; // witch: heal % max hp each wave
  burnBonus: number; // witch: +% dmg vs burning
}

export interface CombatEnemy {
  id: number;
  kind: EnemyKind;
  /** Bestiary species (look, name, trait); undefined for bosses */
  speciesId?: string;
  isBoss: boolean;
  nameTr: string;
  nameEn: string;
  x: number;
  homeX: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  scale: number;
  ranged: boolean;
  frozen: boolean;
  burning: number; // burn stacks
  hitFlash: number;
  attackAnim: number;
  walkPhase: number;
  dead: boolean;
  /** Hero skill marks (dancer) */
  marked?: boolean;
  /** Toad skill: skips its next turn */
  stuck?: boolean;
  /** Sorcerer skill: times its attack was weakened */
  weakened?: number;
  deathAlpha: number;
  /** Shield-trait enemies block the first hit (false once broken) */
  shieldUp?: boolean;
  /** Status effects (bleed/poison/chill/stun/blind/root) — see status.ts */
  st?: import('./status').EnemyStatus;
  /** Enemy behaviour tags rolled per chapter (see modifiers.ts) */
  bh?: import('./modifiers').Behaviour[];
  /** Reinforcement still marching into position */
  entering?: boolean;
  /** Arena: this foe is a rival champion drawn as a hero */
  rivalHero?: HeroId;
  /** Avenge stacks (+20% atk each) */
  enraged?: number;
  /** Ice Dragon: seconds since it started waking */
  wakeT?: number;
  /** World boss: health layers broken so far (undefined for every other foe) */
  wbLayers?: number;
  /** World boss: turns taken (it grows stronger every turn) */
  wbTurns?: number;
}

export interface Projectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetId: number;
  damage: number;
  isCrit: boolean;
  fromEnemy: boolean;
  kind: 'arrow' | 'axe' | 'dagger' | 'bolt' | 'enemy_bolt' | 'icicle';
  bouncesLeft: number;
  hitIds: Set<number>;
}

export interface DroppedBall {
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  phase: 'bounce' | 'magnet';
  timer: number;
  ballType: 'white' | 'gold' | 'gem';
}

export interface PlinkoPeg {
  x: number;
  y: number;
  r: number;
  hitGlow: number;
  isBumper?: boolean; // High-bounce pinball bumper!
}

export interface BoardRamp {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  // Optional animated seesaw/rocking wooden lever around its center pivot!
  pivotX?: number;
  pivotY?: number;
  halfLen?: number;
  baseAngle?: number;
  swingAmp?: number;
  swingSpeed?: number;
  phase?: number;
}

export interface PlinkoSpinner {
  x: number;
  y: number;
  radius: number; // half-length of each blade
  angle: number;
  speed: number; // rad/s
}

export interface CupInsideBall {
  ox: number; // local offset from cup center
  oy: number;
  vx: number;
  vy: number;
  r: number;
  ballType: 'white' | 'gold' | 'gem';
}

export interface MultiplierGate {
  id: number;
  /** Gates sharing a row are mutually exclusive: a ball takes only one of them. */
  row?: number;
  x: number;
  y: number;
  width: number;
  height: number;
  op: 'mul' | 'add';
  value: number;
  moveSpeed: number;
  minX: number;
  maxX: number;
  color: string;
  flash: number;
  isMystery?: boolean;
  revealed?: boolean;
}

export interface PourBall {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  weight: number;
  passedGates: Set<number>;
  ballType: 'white' | 'gold' | 'gem';
  stuckTime?: number;
  age?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  /** dot (default) · spark = additive streak along velocity · ring = expanding shockwave · dust = soft puff */
  kind?: 'dot' | 'spark' | 'ring' | 'dust';
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
  /** sideways drift so stacked hits fan out */
  vx?: number;
}

export interface PourTreasure {
  id: number;
  x: number;
  y: number;
  baseX: number;
  r: number;
  hp: number;
  maxHp: number;
  kind: 'chest' | 'crystal';
  hitGlow: number;
  driftPhase: number;
  broken: boolean;
}

export type SlashTargetKind = 'chest' | 'gold_bag' | 'gem' | 'jackpot' | 'bomb';

export interface SlashTarget {
  id: number;
  kind: SlashTargetKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vRot: number;
  sliced: boolean;
}

export interface SlicedHalf {
  kind: SlashTargetKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  side: -1 | 1;
  r: number;
  life: number;
  maxLife: number;
}

export interface SlashPoint {
  x: number;
  y: number;
  life: number;
}

export type TowerBlockKind = 'loot' | 'stone' | 'gold' | 'gem' | 'tnt';

export interface TowerBlock {
  id: number;
  kind: TowerBlockKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  awake: boolean;
  scored: boolean;
  destroyed: boolean;
  hitFlash: number;
}

export interface CannonShot {
  id: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  t: number;
  duration: number;
  x: number;
  y: number;
  scale: number;
}

export interface HudSnapshot {
  subWave?: number;
  subWaveTotal?: number;
  doubleWaves?: number[];
  gameMode?: GameMode;
  /** Tower floor / world-boss damage line for the wave pill */
  modeLabel?: string;
  waveKind?: 'normal' | 'mini' | 'boss';
  phase: GamePhase;
  introBeat: number;
  chapter: number;
  bestChapter: number;
  stage: number;
  maxStages: number;
  gold: number;
  gems: number;
  heroId: HeroId;
  heroHp: number;
  heroMaxHp: number;
  heroAtk: number;
  heroArmorPct: number;
  build: RunBuild;
  pickedSkills: Record<string, number>;
  cupBalls: number;
  pourRemaining: number;
  pourCollected: number;
  pourGoldCollected: number;
  pourGemsCollected: number;
  pourStarted: boolean;
  pourLayoutNameTr: string;
  pourLayoutNameEn: string;
  shopOffers: ShopOffer[];
  rerollCost: number;
  /** Show the rewarded "get all 3" button this shop */
  getAllOffered?: boolean;
  speedMultiplier: 1 | 2 | 3;
  combatTurn: 'hero' | 'enemy';
  waitingForStrike: boolean;
  /** Super ability charge 0..100 */
  superEnergy: number;
  autoBattle: boolean;
  claimableQuests: number;
  boss: { nameTr: string; nameEn: string; hp: number; maxHp: number } | null;
  runSummary: {
    goldEarned: number;
    gemsEarned: number;
    cleared: boolean;
    canRevive: boolean;
    revivesLeft?: number;
    heroCardWon?: { cardId: string; newLevel: number } | null;
    gearDropWon?: { slot: GearSlot; rarity: Rarity; autoUpgraded: boolean } | null;
  } | null;
  lang: Lang;
}

export const STAGE_W = 440;
export const STAGE_H = 760;
export const SURFACE_BOTTOM_Y = 374;
export const GROUND_Y = 304;
export const HERO_HOME_X = 96;
export const CUP_ICON_X = 48;
export const CUP_ICON_Y = 44;
export const STAGES_PER_CHAPTER = 10;

export interface ModeResult {
  mode: GameMode;
  win: boolean;
  score: number;
  gold: number;
  gems: number;
  stones: number;
  trophies: number;
  record: boolean;
}
