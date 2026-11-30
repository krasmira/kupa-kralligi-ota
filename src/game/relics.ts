/**
 * Run relics — items that drop or are sold during a run (gone when the run ends).
 * Every relic has a real upside AND a cost, so "take it or leave it?" is a real choice.
 */
import type { RunBuild } from './types';

export type RelicId =
  | 'blood_sword'
  | 'glass_armor'
  | 'wind_boots'
  | 'cursed_ring'
  | 'holy_charm'
  | 'berserk_helm'
  | 'frost_amulet'
  | 'gambler_coin'
  | 'thorn_mail'
  | 'vampire_fang';

export interface RelicDef {
  id: RelicId;
  icon: string; // gear art: ./assets/gear/<icon>.png
  hue: number; // hue-rotate for the art (deg)
  nameTr: string;
  nameEn: string;
  plusTr: string;
  plusEn: string;
  minusTr: string;
  minusEn: string;
  /** apply to the run build; may also change max HP via the returned multiplier */
  apply: (b: RunBuild) => number;
  price: number; // balls at the secret merchant
}

export const RELICS: RelicDef[] = [
  {
    id: 'blood_sword', icon: 'weapon_mythic', hue: 0, price: 40,
    nameTr: 'Kan Kılıcı', nameEn: 'Blood Sword',
    plusTr: '+%25 saldırı, vuruşların %12 can çalar', plusEn: '+25% ATK, hits steal 12% as HP',
    minusTr: 'Azami can -%15', minusEn: 'Max HP -15%',
    apply: (b) => { b.atkMult += 0.25; b.lifestealPct += 0.12; return 0.85; },
  },
  {
    id: 'glass_armor', icon: 'armor_epic', hue: 160, price: 30,
    nameTr: 'Cam Zırh', nameEn: 'Glass Armor',
    plusTr: '+%22 zırh', plusEn: '+22% armor',
    minusTr: 'Kaçınma -%5, kritik -%5', minusEn: 'Dodge -5%, crit -5%',
    apply: (b) => { b.armorPct = Math.min(0.8, b.armorPct + 0.22); b.dodgeChance = Math.max(0, b.dodgeChance - 0.05); b.critChance = Math.max(0, b.critChance - 0.05); return 1; },
  },
  {
    id: 'wind_boots', icon: 'boots_legendary', hue: 120, price: 28,
    nameTr: 'Rüzgâr Çizmesi', nameEn: 'Wind Boots',
    plusTr: '+%14 kaçınma', plusEn: '+14% dodge',
    minusTr: 'Saldırı -%6', minusEn: 'ATK -6%',
    apply: (b) => { b.dodgeChance = Math.min(0.7, b.dodgeChance + 0.14); b.atkMult = Math.max(0.3, b.atkMult - 0.06); return 1; },
  },
  {
    id: 'cursed_ring', icon: 'ring_mythic', hue: 250, price: 35,
    nameTr: 'Lanetli Yüzük', nameEn: 'Cursed Ring',
    plusTr: '+%60 kritik hasarı, +%8 kritik şansı', plusEn: '+60% crit damage, +8% crit chance',
    minusTr: 'Azami can -%12', minusEn: 'Max HP -12%',
    apply: (b) => { b.critMult += 0.6; b.critChance = Math.min(0.9, b.critChance + 0.08); return 0.88; },
  },
  {
    id: 'holy_charm', icon: 'amulet_legendary', hue: 0, price: 32,
    nameTr: 'Kutsal Muska', nameEn: 'Holy Charm',
    plusTr: 'Azami can +%30', plusEn: 'Max HP +30%',
    minusTr: 'Saldırı -%8', minusEn: 'ATK -8%',
    apply: (b) => { b.atkMult = Math.max(0.3, b.atkMult - 0.08); return 1.3; },
  },
  {
    id: 'berserk_helm', icon: 'helm_mythic', hue: 330, price: 36,
    nameTr: 'Çılgın Miğfer', nameEn: 'Berserker Helm',
    plusTr: '+%40 saldırı', plusEn: '+40% ATK',
    minusTr: 'Zırh -%15, azami can -%10', minusEn: 'Armor -15%, max HP -10%',
    apply: (b) => { b.atkMult += 0.4; b.armorPct = Math.max(0, b.armorPct - 0.15); return 0.9; },
  },
  {
    id: 'frost_amulet', icon: 'amulet_epic', hue: 180, price: 26,
    nameTr: 'Ayaz Kolyesi', nameEn: 'Frost Amulet',
    plusTr: 'Vuruşların %18 dondurur', plusEn: 'Hits freeze 18% of the time',
    minusTr: 'Kritik hasarı -%20', minusEn: 'Crit damage -20%',
    apply: (b) => { b.freezeChance = Math.min(0.7, b.freezeChance + 0.18); b.critMult = Math.max(1.1, b.critMult - 0.2); return 1; },
  },
  {
    id: 'gambler_coin', icon: 'ring_legendary', hue: 40, price: 20,
    nameTr: 'Kumarbaz Parası', nameEn: "Gambler's Coin",
    plusTr: '+%50 altın, vuruşta +1 top', plusEn: '+50% gold, +1 ball per hit',
    minusTr: 'Zırh -%8', minusEn: 'Armor -8%',
    apply: (b) => { b.goldBonusPct += 0.5; b.ballsOnHit += 1; b.armorPct = Math.max(0, b.armorPct - 0.08); return 1; },
  },
  {
    id: 'thorn_mail', icon: 'armor_mythic', hue: 90, price: 30,
    nameTr: 'Dikenli Zırh', nameEn: 'Thorn Mail',
    plusTr: 'Sana vuranlar hasarın %45’ini geri alır', plusEn: 'Attackers take 45% of their damage back',
    minusTr: 'Kaçınma -%6', minusEn: 'Dodge -6%',
    apply: (b) => { b.thornsPct += 0.45; b.dodgeChance = Math.max(0, b.dodgeChance - 0.06); return 1; },
  },
  {
    id: 'vampire_fang', icon: 'amulet_mythic', hue: 300, price: 34,
    nameTr: 'Vampir Dişi', nameEn: 'Vampire Fang',
    plusTr: 'Vuruşların %20 can çalar', plusEn: 'Hits steal 20% as HP',
    minusTr: 'Saldırı -%10', minusEn: 'ATK -10%',
    apply: (b) => { b.lifestealPct += 0.2; b.atkMult = Math.max(0.3, b.atkMult - 0.1); return 1; },
  },
];

export function getRelic(id: string): RelicDef | undefined {
  return RELICS.find((r) => r.id === id);
}

export function randomRelics(n: number, exclude: string[]): RelicDef[] {
  const pool = RELICS.filter((r) => !exclude.includes(r.id));
  const out: RelicDef[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}

/** Mystery potion outcomes (unknown until you drink). weight: chance share. */
export interface PotionOutcome {
  id: string;
  weight: number;
  good: boolean;
  tr: string;
  en: string;
}
export const POTION_OUTCOMES: PotionOutcome[] = [
  { id: 'atk', weight: 18, good: true, tr: 'Damarlarında ateş! +%30 saldırı.', en: 'Fire in your veins! +30% ATK.' },
  { id: 'hp', weight: 16, good: true, tr: 'Kalbin taş gibi! Azami can +%35.', en: 'Heart of stone! Max HP +35%.' },
  { id: 'heal', weight: 14, good: true, tr: 'Tüm yaraların kapandı! Can tamamen doldu.', en: 'Every wound closes! Full heal.' },
  { id: 'crit', weight: 12, good: true, tr: 'Gözlerin keskinleşti! +%15 kritik şansı.', en: 'Eagle eyes! +15% crit chance.' },
  { id: 'steal', weight: 10, good: true, tr: 'Vampir iksiri! Vuruşların %10 can çalar.', en: 'Vampire brew! Hits steal 10% as HP.' },
  { id: 'gold', weight: 8, good: true, tr: 'Altın kustun! (Evet, gerçekten.)', en: 'You coughed up gold! (Yes, really.)' },
  { id: 'poison', weight: 12, good: false, tr: 'Zehir! Canının %30’unu kaybettin.', en: 'Poison! You lost 30% of your HP.' },
  { id: 'weak', weight: 6, good: false, tr: 'Kollar ağırlaştı… -%12 saldırı.', en: 'Heavy arms… -12% ATK.' },
  { id: 'frog', weight: 4, good: false, tr: 'Bir anlığına kurbağa oldun! Ceplerinden top düştü (-10 top).', en: 'You turned into a frog for a moment! Dropped 10 balls.' },
];

export function rollPotion(): PotionOutcome {
  const total = POTION_OUTCOMES.reduce((a, o) => a + o.weight, 0);
  let r = Math.random() * total;
  for (const o of POTION_OUTCOMES) {
    r -= o.weight;
    if (r <= 0) return o;
  }
  return POTION_OUTCOMES[0];
}
