import { rollUnique } from './uniques';
import type { IconName } from '../ui/icons';
import type {
  GearItem,
  GearRune,
  GearRuneStat,
  GearSlot,
  HeroCardDef,
  HeroDef,
  HeroId,
  Lang,
  OwnedGearItem,
  QuestId,
  Rarity,
  SaveData,
  SkillCardDef,
  TalentId,
} from './types';

export const HEROES: Record<HeroId, HeroDef> = {
  woodie: {
    id: 'woodie',
    nameTr: 'Gölge Avcı',
    nameEn: 'Blind Huntress',
    roleTr: 'Kör Avcı • Dengeli Başlangıç',
    roleEn: 'Blind Huntress • Balanced Starter',
    passiveTr: 'Pasif: Her kupa dökümünde +3 ekstra Top ve isabetli seri saldırılar!',
    passiveEn: 'Passive: Starts with +3 bonus Cup Balls every drop and crisp attacks!',
    accentColor: '#22C55E',
    baseHp: 220,
    baseAtk: 26,
    unlockGems: 0,
    ranged: true,
  },
  barbarian: {
    id: 'barbarian',
    nameTr: 'Kızıl Barbar',
    nameEn: 'Shadow Berserker',
    roleTr: 'Kızıl Gölge Savaşçı • Yüksek Can & Zırh',
    roleEn: 'Crimson Shadow Warrior • High HP & Tank',
    passiveTr: 'Pasif: +%18 Zırh ve %25 Dikenli Zırh yansıtması ile tam tank!',
    passiveEn: 'Passive: +18% Armor and 25% Thorns damage reflection!',
    accentColor: '#EF4444',
    baseHp: 315,
    baseAtk: 30,
    unlockGems: 80,
    ranged: false,
  },
  knight: {
    id: 'knight',
    nameTr: 'Şövalye',
    nameEn: 'Knight',
    roleTr: 'Kılıç & Kalkan • Yenilenme',
    roleEn: 'Sword & Shield • Sustain Tank',
    passiveTr: 'Pasif: +%14 Can Çalma ve +%14 Zırh ile uzun bölümlerde ölmez!',
    passiveEn: 'Passive: Built-in 14% Lifesteal and +14% Armor!',
    accentColor: '#3B82F6',
    baseHp: 295,
    baseAtk: 28,
    unlockGems: 140,
    ranged: false,
  },
  rogue: {
    id: 'rogue',
    nameTr: 'Shadeflit',
    nameEn: 'Shadeflit',
    roleTr: 'Gölge Haydut • Kritik & Kaçınma',
    roleEn: 'Shadow Assassin • Crit & Dodge',
    passiveTr: 'Pasif: +1 Atış, +%22 Kritik, +%12 Kaçınma ve %6 Tek Atma!',
    passiveEn: 'Passive: +1 Shot, +22% Crit, +12% Dodge, and 6% Headshot!',
    accentColor: '#A855F7',
    baseHp: 220,
    baseAtk: 33,
    unlockGems: 210,
    ranged: true,
  },
  mage: {
    id: 'mage',
    nameTr: 'Hallokin',
    nameEn: 'Hallokin',
    roleTr: 'Gölge Büyücüsü • Dondurma & Sekme',
    roleEn: 'Shadow Spirit • Freeze & Ricochet',
    passiveTr: 'Pasif: %25 Dondurma, +1 Sekme ve vuruşta +1 ekstra Top!',
    passiveEn: 'Passive: 25% Freeze, +1 Ricochet bounce, and +1 Ball on hit!',
    accentColor: '#F97316',
    baseHp: 240,
    baseAtk: 35,
    unlockGems: 280,
    ranged: true,
  },
  heroine: {
    id: 'heroine',
    nameTr: 'Kızıl Avcı',
    nameEn: 'Crimson Heroine',
    roleTr: 'Gotik Savaşçı • Hızlı Sekme & Can Çalma',
    roleEn: 'Gothic Hunter • Fast Ricochet & Lifesteal',
    passiveTr: 'Pasif: +1 Sekme, +%18 Kritik ve +%15 Can Çalma ile kesintisiz saldırı!',
    passiveEn: 'Passive: +1 Ricochet, +18% Crit, and +15% Lifesteal!',
    accentColor: '#E11D48',
    baseHp: 255,
    baseAtk: 36,
    unlockGems: 320,
    ranged: true,
  },
  dark_knight: {
    id: 'dark_knight',
    nameTr: 'Kara Şövalye',
    nameEn: 'Terrible Knight',
    roleTr: 'Altın Kılıçlı Tank • Zırh & Alev',
    roleEn: 'Golden-Blade Juggernaut • Armor & Burn',
    passiveTr: 'Pasif: +%22 Zırh ve her vuruşta +%35 Yanma hasarı!',
    passiveEn: 'Passive: +22% Armor and +35% Burn damage on every strike!',
    accentColor: '#F59E0B',
    baseHp: 345,
    baseAtk: 34,
    unlockGems: 380,
    ranged: false,
  },
  werewolf: {
    id: 'werewolf',
    nameTr: 'Gölge Kurt',
    nameEn: 'Night Werewolf',
    roleTr: 'Vahşi Pençe • Çift Saldırı & Can Çalma',
    roleEn: 'Feral Beast • Multi-Strike & Lifesteal',
    passiveTr: 'Pasif: +1 Ekstra Saldırı, +%18 Kritik ve +%18 Can Çalma!',
    passiveEn: 'Passive: +1 Extra Strike, +18% Crit, and +18% Lifesteal!',
    accentColor: '#94A3B8',
    baseHp: 290,
    baseAtk: 38,
    unlockGems: 450,
    ranged: false,
  },
  reaper: {
    id: 'reaper',
    nameTr: 'Ölüm Meleği',
    nameEn: 'Grim Reaper',
    roleTr: 'Ruh Fenerli Avcı • Can Çalma & Tek Atma',
    roleEn: 'Soul-Lantern Hunter • Lifesteal & Execute',
    passiveTr: 'Pasif: +%20 Can Çalma, +%10 Tek Atma ve +%15 Kritik!',
    passiveEn: 'Passive: +20% Lifesteal, +10% Headshot and +15% Crit!',
    accentColor: '#DC2626',
    baseHp: 265,
    baseAtk: 40,
    unlockGems: 520,
    ranged: true,
  },
  toad: {
    id: 'toad',
    nameTr: 'Zehir Kurbağası',
    nameEn: 'Venom Toad',
    roleTr: 'Bataklık Devi • Zehir & Dayanıklılık',
    roleEn: 'Swamp Brute • Poison & Bulk',
    passiveTr: 'Pasif: +%45 Zehir (Yanma) hasarı, +%15 Zırh ve +%20 Diken yansıtma!',
    passiveEn: 'Passive: +45% Poison (Burn) damage, +15% Armor and +20% Thorns!',
    accentColor: '#65A30D',
    baseHp: 380,
    baseAtk: 33,
    unlockGems: 600,
    ranged: false,
  },
  nightmare: {
    id: 'nightmare',
    nameTr: 'Kabus Atı',
    nameEn: 'Nightmare Steed',
    roleTr: 'Hayalet Süvari • Çifte Hücum & Kaçınma',
    roleEn: 'Phantom Charger • Double Charge & Dodge',
    passiveTr: 'Pasif: +1 Ekstra Hücum, +%18 Kaçınma ve +%12 Zırh!',
    passiveEn: 'Passive: +1 Extra Charge, +18% Dodge and +12% Armor!',
    accentColor: '#0EA5E9',
    baseHp: 330,
    baseAtk: 41,
    unlockGems: 700,
    ranged: false,
  },
  dancer: {
    id: 'dancer',
    nameTr: 'Rüzgar Dansçısı',
    nameEn: 'Wind Dancer',
    roleTr: 'Rüzgar Büyücüsü • Dondurma & Sekme & Altın',
    roleEn: 'Wind Mage • Freeze, Ricochet & Gold',
    passiveTr: 'Pasif: %20 Dondurma, +2 Sekme, +%15 Kaçınma ve +%15 Altın!',
    passiveEn: 'Passive: 20% Freeze, +2 Ricochet, +15% Dodge and +15% Gold!',
    accentColor: '#EAB308',
    baseHp: 250,
    baseAtk: 39,
    unlockGems: 800,
    ranged: true,
  },
  sorcerer: {
    id: 'sorcerer',
    nameTr: 'Mor Büyücü',
    nameEn: 'Arcane Sorcerer',
    roleTr: 'Gizem Büyücüsü • Kritik & Delici Büyü',
    roleEn: 'Arcane Mage • Crit & Piercing Spells',
    passiveTr: 'Pasif: +%20 Kritik, +%10 Kafa Vuruşu ve her vuruşta +1 Top!',
    passiveEn: 'Passive: +20% Crit, +10% Headshot and +1 Ball on Hit!',
    accentColor: '#A855F7',
    baseHp: 240,
    baseAtk: 42,
    unlockGems: 900,
    ranged: true,
  },
  witch: {
    id: 'witch',
    nameTr: 'Ateş Cadısı',
    nameEn: 'Fire Witch',
    roleTr: 'Alev Cadısı • Yakma & Can Çalma',
    roleEn: 'Flame Witch • Burn & Lifesteal',
    passiveTr: 'Pasif: +%45 Yanma Hasarı, +%15 Can Çalma ve +1 Sekme!',
    passiveEn: 'Passive: +45% Burn Damage, +15% Lifesteal and +1 Ricochet!',
    accentColor: '#F97316',
    baseHp: 260,
    baseAtk: 40,
    unlockGems: 1000,
    ranged: true,
  },
};

export const HERO_LIST: HeroDef[] = Object.values(HEROES);

export const CHAPTERS_PER_SEASON = 15;

export interface SeasonDef {
  season: number;
  nameTr: string;
  nameEn: string;
  subBossTr: string;
  subBossEn: string;
  finalBossTr: string;
  finalBossEn: string;
  tint: string;
}

export const SEASONS: SeasonDef[] = [
  {
    season: 1,
    nameTr: 'Yeşil Orman',
    nameEn: 'Greenwood Trail',
    subBossTr: 'Orman Muhafızı',
    subBossEn: 'Forest Guardian',
    finalBossTr: 'Karanlık Golem',
    finalBossEn: 'Dark Golem',
    tint: 'none',
  },
  {
    season: 2,
    nameTr: 'Buzul Vadi',
    nameEn: 'Frostpeak Pass',
    subBossTr: 'Buzul Devi',
    subBossEn: 'Frost Giant',
    finalBossTr: 'Buzul Kralı',
    finalBossEn: 'Frost King',
    tint: 'rgba(186,230,253,0.22)',
  },
  {
    season: 3,
    nameTr: 'Cehennem Çukuru',
    nameEn: 'Inferno Abyss',
    subBossTr: 'Lav Şövalyesi',
    subBossEn: 'Lava Warlord',
    finalBossTr: 'Alev Lordu',
    finalBossEn: 'Inferno Lord',
    tint: 'rgba(220,38,38,0.28)',
  },
  {
    season: 4,
    nameTr: 'Karanlık Zindan',
    nameEn: 'Shadow Crypt',
    subBossTr: 'Zindan Gardiyanı',
    subBossEn: 'Crypt Warden',
    finalBossTr: 'Kemik Lordu',
    finalBossEn: 'Bone Overlord',
    tint: 'rgba(49,46,129,0.34)',
  },
  {
    season: 5,
    nameTr: 'Ejderha Zirvesi',
    nameEn: 'Dragon Spire',
    subBossTr: 'Ejder Muhafızı',
    subBossEn: 'Dragon Sentinel',
    finalBossTr: 'Kızıl Ejder',
    finalBossEn: 'Crimson Wyrm',
    tint: 'rgba(190,18,60,0.28)',
  },
  {
    season: 6,
    nameTr: 'Sisli Orman',
    nameEn: 'Mistwood Hollow',
    subBossTr: 'Sis Kurdu',
    subBossEn: 'Mist Wolf',
    finalBossTr: 'Sis Canavarı',
    finalBossEn: 'Mist Behemoth',
    tint: 'rgba(148,163,184,0.26)',
  },
  {
    season: 7,
    nameTr: 'Batık Deniz',
    nameEn: 'Sunken Sea',
    subBossTr: 'Mercan Muhafızı',
    subBossEn: 'Coral Warden',
    finalBossTr: 'Cevuto',
    finalBossEn: 'Cevuto',
    tint: 'rgba(14,116,144,0.3)',
  },
  {
    season: 8,
    nameTr: 'Kavurucu Çöl',
    nameEn: 'Scorching Desert',
    subBossTr: 'Kum Titanı',
    subBossEn: 'Sand Titan',
    finalBossTr: 'Altın Sfenks',
    finalBossEn: 'Golden Sphinx',
    tint: 'rgba(251,191,36,0.16)',
  },
];

export interface ChapterDef {
  id: number; // Global 1..75
  season: number; // 1..5
  seasonChapter: number; // 1..15
  isSeasonFinal: boolean;
  nameTr: string;
  nameEn: string;
  bossTr: string;
  bossEn: string;
  tint: string;
}

export function getSeasonBiome(chapter: number): {
  season: number;
  seasonChapter: number;
  isSeasonFinal: boolean;
  biomeIndex: number;
} {
  const safe = Math.max(1, Math.floor(chapter));
  const seasonIdx = Math.min(SEASONS.length - 1, Math.floor((safe - 1) / CHAPTERS_PER_SEASON));
  const seasonChapter = ((safe - 1) % CHAPTERS_PER_SEASON) + 1;
  return {
    season: seasonIdx + 1,
    seasonChapter,
    isSeasonFinal: seasonChapter === CHAPTERS_PER_SEASON,
    // Legacy fallback palettes only exist for the first 5 biomes; reuse the closest one.
    biomeIndex: seasonIdx < 5 ? seasonIdx : seasonIdx === 5 ? 0 : seasonIdx === 7 ? 2 : 1,
  };
}

export const CHAPTERS: ChapterDef[] = SEASONS.flatMap((s) =>
  Array.from({ length: CHAPTERS_PER_SEASON }, (_, idx) => {
    const seasonChapter = idx + 1;
    const isSeasonFinal = seasonChapter === CHAPTERS_PER_SEASON;
    return {
      id: (s.season - 1) * CHAPTERS_PER_SEASON + seasonChapter,
      season: s.season,
      seasonChapter,
      isSeasonFinal,
      nameTr: s.nameTr,
      nameEn: s.nameEn,
      bossTr: isSeasonFinal ? s.finalBossTr : s.subBossTr,
      bossEn: isSeasonFinal ? s.finalBossEn : s.subBossEn,
      tint: s.tint,
    };
  }),
);

export const SKILL_CARDS: SkillCardDef[] = [
  {
    id: 'extra_shot',
    icon: 'multishot',
    rarity: 'epic',
    nameTr: '+1 Ekstra Atış',
    nameEn: '+1 Extra Attack',
    descTr: 'Her turda +1 ekstra saldırı yap!',
    descEn: 'Unleash +1 extra attack every turn!',
    baseCost: 24,
  },
  {
    id: 'armor',
    icon: 'shield',
    rarity: 'rare',
    nameTr: 'Zırh +%24',
    nameEn: 'Armor +24%',
    descTr: 'Düşman hasarını %24 azaltır.',
    descEn: 'Reduces incoming damage by 24%.',
    baseCost: 15,
  },
  {
    id: 'atk_up',
    icon: 'sword',
    rarity: 'common',
    nameTr: 'Hasar +%40',
    nameEn: 'Attack +40%',
    descTr: 'Tüm saldırıların hasarı +%40 artar.',
    descEn: 'Increases all attack damage by +40%.',
    baseCost: 14,
  },
  {
    id: 'hp_heal',
    icon: 'heart',
    rarity: 'common',
    nameTr: 'Can +%35',
    nameEn: 'Max HP +35%',
    descTr: 'Maks. Can artar ve %45 iyileşirsin!',
    descEn: 'Boosts Max HP and heals 45% HP!',
    baseCost: 14,
  },
  {
    id: 'lifesteal',
    icon: 'lifesteal',
    rarity: 'rare',
    nameTr: 'Can Çalma',
    nameEn: 'Lifesteal',
    descTr: 'Verdiğin hasarın %12’si can olur.',
    descEn: 'Heal for 12% of damage dealt.',
    baseCost: 19,
  },
  {
    id: 'ricochet',
    icon: 'ricochet',
    rarity: 'epic',
    nameTr: 'Sekme +1',
    nameEn: 'Ricochet +1',
    descTr: 'Atışlar başka bir düşmana seker!',
    descEn: 'Shots bounce to +1 extra enemy!',
    baseCost: 22,
  },
  {
    id: 'headshot',
    icon: 'headshot',
    rarity: 'legendary',
    nameTr: 'Tek Atma %7',
    nameEn: 'Headshot 7%',
    descTr: 'Normal düşmanlara %7 şansla TEK ATAR!',
    descEn: '7% chance to INSTANT-KILL foes!',
    baseCost: 28,
  },
  {
    id: 'balls_on_hit',
    icon: 'ballsOnHit',
    rarity: 'epic',
    nameTr: 'Vuruşta +2 Top',
    nameEn: '+2 Balls/Hit',
    descTr: 'Her isabette kupaya +2 top düşer!',
    descEn: 'Every hit drops +2 bonus balls!',
    baseCost: 20,
  },
  {
    id: 'bonus_cup',
    icon: 'bonusCup',
    rarity: 'common',
    nameTr: '+5 Kupa Topu',
    nameEn: '+5 Cup Balls',
    descTr: 'Her dökümde +5 ekstra topla başla.',
    descEn: 'Start every drop with +5 extra balls.',
    baseCost: 12,
  },
  {
    id: 'crit',
    icon: 'crit',
    rarity: 'rare',
    nameTr: 'Kritik +%20',
    nameEn: 'Crit +20%',
    descTr: '+%20 Kritik şansı ve +0.5× hasar.',
    descEn: '+20% Crit chance and +0.5× dmg.',
    baseCost: 18,
  },
  {
    id: 'true_dmg',
    icon: 'crit',
    rarity: 'epic',
    nameTr: 'Gerçek Hasar',
    nameEn: 'True Damage',
    descTr: 'Her vuruşun %15’i zırh ve kalkanı yok sayan gerçek hasar olarak eklenir.',
    descEn: 'Every hit adds 15% as true damage that ignores armour and shields.',
    baseCost: 20,
  },
  {
    id: 'anti_heal',
    icon: 'burn',
    rarity: 'rare',
    nameTr: 'Kesik Yara',
    nameEn: 'Grievous Wounds',
    descTr: 'Düşmanlar %50 daha az iyileşir: can çalma, yenilenme ve şifacılar zayıflar.',
    descEn: 'Foes heal 50% less: lifesteal, regeneration and healers are weakened.',
    baseCost: 15,
  },
  {
    id: 'haste',
    icon: 'multishot',
    rarity: 'rare',
    nameTr: 'Çevik Eller',
    nameEn: 'Quick Hands',
    descTr: 'Savaş %25 hızlanır ve her tur %25 şansla +1 atış.',
    descEn: 'Battles run 25% faster and each turn has a 25% chance for +1 shot.',
    baseCost: 16,
  },
  {
    id: 'st_bleed',
    icon: 'crit',
    rarity: 'rare',
    nameTr: 'Derin Kesik',
    nameEn: 'Deep Cut',
    descTr: 'Her vuruş +1 Kanama yükü. Eşik dolunca düşman ×1.75 hasar alır!',
    descEn: 'Every hit +1 Bleed stack. At the threshold foes take ×1.75 damage!',
    baseCost: 16,
  },
  {
    id: 'st_poison',
    icon: 'burn',
    rarity: 'rare',
    nameTr: 'Zehirli Uç',
    nameEn: 'Venom Tip',
    descTr: 'Her vuruş +1 Zehir; zehir her tur hasar verir. Zehir hasarı +%25.',
    descEn: 'Every hit +1 Poison that ticks every turn. Poison damage +25%.',
    baseCost: 16,
  },
  {
    id: 'st_chill',
    icon: 'freeze',
    rarity: 'rare',
    nameTr: 'Buz Çekirdeği',
    nameEn: 'Frost Core',
    descTr: 'Vuruşlar Soğuk barını +20 doldurur; dolunca düşman donar.',
    descEn: 'Hits fill the Chill bar by +20; when full the foe freezes.',
    baseCost: 17,
  },
  {
    id: 'st_stun',
    icon: 'headshot',
    rarity: 'epic',
    nameTr: 'Sersemletici Darbe',
    nameEn: 'Concussive Blow',
    descTr: '+%8 sersemletme şansı: düşman bir turunu kaybeder.',
    descEn: '+8% stun chance: the foe loses a turn.',
    baseCost: 22,
  },
  {
    id: 'st_blind',
    icon: 'dodge',
    rarity: 'rare',
    nameTr: 'Kum Serpintisi',
    nameEn: 'Sand Toss',
    descTr: '+%12 Körlük şansı: kör düşman %50 ıska geçer.',
    descEn: '+12% Blind chance: blinded foes miss 50%.',
    baseCost: 15,
  },
  {
    id: 'freeze',
    icon: 'freeze',
    rarity: 'rare',
    nameTr: 'Dondurma',
    nameEn: 'Freeze +22%',
    descTr: 'Düşmanı dondurup turunu iptal eder!',
    descEn: 'Freezes enemies to skip their turn!',
    baseCost: 18,
  },
  {
    id: 'dodge',
    icon: 'dodge',
    rarity: 'rare',
    nameTr: 'Kaçınma +%15',
    nameEn: 'Dodge +15%',
    descTr: 'Düşman saldırılarından %15 sıyrıl!',
    descEn: '15% chance to evade enemy attacks!',
    baseCost: 17,
  },
  {
    id: 'thorns',
    icon: 'thorns',
    rarity: 'rare',
    nameTr: 'Dikenli Zırh',
    nameEn: 'Thorns +45%',
    descTr: 'Sana vuran düşmana hasarın %45’ini yansıt!',
    descEn: 'Reflects 45% of enemy damage back!',
    baseCost: 17,
  },
  {
    id: 'burn',
    icon: 'burn',
    rarity: 'epic',
    nameTr: 'Alev Yakma',
    nameEn: 'Flame Burn',
    descTr: 'Düşmanları yakar — her tur ekstra hasar!',
    descEn: 'Ignites enemies for extra burn damage!',
    baseCost: 20,
  },
  {
    id: 'gold_drop',
    icon: 'goldDrop',
    rarity: 'common',
    nameTr: 'Altın +%50',
    nameEn: 'Gold +50%',
    descTr: 'Düşmanlardan ve altın toplardan +%50 Altın!',
    descEn: '+50% Gold from monsters & Gold Balls!',
    baseCost: 13,
  },
  {
    id: 'gate_boost',
    icon: 'gateBoost',
    rarity: 'legendary',
    nameTr: 'Süper Kapılar',
    nameEn: 'Super Gates +1',
    descTr: 'Plinko çarpan kapılarının hepsi +1 büyür!',
    descEn: 'Upgrades ALL Plinko Multiplier Gates by +1!',
    baseCost: 30,
  },


  // =========================================================================
  // KARAKTERE ÖZEL YETENEKLER — her biri kendine has bir mekanik
  // =========================================================================
  {
    id: 'hero_woodie_rain',
    icon: 'multishot',
    rarity: 'legendary',
    heroOnly: 'woodie',
    nameTr: "Gölge Ok Yağmuru",
    nameEn: "Shadow Arrow Rain",
    descTr: "Her dalga başında oklar yağar: tüm düşmanlara %60 hasar!",
    descEn: "Each wave starts with an arrow rain: 60% damage to all enemies!",
    baseCost: 26,
  },
  {
    id: 'hero_woodie_hawk',
    icon: 'crit',
    rarity: 'epic',
    heroOnly: 'woodie',
    nameTr: "Avcı İçgüdüsü",
    nameEn: "Hunter Instinct",
    descTr: "Her 3. saldırın kesin KRİTİK! (seviye atladıkça daha sık)",
    descEn: "Every 3rd attack is a guaranteed CRIT (more often per level)!",
    baseCost: 20,
  },
  {
    id: 'hero_barb_frenzy',
    icon: 'burn',
    rarity: 'legendary',
    heroOnly: 'barbarian',
    nameTr: "Kızıl Cinnet",
    nameEn: "Crimson Frenzy",
    descTr: "Dalga boyunca her saldırı bir öncekinden +%12 daha sert!",
    descEn: "Each attack in a wave hits +12% harder than the last!",
    baseCost: 24,
  },
  {
    id: 'hero_barb_roar',
    icon: 'heart',
    rarity: 'epic',
    heroOnly: 'barbarian',
    nameTr: "Ölümsüz İrade",
    nameEn: "Undying Will",
    descTr: "Ölümcül darbede ölmezsin: %40 canla ayağa kalkarsın (1 kez).",
    descEn: "Survive a fatal blow once and rise with 40% HP!",
    baseCost: 22,
  },
  {
    id: 'hero_knight_aegis',
    icon: 'shield',
    rarity: 'legendary',
    heroOnly: 'knight',
    nameTr: "Kutsal Kalkan",
    nameEn: "Holy Aegis",
    descTr: "Her dalga başında Maks. Canın %20si kadar kalkan!",
    descEn: "Gain a shield worth 20% Max HP at the start of each wave!",
    baseCost: 24,
  },
  {
    id: 'hero_knight_smite',
    icon: 'sword',
    rarity: 'epic',
    heroOnly: 'knight',
    nameTr: "Adalet Kılıcı",
    nameEn: "Smite",
    descTr: "Bosslara +%50 hasar!",
    descEn: "+50% damage to bosses!",
    baseCost: 20,
  },
  {
    id: 'hero_rogue_assassinate',
    icon: 'headshot',
    rarity: 'legendary',
    heroOnly: 'rogue',
    nameTr: "Gölge İnfazı",
    nameEn: "Shadow Execution",
    descTr: "Canı %12nin altına düşen normal düşmanı anında infaz eder!",
    descEn: "Instantly executes normal enemies dropping below 12% HP!",
    baseCost: 26,
  },
  {
    id: 'hero_rogue_fan',
    icon: 'dodge',
    rarity: 'epic',
    heroOnly: 'rogue',
    nameTr: "Gölge Adımı",
    nameEn: "Shadow Step",
    descTr: "Kritik vurunca, sana gelen sonraki saldırıdan kesin kaçarsın!",
    descEn: "After a crit, you surely dodge the next attack!",
    baseCost: 20,
  },
  {
    id: 'hero_mage_blizzard',
    icon: 'freeze',
    rarity: 'legendary',
    heroOnly: 'mage',
    nameTr: "Buz Kırıcı",
    nameEn: "Ice Shatter",
    descTr: "Donmuş düşmanlara +%60 hasar ve +%10 Dondurma!",
    descEn: "+60% damage to frozen enemies and +10% Freeze!",
    baseCost: 24,
  },
  {
    id: 'hero_mage_supernova',
    icon: 'ricochet',
    rarity: 'epic',
    heroOnly: 'mage',
    nameTr: "Ruh Patlaması",
    nameEn: "Soul Burst",
    descTr: "Her vuruş diğer TÜM düşmanlara %25 hasar sıçratır!",
    descEn: "Every hit splashes 25% damage onto ALL other enemies!",
    baseCost: 22,
  },
  {
    id: 'hero_heroine_crimson',
    icon: 'lifesteal',
    rarity: 'legendary',
    heroOnly: 'heroine',
    nameTr: "Kızıl Gece",
    nameEn: "Crimson Night",
    descTr: "Her kritik vuruş Maks. Canının %6sını iyileştirir!",
    descEn: "Every crit heals 6% of your Max HP!",
    baseCost: 24,
  },
  {
    id: 'hero_heroine_rose',
    icon: 'thorns',
    rarity: 'epic',
    heroOnly: 'heroine',
    nameTr: "Dikenli Gül",
    nameEn: "Thorned Rose",
    descTr: "Sana vuranlara %30 şansla anında karşı saldırı!",
    descEn: "30% chance to instantly counterattack when hit!",
    baseCost: 20,
  },
  {
    id: 'hero_dk_hellblade',
    icon: 'burn',
    rarity: 'legendary',
    heroOnly: 'dark_knight',
    nameTr: "Cehennem Kılıcı",
    nameEn: "Hellblade",
    descTr: "Her vuruş hedefin Maks. Canının %6sı kadar ek hasar!",
    descEn: "Each hit deals bonus damage equal to 6% of the target Max HP!",
    baseCost: 26,
  },
  {
    id: 'hero_dk_fortress',
    icon: 'shield',
    rarity: 'epic',
    heroOnly: 'dark_knight',
    nameTr: "Kara Kale",
    nameEn: "Black Fortress",
    descTr: "Her darbe aldığında dalga boyunca +%5 zırh kazanırsın!",
    descEn: "Gain +5% armor for the wave every time you are hit!",
    baseCost: 20,
  },
  {
    id: 'hero_wolf_frenzy',
    icon: 'lifesteal',
    rarity: 'legendary',
    heroOnly: 'werewolf',
    nameTr: "Kan Öfkesi",
    nameEn: "Blood Rage",
    descTr: "Canın %50nin altındayken +%50 hasar!",
    descEn: "+50% damage while below 50% HP!",
    baseCost: 24,
  },
  {
    id: 'hero_wolf_howl',
    icon: 'multishot',
    rarity: 'epic',
    heroOnly: 'werewolf',
    nameTr: "Av Zinciri",
    nameEn: "Hunt Chain",
    descTr: "Bir düşmanı öldürünce hemen bir saldırı daha!",
    descEn: "Killing an enemy grants an instant extra attack!",
    baseCost: 22,
  },
  {
    id: 'hero_reaper_harvest',
    icon: 'lifesteal',
    rarity: 'legendary',
    heroOnly: 'reaper',
    nameTr: "Ruh Hasadı",
    nameEn: "Soul Harvest",
    descTr: "Her öldürme Maks. Canının %8ini iyileştirir!",
    descEn: "Each kill heals 8% of your Max HP!",
    baseCost: 24,
  },
  {
    id: 'hero_reaper_lantern',
    icon: 'crit',
    rarity: 'epic',
    heroOnly: 'reaper',
    nameTr: "Ruh Feneri",
    nameEn: "Soul Lantern",
    descTr: "Her öldürme Süper enerjisini +25 doldurur!",
    descEn: "Each kill charges +25 Super energy!",
    baseCost: 20,
  },
  {
    id: 'hero_toad_plague',
    icon: 'burn',
    rarity: 'legendary',
    heroOnly: 'toad',
    nameTr: "Veba Dili",
    nameEn: "Plague Tongue",
    descTr: "Vuruşlar zehirler; zehirli düşman ölünce zehir diğerlerine yayılır!",
    descEn: "Hits poison; when a poisoned enemy dies the poison spreads!",
    baseCost: 24,
  },
  {
    id: 'hero_toad_slime',
    icon: 'thorns',
    rarity: 'epic',
    heroOnly: 'toad',
    nameTr: "Yapışkan Deri",
    nameEn: "Sticky Skin",
    descTr: "Sana vuran düşman %35 şansla yapışır ve sırasını kaçırır!",
    descEn: "Attackers have a 35% chance to get stuck and lose their turn!",
    baseCost: 20,
  },
  {
    id: 'hero_nightmare_stampede',
    icon: 'speed',
    rarity: 'legendary',
    heroOnly: 'nightmare',
    nameTr: "Hayalet Hücum",
    nameEn: "Phantom Charge",
    descTr: "Her dalganın İLK saldırısı +%150 hasar!",
    descEn: "The FIRST attack of every wave deals +150% damage!",
    baseCost: 24,
  },
  {
    id: 'hero_nightmare_mist',
    icon: 'dodge',
    rarity: 'epic',
    heroOnly: 'nightmare',
    nameTr: "Kabus Sisi",
    nameEn: "Nightmare Mist",
    descTr: "+%10 Kaçınma; kaçtıktan sonraki saldırın 2 kat vurur!",
    descEn: "+10% Dodge; your attack after a dodge deals double!",
    baseCost: 20,
  },
  {
    id: 'hero_dancer_cyclone',
    icon: 'freeze',
    rarity: 'legendary',
    heroOnly: 'dancer',
    nameTr: "Rüzgar İşareti",
    nameEn: "Wind Mark",
    descTr: "Vurduğun düşman işaretlenir, sonraki vuruşlardan +%25 hasar alır!",
    descEn: "Hit enemies get marked and take +25% from later hits!",
    baseCost: 24,
  },
  {
    id: 'hero_dancer_fortune',
    icon: 'goldDrop',
    rarity: 'epic',
    heroOnly: 'dancer',
    nameTr: "Altın Adımlar",
    nameEn: "Golden Steps",
    descTr: "Her MÜKEMMEL vuruş altın ve +1 top kazandırır!",
    descEn: "Every PERFECT strike earns gold and +1 ball!",
    baseCost: 18,
  },
  {
    id: 'hero_sorc_flow',
    icon: 'powerUp',
    rarity: 'legendary',
    heroOnly: 'sorcerer',
    nameTr: "Arkana Akışı",
    nameEn: "Arcane Flow",
    descTr: "Süper enerjin %50 daha hızlı dolar!",
    descEn: "Your Super charges 50% faster!",
    baseCost: 22,
  },
  {
    id: 'hero_sorc_curse',
    icon: 'skull',
    rarity: 'epic',
    heroOnly: 'sorcerer',
    nameTr: "Zayıflatma Laneti",
    nameEn: "Curse of Weakness",
    descTr: "Her vuruş düşmanın saldırısını %10 düşürür (en fazla 3 kez)!",
    descEn: "Each hit lowers the enemy attack by 10% (up to 3 times)!",
    baseCost: 20,
  },
  {
    id: 'hero_witch_cauldron',
    icon: 'heart',
    rarity: 'legendary',
    heroOnly: 'witch',
    nameTr: "Cadı Kazanı",
    nameEn: "Witch Cauldron",
    descTr: "Her dalga başında Maks. Canının %15ini iyileştirirsin!",
    descEn: "Heal 15% of your Max HP at the start of every wave!",
    baseCost: 22,
  },
  {
    id: 'hero_witch_hex',
    icon: 'burn',
    rarity: 'epic',
    heroOnly: 'witch',
    nameTr: "Kara Büyü",
    nameEn: "Black Hex",
    descTr: "Vuruşlar tutuşturur, yanan düşmanlar +%35 hasar alır!",
    descEn: "Hits ignite, and burning enemies take +35% damage!",
    baseCost: 20,
  },
];

export function getAvailableSkillCardsForHero(heroId: HeroId): SkillCardDef[] {
  const heroDef = HEROES[heroId];
  const heroClass: 'melee' | 'ranged' = heroDef.ranged ? 'ranged' : 'melee';
  return SKILL_CARDS.filter((c) => {
    if (c.heroOnly && c.heroOnly !== heroId) return false;
    if (c.classOnly && c.classOnly !== heroClass) return false;
    return true;
  });
}

export const GEAR_SLOTS: Array<{
  slot: GearSlot;
  icon: 'sword' | 'shield' | 'helm' | 'boots' | 'ring' | 'amulet';
  nameTr: string;
  nameEn: string;
  statType: 'atk' | 'hp' | 'armor' | 'balls';
}> = [
  { slot: 'weapon', icon: 'sword', nameTr: 'Silah', nameEn: 'Weapon', statType: 'atk' },
  { slot: 'armor', icon: 'shield', nameTr: 'Zırh', nameEn: 'Armor', statType: 'hp' },
  { slot: 'helm', icon: 'helm', nameTr: 'Miğfer', nameEn: 'Helmet', statType: 'hp' },
  { slot: 'boots', icon: 'boots', nameTr: 'Çizme', nameEn: 'Boots', statType: 'armor' },
  { slot: 'ring', icon: 'ring', nameTr: 'Yüzük', nameEn: 'Ring', statType: 'atk' },
  { slot: 'amulet', icon: 'amulet', nameTr: 'Tılsım', nameEn: 'Amulet', statType: 'balls' },
];

export const RARITY_ORDER: Rarity[] = ['common', 'rare', 'epic', 'legendary', 'mythic'];

/** Progressive merge count: 2 Sıradan -> Yaygın, 3 Yaygın -> Nadir, 4 Nadir -> Epik, 5 Epik -> Efsanevi */
export function getGearMergeRequiredCount(rarity: Rarity): number {
  switch (rarity) {
    case 'common':
      return 2;
    case 'rare':
      return 3;
    case 'epic':
      return 4;
    case 'legendary':
      return 5;
    default:
      return 0;
  }
}

export const RARITY_META: Record<
  Rarity,
  {
    nameTr: string;
    nameEn: string;
    color: string;
    mult: number;
    enchantGems: number;
    stars: number;
    powerMultLabel: string;
  }
> = {
  common: { nameTr: 'Sıradan', nameEn: 'Common', color: '#64748B', mult: 1.0, enchantGems: 0, stars: 1, powerMultLabel: '1.0x' },
  rare: { nameTr: 'Yaygın', nameEn: 'Uncommon', color: '#22C55E', mult: 1.85, enchantGems: 40, stars: 2, powerMultLabel: '1.85x' },
  epic: { nameTr: 'Nadir', nameEn: 'Rare', color: '#38BDF8', mult: 3.2, enchantGems: 90, stars: 3, powerMultLabel: '3.2x' },
  legendary: { nameTr: 'Epik', nameEn: 'Epic', color: '#A855F7', mult: 5.5, enchantGems: 180, stars: 4, powerMultLabel: '5.5x' },
  mythic: { nameTr: 'Efsanevi', nameEn: 'Legendary', color: '#F59E0B', mult: 9.5, enchantGems: 350, stars: 5, powerMultLabel: '9.5x' },
};

/** Distinct item title per slot & rarity so Lv.1 Sıradan vs Lv.1 Efsanevi have unique RPG identities! */
export const GEAR_TIER_TITLES: Record<GearSlot, Record<Rarity, { tr: string; en: string }>> = {
  weapon: {
    common: { tr: 'Acemi Kılıcı', en: 'Rookie Blade' },
    rare: { tr: 'Orman Kesicisi', en: 'Forest Cutter' },
    epic: { tr: 'Safir Şövalye Kılıcı', en: 'Sapphire Broadsword' },
    legendary: { tr: 'Gölge Rün Kılıcı', en: 'Void Rune Blade' },
    mythic: { tr: 'Güneş Kılıcı Excalibur', en: 'Sun King Excalibur' },
  },
  armor: {
    common: { tr: 'Deri Yelek', en: 'Leather Vest' },
    rare: { tr: 'Zümrüt Muhafız Zırhı', en: 'Emerald Guard Plate' },
    epic: { tr: 'Gökyüzü Çelik Zırhı', en: 'Skyforge Cuirass' },
    legendary: { tr: 'Karanlık Ejder Zırhı', en: 'Voidscale Armor' },
    mythic: { tr: 'İlahi Kraliyet Zırhı', en: 'Divine Royal Aegis' },
  },
  helm: {
    common: { tr: 'Demir Başlık', en: 'Iron Cap' },
    rare: { tr: 'Avcı Boynuzlu Miğfer', en: 'Hunter Horned Helm' },
    epic: { tr: 'Fırtına Şövalye Miğferi', en: 'Storm Knight Helm' },
    legendary: { tr: 'Hiçlik Tacı Miğferi', en: 'Void Crown Greathelm' },
    mythic: { tr: 'Ölümsüz Kral Miğferi', en: 'Immortal Sovereign Helm' },
  },
  boots: {
    common: { tr: 'Yolcu Çizmesi', en: 'Traveler Boots' },
    rare: { tr: 'Rüzgar Kanat Çizme', en: 'Windwing Greaves' },
    epic: { tr: 'Şimşek Adım Çizmesi', en: 'Thunderstep Boots' },
    legendary: { tr: 'Gölge Uçuş Çizmesi', en: 'Shadowflight Greaves' },
    mythic: { tr: 'Valkür Altın Kanat', en: 'Valkyrie Golden Wings' },
  },
  ring: {
    common: { tr: 'Bakır Yüzük', en: 'Copper Band' },
    rare: { tr: 'Yaşam Zümrüt Yüzük', en: 'Emerald Life Signet' },
    epic: { tr: 'Buzul Safir Yüzük', en: 'Frost Sapphire Ring' },
    legendary: { tr: 'Karanlık Yakut Yüzük', en: 'Void Ruby Signet' },
    mythic: { tr: 'Ejderha Kalbi Yüzüğü', en: 'Dragonheart Ring' },
  },
  amulet: {
    common: { tr: 'Taş Madalyon', en: 'Stone Locket' },
    rare: { tr: 'Orman Ruhu Tılsımı', en: 'Sylvan Spirit Amulet' },
    epic: { tr: 'Yıldız Işığı Kolyesi', en: 'Starlight Medallion' },
    legendary: { tr: 'Kaos Rünü Tılsımı', en: 'Chaos Rune Talisman' },
    mythic: { tr: 'Sonsuzluk Tılsımı', en: 'Eternity Sun Relic' },
  },
};

/** Rarity-exclusive passive combat perk unlocked on each gear piece! */
export function getGearRarityPerk(
  slot: GearSlot,
  rarity: Rarity,
  lang: Lang,
): { badge: string; desc: string; critBonus: number; lifestealBonus: number; armorBonus: number; ballsBonus: number } {
  const idx = RARITY_ORDER.indexOf(rarity); // 0..4
  if (idx === 0) {
    return {
      badge: lang === 'tr' ? 'PASİF YOK (SIRADAN)' : 'NO PASSIVE (COMMON)',
      desc: lang === 'tr' ? 'Büyü veya Birleştir ile özel güç aç!' : 'Enchant or Merge to unlock perks!',
      critBonus: 0,
      lifestealBonus: 0,
      armorBonus: 0,
      ballsBonus: 0,
    };
  }
  const tierVal = idx; // 1, 2, 3, 4
  switch (slot) {
    case 'weapon': {
      const crit = [0, 5, 10, 18, 30][tierVal];
      return {
        badge: lang === 'tr' ? `★ +${crit}% KRİTİK ŞANSI` : `★ +${crit}% CRIT CHANCE`,
        desc: lang === 'tr' ? `Saldırılara +%${crit} kritik vuruş ekler` : `Adds +${crit}% critical strike chance`,
        critBonus: crit / 100,
        lifestealBonus: 0,
        armorBonus: 0,
        ballsBonus: 0,
      };
    }
    case 'armor': {
      const arm = [0, 4, 8, 14, 22][tierVal];
      return {
        badge: lang === 'tr' ? `★ +${arm}% HASAR AZALTMA` : `★ +${arm}% DAMAGE REDUCTION`,
        desc: lang === 'tr' ? `Gelen tüm hasarı +%${arm} azaltır` : `Reduces incoming damage by +${arm}%`,
        critBonus: 0,
        lifestealBonus: 0,
        armorBonus: arm / 100,
        ballsBonus: 0,
      };
    }
    case 'helm': {
      const ls = [0, 4, 8, 14, 22][tierVal];
      return {
        badge: lang === 'tr' ? `★ +${ls}% CAN ÇALMA` : `★ +${ls}% LIFESTEAL`,
        desc: lang === 'tr' ? `Her vuruşta hasarın %${ls} kadarı iyileştirir` : `Heals for ${ls}% of damage dealt`,
        critBonus: 0,
        lifestealBonus: ls / 100,
        armorBonus: 0,
        ballsBonus: 0,
      };
    }
    case 'boots': {
      const balls = [0, 2, 4, 7, 12][tierVal];
      return {
        badge: lang === 'tr' ? `★ +${balls} KUPA TOPU` : `★ +${balls} CUP BALLS`,
        desc: lang === 'tr' ? `Her dökümde +${balls} ekstra top verir` : `Grants +${balls} bonus balls per drop`,
        critBonus: 0,
        lifestealBonus: 0,
        armorBonus: 0,
        ballsBonus: balls,
      };
    }
    case 'ring': {
      const ls = [0, 3, 7, 12, 20][tierVal];
      const crit = [0, 3, 6, 10, 16][tierVal];
      return {
        badge: lang === 'tr' ? `★ +${crit}% KRİT & +${ls}% CAN ÇALMA` : `★ +${crit}% CRIT & +${ls}% LIFESTEAL`,
        desc: lang === 'tr' ? `Kritik ve Can Çalma gücü verir` : `Grants both Crit and Lifesteal`,
        critBonus: crit / 100,
        lifestealBonus: ls / 100,
        armorBonus: 0,
        ballsBonus: 0,
      };
    }
    case 'amulet': {
      const crit = [0, 4, 8, 14, 24][tierVal];
      const balls = [0, 1, 3, 5, 9][tierVal];
      return {
        badge: lang === 'tr' ? `★ +${balls} TOP & +${crit}% KRİTİK` : `★ +${balls} BALLS & +${crit}% CRIT`,
        desc: lang === 'tr' ? `Ekstra kupa topu ve kritik şansı` : `Bonus cup balls and critical chance`,
        critBonus: crit / 100,
        lifestealBonus: 0,
        armorBonus: 0,
        ballsBonus: balls,
      };
    }
  }
}

export const TALENT_DEFS: Array<{
  id: TalentId;
  icon: IconName;
  nameTr: string;
  nameEn: string;
  descTr: (lv: number) => string;
  descEn: (lv: number) => string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
}> = [
  {
    id: 'atk',
    icon: 'sword',
    nameTr: 'Güç Ustalığı',
    nameEn: 'Power Mastery',
    descTr: (lv) => `Kalıcı +${lv * 6} Saldırı Gücü`,
    descEn: (lv) => `Permanent +${lv * 6} Attack Power`,
    maxLevel: 15,
    baseCost: 40,
    costStep: 35,
  },
  {
    id: 'hp',
    icon: 'heart',
    nameTr: 'Canlılık',
    nameEn: 'Vitality',
    descTr: (lv) => `Kalıcı +${lv * 30} Maksimum Can`,
    descEn: (lv) => `Permanent +${lv * 30} Max HP`,
    maxLevel: 15,
    baseCost: 35,
    costStep: 30,
  },
  {
    id: 'armor',
    icon: 'shield',
    nameTr: 'Demir Deri',
    nameEn: 'Iron Skin',
    descTr: (lv) => `Kalıcı +%${lv * 3} Zırh`,
    descEn: (lv) => `Permanent +${lv * 3}% Armor`,
    maxLevel: 10,
    baseCost: 45,
    costStep: 40,
  },
  {
    id: 'startBalls',
    icon: 'bonusCup',
    nameTr: 'Büyük Kupa',
    nameEn: 'Bigger Cup',
    descTr: (lv) => `Her dökümde +${lv * 2} Başlangıç Topu`,
    descEn: (lv) => `+${lv * 2} Starting Cup Balls every drop`,
    maxLevel: 10,
    baseCost: 50,
    costStep: 45,
  },
  {
    id: 'goldGain',
    icon: 'goldDrop',
    nameTr: 'Hazine Avı',
    nameEn: 'Gold Hunter',
    descTr: (lv) => `Kalıcı +%${lv * 12} Altın Kazancı`,
    descEn: (lv) => `Permanent +${lv * 12}% Gold Gain`,
    maxLevel: 10,
    baseCost: 40,
    costStep: 35,
  },
  {
    id: 'crit',
    icon: 'crit',
    nameTr: 'Keskin Göz',
    nameEn: 'Keen Eye',
    descTr: (lv) => `Kalıcı +%${lv * 3} Kritik Şansı`,
    descEn: (lv) => `Permanent +${lv * 3}% Crit Chance`,
    maxLevel: 10,
    baseCost: 50,
    costStep: 40,
  },
];

export const QUEST_DEFS: Array<{
  id: QuestId;
  icon: IconName;
  nameTr: string;
  nameEn: string;
  targets: number[];
  gemRewards: number[];
}> = [
  { id: 'kills', icon: 'skull', nameTr: 'Canavar Avcısı', nameEn: 'Monster Slayer', targets: [10, 35, 90, 220, 500], gemRewards: [20, 35, 55, 85, 130] },
  { id: 'balls', icon: 'ball', nameTr: 'Top Yağmuru', nameEn: 'Ball Cascade', targets: [150, 500, 1500, 4000, 10000], gemRewards: [25, 40, 65, 95, 150] },
  { id: 'cards', icon: 'talent', nameTr: 'Beceri Ustası', nameEn: 'Perk Collector', targets: [3, 12, 30, 75, 160], gemRewards: [20, 35, 55, 85, 130] },
  { id: 'bosses', icon: 'crown', nameTr: 'Boss Katili', nameEn: 'Boss Breaker', targets: [1, 3, 7, 15, 30], gemRewards: [35, 55, 85, 130, 200] },
  { id: 'chests', icon: 'chest', nameTr: 'Hazine Kaşifi', nameEn: 'Chest Hunter', targets: [1, 3, 8, 18, 40], gemRewards: [25, 45, 70, 110, 160] },
];

export function getGearUpgradeCost(item: GearItem): number {
  const l = item.level - 1;
  return 55 + l * 45 + l * l * 3;
}

export function getGearStatBonus(item: GearItem): number {
  const m = RARITY_META[item.rarity].mult;
  const tierIdx = RARITY_ORDER.indexOf(item.rarity); // 0..4
  switch (item.slot) {
    case 'weapon':
    case 'ring': {
      // Lv.1 Sıradan = +6 ATK | Lv.1 Yaygın = +18 | Lv.1 Nadir = +38 | Lv.1 Epik = +78 | Lv.1 Efsanevi = +155 ATK!
      const tierFlatAtk = [0, 7, 19, 45, 98][tierIdx] ?? 0;
      return Math.round((6 + (item.level - 1) * 5) * m + tierFlatAtk);
    }
    case 'armor':
    case 'helm': {
      // Lv.1 Sıradan = +35 CAN | Lv.1 Yaygın = +105 | Lv.1 Nadir = +230 | Lv.1 Epik = +470 | Lv.1 Efsanevi = +950 CAN!
      const tierFlatHp = [0, 40, 118, 278, 618][tierIdx] ?? 0;
      return Math.round((35 + (item.level - 1) * 28) * m + tierFlatHp);
    }
    case 'boots': {
      // Lv.1 Sıradan = +%3 Zırh -> Lv.1 Efsanevi = +%26 Zırh!
      const tierFlatArm = [0, 3, 7, 13, 21][tierIdx] ?? 0;
      return Math.min(48, Math.round((3 + (item.level - 1) * 1.3) * Math.sqrt(m) + tierFlatArm));
    }
    case 'amulet': {
      // Lv.1 Sıradan = +1 Top -> Lv.1 Efsanevi = +14 Top!
      const tierFlatBalls = [0, 2, 4, 8, 13][tierIdx] ?? 0;
      return Math.round((1 + Math.floor(item.level / 2)) * Math.sqrt(m) + tierFlatBalls);
    }
  }
}

export function getGearSecondaryStatBonus(item: GearItem): number {
  const m = RARITY_META[item.rarity].mult;
  const tierIdx = RARITY_ORDER.indexOf(item.rarity); // 0..4
  const isAtkPrimary = item.slot === 'weapon' || item.slot === 'ring' || item.slot === 'amulet';
  if (isAtkPrimary) {
    // Secondary HP granted by Weapon / Ring / Amulet (scales massively with rarity!)
    const tierFlatHp = [0, 28, 75, 175, 380][tierIdx] ?? 0;
    return Math.round((15 + (item.level - 1) * 12) * m + tierFlatHp);
  }
  // Secondary ATK granted by Armor / Helm / Boots (scales massively with rarity!)
  const tierFlatAtk = [0, 5, 14, 32, 72][tierIdx] ?? 0;
  return Math.round((3 + (item.level - 1) * 2.5) * m + tierFlatAtk);
}

export function getHeroUpgradeCost(lv: number): number {
  const l = lv - 1;
  return 80 + l * 65 + l * l * 4;
}

export const CHEST_COST_GEMS = 45;
export const SILVER_CHEST_COST_GOLD = 120;

export const TEXT = {
  tr: {
    pourPrompt: 'Kupayı kaydır ve bırak — Çarpan Kapılarından geçir!',
    pouring: 'Toplar Çarpan Kapılarından Akıyor...',
    shopTitle: 'YETENEK SEÇ',
    reroll: 'Yenile',
    heroesNav: 'Kahraman',
    gearNav: 'Ekipman',
    talentsNav: 'Yetenek',
    chestNav: 'Market',
    selected: 'Seçili',
    select: 'Seç',
    unlock: 'Aç',
    levelUp: 'Yükselt',
    evolve: 'BİRLEŞTİR',
    chestSub: 'Her sandık 1 ekipman parçasını yükseltir, kart kopyası ve Altın verir!',
    sound: 'Ses Efektleri',
    haptics: 'Titreşim',
    language: 'Dil',
    on: 'Açık',
    off: 'Kapalı',
    bought: 'ALINDI',
    chapterClearSub: 'Harika zafer! Kazandığın ganimetle güçlenip sıradaki bölüme geç.',
    defeatSub: 'Tüm Altın ve Elmasların sende kaldı! Ekipmanını veya Yeteneklerini güçlendirip tekrar dene.',
    bossWave: (name: string) => `BOSS: ${name}!`,
    stageBanner: (c: number, s: number) => `AŞAMA ${c}-${s}`,
  },
  en: {
    pourPrompt: 'Drag Cup left/right & release into Multiplier Gates!',
    pouring: 'Multiplying balls through the gates...',
    shopTitle: 'PICK SKILLS',
    reroll: 'Reroll',
    heroesNav: 'Heroes',
    gearNav: 'Gear',
    talentsNav: 'Talents',
    chestNav: 'Shop',
    selected: 'Active',
    select: 'Select',
    unlock: 'Unlock',
    levelUp: 'Upgrade',
    evolve: 'MERGE UP',
    chestSub: 'Every chest boosts a gear slot, drops merge cards, and awards Gold!',
    sound: 'Sound FX',
    haptics: 'Haptics',
    language: 'Language',
    on: 'On',
    off: 'Off',
    bought: 'OWNED',
    chapterClearSub: 'Glorious victory! Power up your gear and march into the next chapter.',
    defeatSub: 'You keep all Gold and Gems! Upgrade Gear or Talents and try again.',
    bossWave: (name: string) => `BOSS: ${name}!`,
    stageBanner: (c: number, s: number) => `STAGE ${c}-${s}`,
  },
} as const;

export function getText(lang: Lang) {
  return TEXT[lang];
}

export const HERO_CARD_MAX_LEVEL = 10;

export const HERO_CARDS: HeroCardDef[] = [
  // 1. Gölge Avcı (woodie)
  {
    id: 'woodie_atk',
    heroId: 'woodie',
    kind: 'stat',
    rarity: 'common',
    icon: 'sword',
    nameTr: 'Keskin Ok Ucu',
    nameEn: 'Keen Arrowhead',
    atkPctPerLv: 0.06,
    descTr: (lv) => `+%${Math.max(1, lv) * 6} Hasar`,
    descEn: (lv) => `+${Math.max(1, lv) * 6}% ATK`,
  },
  {
    id: 'woodie_balls',
    heroId: 'woodie',
    kind: 'stat',
    rarity: 'rare',
    icon: 'bonusCup',
    nameTr: 'Avcı Kesesi',
    nameEn: 'Hunter Pouch',
    bonusBallsPerLv: 2,
    descTr: (lv) => `+${Math.max(1, lv) * 2} Başlangıç Topu`,
    descEn: (lv) => `+${Math.max(1, lv) * 2} Starting Balls`,
  },
  {
    id: 'woodie_skill',
    heroId: 'woodie',
    kind: 'skill',
    rarity: 'epic',
    icon: 'multishot',
    nameTr: 'Gölge Yağmuru',
    nameEn: 'Shadow Volley',
    extraShotsAtLv: 1,
    critPctPerLv: 0.03,
    descTr: (lv) => `+${lv >= 5 ? 2 : 1} Atış • +%${Math.max(1, lv) * 3} Kritik`,
    descEn: (lv) => `+${lv >= 5 ? 2 : 1} Shot • +${Math.max(1, lv) * 3}% Crit`,
  },

  // 2. Kızıl Barbar (barbarian)
  {
    id: 'barbarian_hp',
    heroId: 'barbarian',
    kind: 'stat',
    rarity: 'common',
    icon: 'heart',
    nameTr: 'Barbar Kanı',
    nameEn: 'Berserker Blood',
    hpPctPerLv: 0.08,
    descTr: (lv) => `+%${Math.max(1, lv) * 8} Maks Can`,
    descEn: (lv) => `+${Math.max(1, lv) * 8}% Max HP`,
  },
  {
    id: 'barbarian_armor',
    heroId: 'barbarian',
    kind: 'stat',
    rarity: 'rare',
    icon: 'shield',
    nameTr: 'Demir Post',
    nameEn: 'Iron Hide',
    armorPctPerLv: 0.025,
    descTr: (lv) => `+%${Math.round(Math.max(1, lv) * 2.5)} Zırh`,
    descEn: (lv) => `+${Math.round(Math.max(1, lv) * 2.5)}% Armor`,
  },
  {
    id: 'barbarian_skill',
    heroId: 'barbarian',
    kind: 'skill',
    rarity: 'epic',
    icon: 'thorns',
    nameTr: 'Öfke Dikenleri',
    nameEn: 'Fury Thorns',
    thornsPctPerLv: 0.08,
    atkPctPerLv: 0.04,
    descTr: (lv) => `+%${Math.max(1, lv) * 8} Yansıtma • +%${Math.max(1, lv) * 4} Hasar`,
    descEn: (lv) => `+${Math.max(1, lv) * 8}% Thorns • +${Math.max(1, lv) * 4}% ATK`,
  },

  // 3. Şövalye (knight)
  {
    id: 'knight_hp',
    heroId: 'knight',
    kind: 'stat',
    rarity: 'common',
    icon: 'heart',
    nameTr: 'Kraliyet Zırhı',
    nameEn: 'Royal Plate',
    hpPctPerLv: 0.07,
    descTr: (lv) => `+%${Math.max(1, lv) * 7} Maks Can`,
    descEn: (lv) => `+${Math.max(1, lv) * 7}% Max HP`,
  },
  {
    id: 'knight_armor',
    heroId: 'knight',
    kind: 'stat',
    rarity: 'rare',
    icon: 'shield',
    nameTr: 'Çelik Kalkan',
    nameEn: 'Steel Aegis',
    armorPctPerLv: 0.025,
    descTr: (lv) => `+%${Math.round(Math.max(1, lv) * 2.5)} Zırh`,
    descEn: (lv) => `+${Math.round(Math.max(1, lv) * 2.5)}% Armor`,
  },
  {
    id: 'knight_skill',
    heroId: 'knight',
    kind: 'skill',
    rarity: 'epic',
    icon: 'lifesteal',
    nameTr: 'Kutsal Yenilenme',
    nameEn: 'Sacred Sustain',
    lifestealPctPerLv: 0.03,
    atkPctPerLv: 0.04,
    descTr: (lv) => `+%${Math.max(1, lv) * 3} Can Çalma • +%${Math.max(1, lv) * 4} Hasar`,
    descEn: (lv) => `+${Math.max(1, lv) * 3}% Lifesteal • +${Math.max(1, lv) * 4}% ATK`,
  },

  // 4. Shadeflit (rogue)
  {
    id: 'rogue_atk',
    heroId: 'rogue',
    kind: 'stat',
    rarity: 'common',
    icon: 'sword',
    nameTr: 'Zehirli Bıçak',
    nameEn: 'Venom Blade',
    atkPctPerLv: 0.06,
    descTr: (lv) => `+%${Math.max(1, lv) * 6} Hasar`,
    descEn: (lv) => `+${Math.max(1, lv) * 6}% ATK`,
  },
  {
    id: 'rogue_crit',
    heroId: 'rogue',
    kind: 'stat',
    rarity: 'rare',
    icon: 'crit',
    nameTr: 'Suikastçı Gözü',
    nameEn: 'Assassin Eye',
    critPctPerLv: 0.04,
    dodgePctPerLv: 0.02,
    descTr: (lv) => `+%${Math.max(1, lv) * 4} Kritik • +%${Math.max(1, lv) * 2} Kaçınma`,
    descEn: (lv) => `+${Math.max(1, lv) * 4}% Crit • +${Math.max(1, lv) * 2}% Dodge`,
  },
  {
    id: 'rogue_skill',
    heroId: 'rogue',
    kind: 'skill',
    rarity: 'epic',
    icon: 'headshot',
    nameTr: 'Gölge İnfazı',
    nameEn: 'Shadow Execute',
    headshotPctPerLv: 0.02,
    extraShotsAtLv: 1,
    descTr: (lv) => `+%${Math.max(1, lv) * 2} Tek Atma • +${lv >= 5 ? 2 : 1} Atış`,
    descEn: (lv) => `+${Math.max(1, lv) * 2}% Headshot • +${lv >= 5 ? 2 : 1} Shot`,
  },

  // 5. Hallokin (mage)
  {
    id: 'mage_atk',
    heroId: 'mage',
    kind: 'stat',
    rarity: 'common',
    icon: 'sword',
    nameTr: 'Ruh Asası',
    nameEn: 'Spirit Staff',
    atkPctPerLv: 0.07,
    descTr: (lv) => `+%${Math.max(1, lv) * 7} Büyü Hasarı`,
    descEn: (lv) => `+${Math.max(1, lv) * 7}% Spell ATK`,
  },
  {
    id: 'mage_hp',
    heroId: 'mage',
    kind: 'stat',
    rarity: 'rare',
    icon: 'heart',
    nameTr: 'Balkabağı Özü',
    nameEn: 'Pumpkin Core',
    hpPctPerLv: 0.06,
    bonusBallsPerLv: 1,
    descTr: (lv) => `+%${Math.max(1, lv) * 6} Can • +${Math.max(1, lv)} Top`,
    descEn: (lv) => `+${Math.max(1, lv) * 6}% HP • +${Math.max(1, lv)} Ball`,
  },
  {
    id: 'mage_skill',
    heroId: 'mage',
    kind: 'skill',
    rarity: 'epic',
    icon: 'freeze',
    nameTr: 'Buzul Lanet',
    nameEn: 'Frost Curse',
    freezePctPerLv: 0.04,
    ricochetAtLv: 1,
    descTr: (lv) => `+%${Math.max(1, lv) * 4} Dondurma • +${lv >= 5 ? 2 : 1} Sekme`,
    descEn: (lv) => `+${Math.max(1, lv) * 4}% Freeze • +${lv >= 5 ? 2 : 1} Bounce`,
  },

  // 6. Kızıl Avcı (heroine)
  {
    id: 'heroine_atk',
    heroId: 'heroine',
    kind: 'stat',
    rarity: 'common',
    icon: 'sword',
    nameTr: 'Kızıl Çelik',
    nameEn: 'Crimson Steel',
    atkPctPerLv: 0.06,
    descTr: (lv) => `+%${Math.max(1, lv) * 6} Hasar`,
    descEn: (lv) => `+${Math.max(1, lv) * 6}% ATK`,
  },
  {
    id: 'heroine_crit',
    heroId: 'heroine',
    kind: 'stat',
    rarity: 'rare',
    icon: 'lifesteal',
    nameTr: 'Gotik Kan Bağı',
    nameEn: 'Gothic Siphon',
    lifestealPctPerLv: 0.03,
    critPctPerLv: 0.03,
    descTr: (lv) => `+%${Math.max(1, lv) * 3} Can Çalma • +%${Math.max(1, lv) * 3} Kritik`,
    descEn: (lv) => `+${Math.max(1, lv) * 3}% Lifesteal • +${Math.max(1, lv) * 3}% Crit`,
  },
  {
    id: 'heroine_skill',
    heroId: 'heroine',
    kind: 'skill',
    rarity: 'epic',
    icon: 'ricochet',
    nameTr: 'Kanlı Sekme',
    nameEn: 'Blood Ricochet',
    ricochetAtLv: 1,
    atkPctPerLv: 0.04,
    descTr: (lv) => `+${lv >= 5 ? 2 : 1} Sekme • +%${Math.max(1, lv) * 4} Hasar`,
    descEn: (lv) => `+${lv >= 5 ? 2 : 1} Bounce • +${Math.max(1, lv) * 4}% ATK`,
  },

  // 7. Kara Şövalye (dark_knight)
  {
    id: 'dark_knight_hp',
    heroId: 'dark_knight',
    kind: 'stat',
    rarity: 'common',
    icon: 'heart',
    nameTr: 'Karanlık Zırh',
    nameEn: 'Obsidian Plate',
    hpPctPerLv: 0.08,
    descTr: (lv) => `+%${Math.max(1, lv) * 8} Maks Can`,
    descEn: (lv) => `+${Math.max(1, lv) * 8}% Max HP`,
  },
  {
    id: 'dark_knight_armor',
    heroId: 'dark_knight',
    kind: 'stat',
    rarity: 'rare',
    icon: 'shield',
    nameTr: 'Altın Siper',
    nameEn: 'Golden Bulwark',
    armorPctPerLv: 0.03,
    descTr: (lv) => `+%${Math.max(1, lv) * 3} Zırh`,
    descEn: (lv) => `+${Math.max(1, lv) * 3}% Armor`,
  },
  {
    id: 'dark_knight_skill',
    heroId: 'dark_knight',
    kind: 'skill',
    rarity: 'epic',
    icon: 'burn',
    nameTr: 'Cehennem Kılıcı',
    nameEn: 'Inferno Blade',
    burnPctPerLv: 0.08,
    atkPctPerLv: 0.04,
    descTr: (lv) => `+%${Math.max(1, lv) * 8} Yanma • +%${Math.max(1, lv) * 4} Hasar`,
    descEn: (lv) => `+${Math.max(1, lv) * 8}% Burn • +${Math.max(1, lv) * 4}% ATK`,
  },

  // 8. Gölge Kurt (werewolf)
  {
    id: 'werewolf_atk',
    heroId: 'werewolf',
    kind: 'stat',
    rarity: 'common',
    icon: 'sword',
    nameTr: 'Vahşi Pençe',
    nameEn: 'Feral Claw',
    atkPctPerLv: 0.07,
    descTr: (lv) => `+%${Math.max(1, lv) * 7} Hasar`,
    descEn: (lv) => `+${Math.max(1, lv) * 7}% ATK`,
  },
  {
    id: 'werewolf_hp',
    heroId: 'werewolf',
    kind: 'stat',
    rarity: 'rare',
    icon: 'heart',
    nameTr: 'Dolunay Gücü',
    nameEn: 'Full Moon Might',
    hpPctPerLv: 0.07,
    critPctPerLv: 0.03,
    descTr: (lv) => `+%${Math.max(1, lv) * 7} Can • +%${Math.max(1, lv) * 3} Kritik`,
    descEn: (lv) => `+${Math.max(1, lv) * 7}% HP • +${Math.max(1, lv) * 3}% Crit`,
  },
  {
    id: 'werewolf_skill',
    heroId: 'werewolf',
    kind: 'skill',
    rarity: 'epic',
    icon: 'lifesteal',
    nameTr: 'Alfa Uluması',
    nameEn: 'Alpha Howl',
    lifestealPctPerLv: 0.04,
    extraShotsAtLv: 1,
    descTr: (lv) => `+%${Math.max(1, lv) * 4} Can Çalma • +${lv >= 5 ? 2 : 1} Atış`,
    descEn: (lv) => `+${Math.max(1, lv) * 4}% Lifesteal • +${lv >= 5 ? 2 : 1} Shot`,
  },
  // 9. Ölüm Meleği (reaper)
  {
    id: 'reaper_atk',
    heroId: 'reaper',
    kind: 'stat',
    rarity: 'common',
    icon: 'sword',
    nameTr: 'Tırpan Keskinliği',
    nameEn: 'Scythe Edge',
    atkPctPerLv: 0.07,
    descTr: (lv) => `+%${Math.max(1, lv) * 7} Hasar`,
    descEn: (lv) => `+${Math.max(1, lv) * 7}% ATK`,
  },
  {
    id: 'reaper_hp',
    heroId: 'reaper',
    kind: 'stat',
    rarity: 'rare',
    icon: 'heart',
    nameTr: 'Ruh Kalkanı',
    nameEn: 'Soul Ward',
    hpPctPerLv: 0.06,
    critPctPerLv: 0.03,
    descTr: (lv) => `+%${Math.max(1, lv) * 6} Can • +%${Math.max(1, lv) * 3} Kritik`,
    descEn: (lv) => `+${Math.max(1, lv) * 6}% HP • +${Math.max(1, lv) * 3}% Crit`,
  },
  {
    id: 'reaper_skill',
    heroId: 'reaper',
    kind: 'skill',
    rarity: 'epic',
    icon: 'headshot',
    nameTr: 'Son Nefes',
    nameEn: 'Last Breath',
    headshotPctPerLv: 0.02,
    lifestealPctPerLv: 0.03,
    descTr: (lv) => `+%${Math.max(1, lv) * 2} Tek Atma • +%${Math.max(1, lv) * 3} Can Çalma`,
    descEn: (lv) => `+${Math.max(1, lv) * 2}% Headshot • +${Math.max(1, lv) * 3}% Lifesteal`,
  },

  // 10. Zehir Kurbağası (toad)
  {
    id: 'toad_atk',
    heroId: 'toad',
    kind: 'stat',
    rarity: 'common',
    icon: 'sword',
    nameTr: 'Zehirli Dil',
    nameEn: 'Venom Tongue',
    atkPctPerLv: 0.06,
    descTr: (lv) => `+%${Math.max(1, lv) * 6} Hasar`,
    descEn: (lv) => `+${Math.max(1, lv) * 6}% ATK`,
  },
  {
    id: 'toad_hp',
    heroId: 'toad',
    kind: 'stat',
    rarity: 'rare',
    icon: 'heart',
    nameTr: 'Kalın Bataklık Derisi',
    nameEn: 'Thick Swamp Hide',
    hpPctPerLv: 0.08,
    armorPctPerLv: 0.02,
    descTr: (lv) => `+%${Math.max(1, lv) * 8} Can • +%${Math.max(1, lv) * 2} Zırh`,
    descEn: (lv) => `+${Math.max(1, lv) * 8}% HP • +${Math.max(1, lv) * 2}% Armor`,
  },
  {
    id: 'toad_skill',
    heroId: 'toad',
    kind: 'skill',
    rarity: 'epic',
    icon: 'burn',
    nameTr: 'Asit Bulutu',
    nameEn: 'Acid Cloud',
    burnPctPerLv: 0.09,
    thornsPctPerLv: 0.05,
    descTr: (lv) => `+%${Math.max(1, lv) * 9} Zehir • +%${Math.max(1, lv) * 5} Diken`,
    descEn: (lv) => `+${Math.max(1, lv) * 9}% Poison • +${Math.max(1, lv) * 5}% Thorns`,
  },

  // 11. Kabus Atı (nightmare)
  {
    id: 'nightmare_atk',
    heroId: 'nightmare',
    kind: 'stat',
    rarity: 'common',
    icon: 'sword',
    nameTr: 'Alevli Toynak',
    nameEn: 'Blazing Hoof',
    atkPctPerLv: 0.07,
    descTr: (lv) => `+%${Math.max(1, lv) * 7} Hasar`,
    descEn: (lv) => `+${Math.max(1, lv) * 7}% ATK`,
  },
  {
    id: 'nightmare_hp',
    heroId: 'nightmare',
    kind: 'stat',
    rarity: 'rare',
    icon: 'heart',
    nameTr: 'Gölge Yele',
    nameEn: 'Shadow Mane',
    hpPctPerLv: 0.06,
    armorPctPerLv: 0.02,
    descTr: (lv) => `+%${Math.max(1, lv) * 6} Can • +%${Math.max(1, lv) * 2} Zırh`,
    descEn: (lv) => `+${Math.max(1, lv) * 6}% HP • +${Math.max(1, lv) * 2}% Armor`,
  },
  {
    id: 'nightmare_skill',
    heroId: 'nightmare',
    kind: 'skill',
    rarity: 'epic',
    icon: 'dodge',
    nameTr: 'Hayalet Dörtnal',
    nameEn: 'Phantom Gallop',
    dodgePctPerLv: 0.03,
    extraShotsAtLv: 1,
    descTr: (lv) => `+%${Math.max(1, lv) * 3} Kaçınma • +${lv >= 5 ? 2 : 1} Hücum`,
    descEn: (lv) => `+${Math.max(1, lv) * 3}% Dodge • +${lv >= 5 ? 2 : 1} Charge`,
  },

  // 12. Rüzgar Dansçısı (dancer)
  {
    id: 'dancer_atk',
    heroId: 'dancer',
    kind: 'stat',
    rarity: 'common',
    icon: 'sword',
    nameTr: 'Rüzgar Parmakları',
    nameEn: 'Wind Snap',
    atkPctPerLv: 0.07,
    descTr: (lv) => `+%${Math.max(1, lv) * 7} Hasar`,
    descEn: (lv) => `+${Math.max(1, lv) * 7}% ATK`,
  },
  {
    id: 'dancer_hp',
    heroId: 'dancer',
    kind: 'stat',
    rarity: 'rare',
    icon: 'heart',
    nameTr: 'Hafif Adımlar',
    nameEn: 'Light Steps',
    hpPctPerLv: 0.05,
    critPctPerLv: 0.04,
    descTr: (lv) => `+%${Math.max(1, lv) * 5} Can • +%${Math.max(1, lv) * 4} Kritik`,
    descEn: (lv) => `+${Math.max(1, lv) * 5}% HP • +${Math.max(1, lv) * 4}% Crit`,
  },
  {
    id: 'dancer_skill',
    heroId: 'dancer',
    kind: 'skill',
    rarity: 'epic',
    icon: 'freeze',
    nameTr: 'Buz Rüzgârı',
    nameEn: 'Frost Gale',
    freezePctPerLv: 0.04,
    ricochetAtLv: 1,
    descTr: (lv) => `+%${Math.max(1, lv) * 4} Dondurma • +${lv >= 5 ? 2 : 1} Sekme`,
    descEn: (lv) => `+${Math.max(1, lv) * 4}% Freeze • +${lv >= 5 ? 2 : 1} Bounce`,
  },
];

HERO_CARDS.push(
  {
    id: 'sorcerer_atk',
    heroId: 'sorcerer',
    kind: 'stat',
    rarity: 'common',
    icon: 'sword',
    nameTr: 'Gizem Eli',
    nameEn: 'Arcane Hand',
    atkPctPerLv: 0.07,
    descTr: (lv) => `+%${Math.max(1, lv) * 7} Hasar`,
    descEn: (lv) => `+${Math.max(1, lv) * 7}% ATK`,
  },
  {
    id: 'sorcerer_hp',
    heroId: 'sorcerer',
    kind: 'stat',
    rarity: 'rare',
    icon: 'heart',
    nameTr: 'Mor Pelerin',
    nameEn: 'Violet Cloak',
    hpPctPerLv: 0.05,
    critPctPerLv: 0.04,
    descTr: (lv) => `+%${Math.max(1, lv) * 5} Can • +%${Math.max(1, lv) * 4} Kritik`,
    descEn: (lv) => `+${Math.max(1, lv) * 5}% HP • +${Math.max(1, lv) * 4}% Crit`,
  },
  {
    id: 'witch_atk',
    heroId: 'witch',
    kind: 'stat',
    rarity: 'common',
    icon: 'sword',
    nameTr: 'Alev Asası',
    nameEn: 'Flame Staff',
    atkPctPerLv: 0.07,
    descTr: (lv) => `+%${Math.max(1, lv) * 7} Hasar`,
    descEn: (lv) => `+${Math.max(1, lv) * 7}% ATK`,
  },
  {
    id: 'witch_hp',
    heroId: 'witch',
    kind: 'stat',
    rarity: 'rare',
    icon: 'heart',
    nameTr: 'Kor Kalp',
    nameEn: 'Ember Heart',
    hpPctPerLv: 0.05,
    critPctPerLv: 0.04,
    descTr: (lv) => `+%${Math.max(1, lv) * 5} Can • +%${Math.max(1, lv) * 4} Kritik`,
    descEn: (lv) => `+${Math.max(1, lv) * 5}% HP • +${Math.max(1, lv) * 4}% Crit`,
  },
);

export const HERO_CARD_MAP: Record<string, HeroCardDef> = Object.fromEntries(
  HERO_CARDS.map((c) => [c.id, c])
);

export function getHeroCardsForHero(heroId: HeroId): HeroCardDef[] {
  return HERO_CARDS.filter((c) => c.heroId === heroId);
}

// =========================================================================
// GEAR RUNE SUBSTAT SYSTEM (SLOT-SPECIFIC RANDOM ROLLS + GOLD REROLL)
// =========================================================================
interface RuneRange {
  stat: GearRuneStat;
  min: number;
  max: number;
}

const SLOT_RUNE_POOLS: Record<GearSlot, RuneRange[]> = {
  weapon: [
    { stat: 'atk', min: 4, max: 12 },
    { stat: 'crit', min: 2, max: 8 },
    { stat: 'lifesteal', min: 2, max: 6 },
  ],
  armor: [
    { stat: 'armor', min: 2, max: 8 },
    { stat: 'hp', min: 28, max: 88 },
    { stat: 'thorns', min: 5, max: 14 },
  ],
  helm: [
    { stat: 'hp', min: 24, max: 78 },
    { stat: 'armor', min: 2, max: 7 },
    { stat: 'dodge', min: 2, max: 6 },
  ],
  boots: [
    { stat: 'dodge', min: 2, max: 7 },
    { stat: 'armor', min: 2, max: 6 },
    { stat: 'hp', min: 20, max: 64 },
  ],
  ring: [
    { stat: 'crit', min: 3, max: 9 },
    { stat: 'atk', min: 3, max: 10 },
    { stat: 'lifesteal', min: 2, max: 6 },
  ],
  amulet: [
    { stat: 'balls', min: 1, max: 3 },
    { stat: 'gold', min: 4, max: 12 },
    { stat: 'crit', min: 2, max: 7 },
  ],
};

const RUNE_RARITY_MULT: Record<Rarity, number> = {
  common: 1.0,
  rare: 1.35,
  epic: 1.75,
  legendary: 2.25,
  mythic: 3.0,
};

export function rollGearRune(slot: GearSlot, rarity: Rarity, avoid?: GearRune): GearRune {
  const pool = SLOT_RUNE_POOLS[slot];
  const mult = RUNE_RARITY_MULT[rarity] ?? 1;
  for (let attempt = 0; attempt < 6; attempt++) {
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const lo = Math.max(1, Math.round(pick.min * mult));
    const hi = Math.max(lo, Math.round(pick.max * mult));
    const value = lo + Math.floor(Math.random() * (hi - lo + 1));
    if (!avoid || avoid.stat !== pick.stat || avoid.value !== value) {
      return { stat: pick.stat, value };
    }
  }
  const fallback = pool[0];
  return { stat: fallback.stat, value: Math.max(1, Math.round(fallback.max * mult)) };
}

export function getRuneRerollCost(rarity: Rarity): number {
  const costs: Record<Rarity, number> = {
    common: 60,
    rare: 110,
    epic: 180,
    legendary: 280,
    mythic: 420,
  };
  return costs[rarity] ?? 60;
}

export function formatGearRune(rune: GearRune, lang: Lang): string {
  const tr = lang === 'tr';
  switch (rune.stat) {
    case 'atk':
      return `+${rune.value} ${tr ? 'Hasar' : 'ATK'}`;
    case 'hp':
      return `+${rune.value} ${tr ? 'Can' : 'HP'}`;
    case 'armor':
      return `+%${rune.value} ${tr ? 'Zırh' : 'Armor'}`;
    case 'crit':
      return `+%${rune.value} ${tr ? 'Kritik' : 'Crit'}`;
    case 'lifesteal':
      return `+%${rune.value} ${tr ? 'Can Çalma' : 'Lifesteal'}`;
    case 'dodge':
      return `+%${rune.value} ${tr ? 'Kaçınma' : 'Dodge'}`;
    case 'thorns':
      return `+%${rune.value} ${tr ? 'Yansıtma' : 'Thorns'}`;
    case 'balls':
      return `+${rune.value} ${tr ? 'Top' : 'Balls'}`;
    case 'gold':
      return `+%${rune.value} ${tr ? 'Altın' : 'Gold'}`;
  }
}

export function createOwnedGearItem(slot: GearSlot, rarity: Rarity, level = 1): OwnedGearItem {
  return {
    uid: `g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    slot,
    rarity,
    level,
    rune: rollGearRune(slot, rarity),
    unique: rollUnique(slot, rarity),
  };
}

// ── 7-DAY LOGIN CALENDAR ──
export const LOGIN_CALENDAR: Array<{ day: number; gold: number; gems: number; big?: boolean }> = [
  { day: 1, gold: 300, gems: 0 },
  { day: 2, gold: 0, gems: 25 },
  { day: 3, gold: 800, gems: 0 },
  { day: 4, gold: 0, gems: 50 },
  { day: 5, gold: 1500, gems: 0 },
  { day: 6, gold: 0, gems: 90 },
  { day: 7, gold: 3000, gems: 200, big: true },
];

// ── ACHIEVEMENTS ──
export interface AchievementDef {
  id: string;
  icon: IconName;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
  target: number;
  gemReward: number;
  measure: (save: SaveData) => number;
}

const clearedChapters = (s: SaveData): number => Math.max(0, s.bestChapter - 1);
const talentLevels = (s: SaveData): number => Object.values(s.talents).reduce((a, b) => a + b, 0);
const maxHeroLevel = (s: SaveData): number => Math.max(...Object.values(s.heroLevels));

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'ch5', icon: 'map', nameTr: 'İlk Adımlar', nameEn: 'First Steps', descTr: '5 bölüm tamamla', descEn: 'Clear 5 chapters', target: 5, gemReward: 30, measure: clearedChapters },
  { id: 'ch15', icon: 'map', nameTr: 'Orman Fatihi', nameEn: 'Forest Conqueror', descTr: 'Sezon 1’i bitir (15 bölüm)', descEn: 'Finish Season 1 (15 chapters)', target: 15, gemReward: 60, measure: clearedChapters },
  { id: 'ch45', icon: 'map', nameTr: 'Ateşten Geçen', nameEn: 'Through the Fire', descTr: '45 bölüm tamamla', descEn: 'Clear 45 chapters', target: 45, gemReward: 120, measure: clearedChapters },
  { id: 'ch75', icon: 'crown', nameTr: 'Ejder Avcısı', nameEn: 'Dragonslayer', descTr: '75 bölüm tamamla', descEn: 'Clear 75 chapters', target: 75, gemReward: 200, measure: clearedChapters },
  { id: 'ch105', icon: 'crown', nameTr: 'Krallığın Efsanesi', nameEn: 'Kingdom Legend', descTr: 'Tüm 105 bölümü tamamla', descEn: 'Clear all 105 chapters', target: 105, gemReward: 400, measure: clearedChapters },
  { id: 'ch120', icon: 'crown', nameTr: 'Çölün Fatihi', nameEn: 'Desert Conqueror', descTr: 'Kavurucu Çöl’ü bitir (120. bölüm)', descEn: 'Finish the Scorching Desert (chapter 120)', target: 120, gemReward: 500, measure: clearedChapters },
  { id: 'heroes4', icon: 'sword', nameTr: 'Takım Kurucu', nameEn: 'Team Builder', descTr: '4 kahraman aç', descEn: 'Unlock 4 heroes', target: 4, gemReward: 50, measure: (s) => s.unlockedHeroes.length },
  { id: 'heroes8', icon: 'sword', nameTr: 'Kahramanlar Salonu', nameEn: 'Hall of Heroes', descTr: '8 kahraman aç', descEn: 'Unlock 8 heroes', target: 8, gemReward: 100, measure: (s) => s.unlockedHeroes.length },
  { id: 'heroes12', icon: 'crown', nameTr: 'Tam Kadro', nameEn: 'Full Roster', descTr: '14 kahramanın hepsini aç', descEn: 'Unlock all 14 heroes', target: 14, gemReward: 250, measure: (s) => s.unlockedHeroes.length },
  { id: 'herolv10', icon: 'powerUp', nameTr: 'Usta Savaşçı', nameEn: 'Veteran', descTr: 'Bir kahramanı 10. seviyeye çıkar', descEn: 'Raise a hero to level 10', target: 10, gemReward: 80, measure: maxHeroLevel },
  { id: 'talents30', icon: 'talent', nameTr: 'Yetenek Ağacı', nameEn: 'Skill Tree', descTr: 'Toplam 30 yetenek seviyesi', descEn: 'Reach 30 total talent levels', target: 30, gemReward: 90, measure: talentLevels },
  { id: 'kills1000', icon: 'skull', nameTr: 'Bin Canavar', nameEn: 'Thousand Slain', descTr: '1000 düşman yen', descEn: 'Defeat 1000 enemies', target: 1000, gemReward: 120, measure: (s) => s.stats.kills ?? 0 },
  { id: 'bosses50', icon: 'crown', nameTr: 'Boss Avcısı', nameEn: 'Boss Hunter', descTr: '50 boss yen', descEn: 'Defeat 50 bosses', target: 50, gemReward: 150, measure: (s) => s.stats.bosses ?? 0 },
  { id: 'chests25', icon: 'chest', nameTr: 'Hazine Avcısı', nameEn: 'Treasure Hunter', descTr: '25 sandık aç', descEn: 'Open 25 chests', target: 25, gemReward: 80, measure: (s) => s.stats.chests ?? 0 },
  { id: 'login7', icon: 'gem', nameTr: 'Sadık Kahraman', nameEn: 'Loyal Hero', descTr: '7 günlük giriş takvimini tamamla', descEn: 'Complete the 7-day login calendar', target: 7, gemReward: 70, measure: (s) => s.loginCalendarDay ?? 0 },
];

/** Per-hero size correction so every hero reads at the same height on screen. */
const HERO_SIZE_FIX: Partial<Record<HeroId, number>> = {
  barbarian: 0.94,
  mage: 1.2,
  heroine: 1.1,
  dark_knight: 1.02,
  werewolf: 0.78,
  reaper: 1.12,
  toad: 1.12,
  nightmare: 0.8,
  dancer: 0.86,
};
export function heroSizeFix(id: HeroId): number {
  return HERO_SIZE_FIX[id] ?? 1;
}

// Skill cards no longer hand out abilities at the start of a run (every run starts clean,
// abilities are bought from the in-run shop). They now give permanent hero power instead.
for (const c of HERO_CARDS) {
  if (c.kind !== 'skill') continue;
  const crit = c.critPctPerLv ?? 0;
  c.descTr = (lv) => `+%${Math.max(1, lv) * 6} Hasar${crit ? ` • +%${Math.round(Math.max(1, lv) * crit * 100)} Kritik` : ''}`;
  c.descEn = (lv) => `+${Math.max(1, lv) * 6}% Damage${crit ? ` • +${Math.round(Math.max(1, lv) * crit * 100)}% Crit` : ''}`;
}

// Hero blurbs: runs start clean, so describe the hero-exclusive skills you can buy in battle.
for (const id of Object.keys(HEROES) as HeroId[]) {
  const own = SKILL_CARDS.filter((c) => c.heroOnly === id);
  const h = HEROES[id] as { passiveTr: string; passiveEn: string };
  h.passiveTr = own.length
    ? `Savaşta alınabilen özel yetenekler: ${own.map((c) => c.nameTr).join(', ')}`
    : 'Her savaş sıfırdan başlar: yeteneklerini savaşta mağazadan seç!';
  h.passiveEn = own.length
    ? `Exclusive in-battle skills: ${own.map((c) => c.nameEn).join(', ')}`
    : 'Every battle starts fresh: pick your skills from the in-battle shop!';
}
