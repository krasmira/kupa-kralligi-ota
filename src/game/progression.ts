/**
 * Long-term progression layers:
 *  - Ascension (Uyanış): two tiers per hero. Tier I amplifies the hero's status kit and stats,
 *    tier II grants a unique ability. Unlocked with hero level + gems.
 *  - Card stars: hero collection cards earn stars by level; a hero's total stars unlock mastery perks.
 *  - S-Gear: legendary/mythic equipped gear can be imbued with an S-perk using S-Stones.
 */
import type { GearItem, GearSlot, HeroId, RunBuild } from './types';
import type { StatusBoosts } from './status';

export interface AscTier {
  reqLevel: number;
  gems: number;
  /** S-Stones also needed (star awakenings III-V) */
  stones?: number;
  /** Aura colour shown around the hero once reached */
  aura?: string;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
}

const T1 = (nameTr: string, nameEn: string): AscTier => ({
  reqLevel: 8,
  gems: 300,
  nameTr,
  nameEn,
  descTr: '+%12 Saldırı ve Can, imza durum etkileri güçlenir.',
  descEn: '+12% ATK and HP, signature status effects get stronger.',
});

type T2 = Omit<AscTier, 'reqLevel' | 'gems'> & { apply: (b: RunBuild, s: StatusBoosts) => void };

const TIER2: Record<HeroId, T2> = {
  woodie: { nameTr: 'Şahin Yoldaş', nameEn: 'Hawk Companion', descTr: 'Her dalga başında şahin tüm düşmanlara %80 saldırı hasarı verir.', descEn: 'At every wave start a hawk deals 80% ATK to all foes.', apply: (b) => { b.sk.waveVolley += 0.8; } },
  barbarian: { nameTr: 'Ölümsüz Öfke', nameEn: 'Undying Rage', descTr: 'Koşu başına 1 kez ölümcül darbeden 1 canla kurtul, +%20 saldırı.', descEn: 'Survive a lethal blow once per run, +20% ATK.', apply: (b) => { b.sk.cheatDeath += 1; b.atkMult += 0.2; } },
  knight: { nameTr: 'Kutsal Kalkan', nameEn: 'Holy Aegis', descTr: 'Her dalga canının %25’i kadar kalkanla başlar.', descEn: 'Start every wave with a shield worth 25% HP.', apply: (b) => { b.sk.waveShield += 0.25; } },
  rogue: { nameTr: 'Gölge İkiz', nameEn: 'Shadow Twin', descTr: '+1 atış: gölge ikizin seninle birlikte saldırır.', descEn: '+1 shot: your shadow twin attacks with you.', apply: (b) => { b.extraShots += 1; } },
  mage: { nameTr: 'Kar Fırtınası', nameEn: 'Blizzard', descTr: 'Dalga başında fırtına %60 hasar verir, soğuk +20.', descEn: 'Wave-start storm deals 60% ATK, chill +20.', apply: (b, s) => { b.sk.waveVolley += 0.6; s.chill += 20; } },
  heroine: { nameTr: 'Kızıl Ant', nameEn: 'Crimson Oath', descTr: '+%12 can çalma ve kanayan düşmana +%30 hasar.', descEn: '+12% lifesteal and +30% damage to bleeding foes.', apply: (b, s) => { b.lifestealPct += 0.12; s.bleed += 1; } },
  dark_knight: { nameTr: 'Kara Pakt', nameEn: 'Dark Pact', descTr: 'Vuruşlar düşmanın en yüksek canının %3’ü kadar ek hasar verir.', descEn: 'Hits deal extra damage equal to 3% of the foe’s max HP.', apply: (b) => { b.sk.pctMaxHp += 0.03; } },
  werewolf: { nameTr: 'Dolunay', nameEn: 'Full Moon', descTr: '+%15 kritik şansı, +%30 kritik hasarı.', descEn: '+15% crit chance, +30% crit damage.', apply: (b) => { b.critChance += 0.15; b.critMult += 0.3; } },
  reaper: { nameTr: 'Büyük Hasat', nameEn: 'Great Harvest', descTr: 'Canı %12’nin altına düşen düşmanı anında biçer.', descEn: 'Instantly reaps foes under 12% HP.', apply: (b) => { b.sk.execute += 0.12; } },
  toad: { nameTr: 'Kara Veba', nameEn: 'Black Plague', descTr: 'Zehir +1 ve ölen düşmanın zehri yanındakilere bulaşır.', descEn: '+1 poison and a dying foe’s poison spreads.', apply: (b, s) => { s.poison += 1; b.sk.contagion += 0.5; } },
  nightmare: { nameTr: 'Kâbus Hücumu', nameEn: 'Nightmare Charge', descTr: 'Her dalganın ilk saldırısı ×3 hasar.', descEn: 'The first attack of every wave deals ×3 damage.', apply: (b) => { b.sk.opener += 2; } },
  dancer: { nameTr: 'Kasırga', nameEn: 'Cyclone', descTr: '+1 sekme ve +%10 kaçınma.', descEn: '+1 ricochet and +10% dodge.', apply: (b) => { b.ricochetCount += 1; b.dodgeChance += 0.1; } },
  sorcerer: { nameTr: 'Lanet Zinciri', nameEn: 'Curse Chain', descTr: 'Vuruşlar düşmanı %10 zayıflatır ve %25 sıçrar.', descEn: 'Hits weaken foes by 10% and splash 25%.', apply: (b) => { b.sk.weaken += 0.1; b.sk.splash += 0.25; } },
  witch: { nameTr: 'Kazan Patlaması', nameEn: 'Cauldron Burst', descTr: 'Vuruşlar %35 sıçrar, yanan düşmana +%30 hasar.', descEn: 'Hits splash 35%, +30% damage to burning foes.', apply: (b) => { b.sk.splash += 0.35; b.sk.burnBonus += 0.3; } },
};

const T1_NAMES: Record<HeroId, [string, string]> = {
  woodie: ['Keskin Göz', 'Keen Eye'], barbarian: ['Kızıl Uyanış', 'Crimson Awakening'], knight: ['Yemin', 'The Oath'],
  rogue: ['Gölge Yolu', 'Shadow Path'], mage: ['Buz Kalbi', 'Frost Heart'], heroine: ['Kızıl Gül', 'Crimson Rose'],
  dark_knight: ['Karanlık Uyanış', 'Dark Awakening'], werewolf: ['Kurt Kanı', 'Wolf Blood'], reaper: ['Ruh Bekçisi', 'Soul Warden'],
  toad: ['Bataklık Lordu', 'Bog Lord'], nightmare: ['Kara Alev', 'Black Flame'], dancer: ['Rüzgar Adımı', 'Wind Step'],
  sorcerer: ['Yasak Kitap', 'Forbidden Tome'], witch: ['Kazan Ustası', 'Cauldron Master'],
};

export function getAscensionTiers(heroId: HeroId): AscTier[] {
  const t2 = TIER2[heroId];
  const n1 = T1_NAMES[heroId];
  return [
    T1(n1[0], n1[1]),
    { reqLevel: 16, gems: 800, nameTr: t2.nameTr, nameEn: t2.nameEn, descTr: t2.descTr, descEn: t2.descEn },
    ...STAR_TIERS,
  ];
}

/** Star Awakenings (III-V): every hero, gems + S-Stones, big stat jumps and a new aura. */
const STAR_TIERS: AscTier[] = [
  { reqLevel: 25, gems: 1500, stones: 5, aura: '190, 120, 255', nameTr: '★ Yıldız Gücü', nameEn: '★ Star Power', descTr: 'Can ve saldırı toplam +%22, +%10 kritik şansı. Mor aura.', descEn: 'Total +22% HP and ATK, +10% crit chance. Purple aura.' },
  { reqLevel: 35, gems: 2500, stones: 10, aura: '255, 90, 120', nameTr: '★★ Yıldız Zırhı', nameEn: '★★ Star Armor', descTr: 'Can ve saldırı toplam +%32, her dalga %15 kalkan, +%8 kaçınma. Kızıl aura.', descEn: 'Total +32% HP and ATK, 15% shield every wave, +8% dodge. Crimson aura.' },
  { reqLevel: 50, gems: 4000, stones: 20, aura: '255, 245, 200', nameTr: '★★★ Efsane Formu', nameEn: '★★★ Legend Form', descTr: 'Can ve saldırı toplam +%45, koşu başına 1 kez ölümden dön, +%30 kritik hasarı. Işıltılı efsane aura.', descEn: 'Total +45% HP and ATK, cheat death once per run, +30% crit damage. Radiant legend aura.' },
];

export const MAX_ASCENSION = 5;

/** RGB string of the aura for a tier (I-II keep the original blue / gold). */
export function ascensionAuraRgb(tier: number): string {
  if (tier >= 3) return STAR_TIERS[Math.min(2, tier - 3)].aura ?? '255, 196, 60';
  return tier >= 2 ? '255, 196, 60' : '120, 200, 255';
}

/** Stat multiplier from ascension (applies to base HP & ATK). */
export function ascensionStatMult(tier: number): number {
  return tier >= 5 ? 1.45 : tier >= 4 ? 1.32 : tier >= 3 ? 1.22 : tier >= 1 ? 1.12 : 1;
}

/** Apply ascension run effects. */
export function applyAscension(heroId: HeroId, tier: number, b: RunBuild, s: StatusBoosts): void {
  if (tier >= 1) {
    // Tier I: signature kit amplification
    s.bleed += 1;
    s.poison += heroId === 'toad' || heroId === 'witch' || heroId === 'reaper' || heroId === 'sorcerer' ? 1 : 0;
    s.chill += heroId === 'mage' || heroId === 'reaper' ? 12 : 0;
    s.stun += 0.04;
    s.blind += heroId === 'dancer' || heroId === 'dark_knight' ? 0.08 : 0;
  }
  if (tier >= 2) TIER2[heroId].apply(b, s);
  if (tier >= 3) b.critChance += 0.1;
  if (tier >= 4) {
    b.sk.waveShield += 0.15;
    b.dodgeChance += 0.08;
  }
  if (tier >= 5) {
    b.sk.cheatDeath += 1;
    b.critMult += 0.3;
  }
}

// ───────────────────────── Card stars & hero mastery ─────────────────────────
export function cardStars(level: number): number {
  if (level <= 0) return 0;
  if (level >= 10) return 4;
  if (level >= 7) return 3;
  if (level >= 4) return 2;
  return 1;
}

export interface MasteryPerk {
  stars: number;
  tr: string;
  en: string;
}

export const MASTERY_PERKS: MasteryPerk[] = [
  { stars: 4, tr: 'Kahramana özel kartlar mağazada %25 daha ucuz', en: 'Hero-exclusive cards cost 25% less in the shop' },
  { stars: 8, tr: 'Her koşu 1 ücretsiz kart yenileme ile başlar', en: 'Every run starts with 1 free shop reroll' },
  { stars: 12, tr: 'Her koşuya rastgele bir özel yetenekle başlarsın', en: 'Start every run with a random exclusive skill' },
];

// ───────────────────────── S-Gear ─────────────────────────
export interface SPerk {
  id: string;
  slot: GearSlot;
  tr: string;
  en: string;
}

export const S_PERKS: SPerk[] = [
  { id: 'sw_open', slot: 'weapon', tr: 'Her dalganın ilk saldırısı ×2', en: 'First attack each wave ×2' },
  { id: 'sw_bleed', slot: 'weapon', tr: 'Saldırılar +1 Kanama', en: 'Attacks +1 Bleed' },
  { id: 'sa_shield', slot: 'armor', tr: 'Dalgaya canının %12’si kadar kalkanla başla', en: 'Start waves with a 12% HP shield' },
  { id: 'sa_thorn', slot: 'armor', tr: 'Aldığın hasarın %15’ini yansıt', en: 'Reflect 15% of damage taken' },
  { id: 'sh_guard', slot: 'helm', tr: 'Koşuda 1 kez ölümden dön', en: 'Cheat death once per run' },
  { id: 'sh_heal', slot: 'helm', tr: 'Her dalga başı canının %6’sını yenile', en: 'Heal 6% HP at each wave start' },
  { id: 'sb_dodge', slot: 'boots', tr: '+%8 Kaçınma', en: '+8% Dodge' },
  { id: 'sb_volley', slot: 'boots', tr: 'Dalga başında %50 saldırı hasarlı yaylım', en: 'Wave-start volley for 50% ATK' },
  { id: 'sr_crit', slot: 'ring', tr: '+%10 Kritik şansı', en: '+10% Crit chance' },
  { id: 'sr_poison', slot: 'ring', tr: 'Saldırılar +1 Zehir', en: 'Attacks +1 Poison' },
  { id: 'sm_balls', slot: 'amulet', tr: 'Her koşuya +3 Top', en: '+3 balls every run' },
  { id: 'sm_gold', slot: 'amulet', tr: '+%20 Altın', en: '+20% Gold' },
];

export const S_STONE_COST = 3;

export function canSImbue(item: GearItem | null | undefined): boolean {
  return !!item && (item.rarity === 'legendary' || item.rarity === 'mythic');
}

export function rollSPerk(slot: GearSlot, current?: string): string {
  const pool = S_PERKS.filter((p) => p.slot === slot && p.id !== current);
  return pool[Math.floor(Math.random() * pool.length)].id;
}

export function getSPerk(id: string | undefined): SPerk | undefined {
  return id ? S_PERKS.find((p) => p.id === id) : undefined;
}

export function applySPerk(id: string, b: RunBuild, s: StatusBoosts): void {
  switch (id) {
    case 'sw_open': b.sk.opener += 1; break;
    case 'sw_bleed': s.bleed += 1; break;
    case 'sa_shield': b.sk.waveShield += 0.12; break;
    case 'sa_thorn': b.thornsPct += 0.15; break;
    case 'sh_guard': b.sk.cheatDeath += 1; break;
    case 'sh_heal': b.sk.waveHeal += 0.06; break;
    case 'sb_dodge': b.dodgeChance = Math.min(0.6, b.dodgeChance + 0.08); break;
    case 'sb_volley': b.sk.waveVolley += 0.5; break;
    case 'sr_crit': b.critChance = Math.min(0.9, b.critChance + 0.1); break;
    case 'sr_poison': s.poison += 1; break;
    case 'sm_balls': b.bonusCupBalls += 3; break;
    case 'sm_gold': b.goldBonusPct += 0.2; break;
  }
}
