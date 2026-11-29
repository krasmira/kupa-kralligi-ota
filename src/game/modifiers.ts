/**
 * Chapter modifiers ("bölüm kuralları") + enemy behaviours.
 *
 * Every chapter from 3 on gets one rule (two from chapter 16 on), picked deterministically from
 * the chapter number so a replay has the same rules. Rules either change numbers for the whole
 * chapter or hand every foe a behaviour. Elites and bosses also roll their own behaviour.
 */
import type { CombatEnemy } from './types';

export type Behaviour = 'explode' | 'deathheal' | 'avenge' | 'aura' | 'counter' | 'frenzy';

export const BEHAVIOUR_INFO: Record<Behaviour, { tr: string; en: string; color: string; glyph: string }> = {
  explode: { tr: 'Ölünce patlar', en: 'Explodes on death', color: '#DC2626', glyph: '✹' },
  deathheal: { tr: 'Ölünce dostlarını iyileştirir', en: 'Heals allies on death', color: '#16A34A', glyph: '+' },
  avenge: { tr: 'Dostu ölünce öfkelenir', en: 'Enrages when an ally dies', color: '#B91C1C', glyph: '▲' },
  aura: { tr: 'Dostlarına +%20 saldırı aurası', en: '+20% attack aura for allies', color: '#7C3AED', glyph: '◎' },
  counter: { tr: 'Vurulunca %25 karşılık verir', en: '25% chance to strike back when hit', color: '#EA580C', glyph: '↺' },
  frenzy: { tr: 'Canı azalınca kudurur (+%40)', en: 'Frenzies at low HP (+40%)', color: '#BE123C', glyph: '!' },
};

export interface ChapterModifier {
  id: string;
  nameTr: string;
  nameEn: string;
  descTr: string;
  descEn: string;
  /** true = good for the player */
  positive?: boolean;
  /** Behaviour every foe gets */
  give?: Behaviour;
  enemyHpMult?: number;
  enemyAtkMult?: number;
  goldMult?: number;
  heroAtkMult?: number;
  heroHpMult?: number;
  critDelta?: number;
  /** % of hero max HP lost at the start of each hero turn */
  turnDrain?: number;
  lifestealMult?: number;
  /** extra balls per kill */
  ballsPerKill?: number;
}

export const MODIFIERS: ChapterModifier[] = [
  { id: 'volatile', nameTr: 'Barut Fıçısı', nameEn: 'Powder Keg', descTr: 'Tüm düşmanlar ölünce patlar.', descEn: 'All foes explode on death.', give: 'explode' },
  { id: 'medics', nameTr: 'Sahra Şifacıları', nameEn: 'Field Medics', descTr: 'Ölen düşman dostlarını iyileştirir.', descEn: 'Dying foes heal their allies.', give: 'deathheal' },
  { id: 'vengeful', nameTr: 'Kan Davası', nameEn: 'Blood Feud', descTr: 'Bir düşman ölünce diğerleri öfkelenir.', descEn: 'When a foe dies the others enrage.', give: 'avenge' },
  { id: 'spiked', nameTr: 'Dikenli Zırhlar', nameEn: 'Spiked Armor', descTr: 'Düşmanlar vurulunca karşılık verebilir.', descEn: 'Foes may strike back when hit.', give: 'counter' },
  { id: 'berserk', nameTr: 'Kudurmuş Sürü', nameEn: 'Rabid Pack', descTr: 'Canı azalan düşmanlar +%40 vurur.', descEn: 'Wounded foes hit +40% harder.', give: 'frenzy' },
  { id: 'ironhide', nameTr: 'Demir Deri', nameEn: 'Ironhide', descTr: 'Düşmanlar +%25 can, ama +%40 altın.', descEn: 'Foes +25% HP, but +40% gold.', enemyHpMult: 1.25, goldMult: 1.4 },
  { id: 'fog', nameTr: 'Kör Sis', nameEn: 'Blinding Fog', descTr: 'Kritik şansı −%10, her öldürme +1 top.', descEn: 'Crit chance −10%, +1 ball per kill.', critDelta: -0.1, ballsPerKill: 1 },
  { id: 'cursed', nameTr: 'Lanetli Toprak', nameEn: 'Cursed Ground', descTr: 'Her tur canının %3’ünü kaybedersin; can çalma ×2.', descEn: 'Lose 3% HP each turn; lifesteal ×2.', turnDrain: 0.03, lifestealMult: 2 },
  { id: 'glass', nameTr: 'Cam Kılıç', nameEn: 'Glass Blade', descTr: 'Saldırın +%30, canın −%20.', descEn: 'Your ATK +30%, your HP −20%.', heroAtkMult: 1.3, heroHpMult: 0.8 },
  { id: 'brutes', nameTr: 'Vahşi Güç', nameEn: 'Brute Force', descTr: 'Düşmanlar +%20 vurur, −%10 can.', descEn: 'Foes hit +20% harder, −10% HP.', enemyAtkMult: 1.2, enemyHpMult: 0.9 },
  { id: 'gold_rain', nameTr: 'Altın Yağmuru', nameEn: 'Gold Rain', descTr: 'Bu bölümde +%60 altın!', descEn: '+60% gold in this chapter!', goldMult: 1.6, positive: true },
  { id: 'warlord', nameTr: 'Savaş Beyi', nameEn: 'Warlord', descTr: 'Elit düşmanlar dostlarına saldırı aurası verir.', descEn: 'Elites give allies an attack aura.' },
];

function hash(n: number): number {
  let x = (n * 2654435761) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519) >>> 0;
  x ^= x >>> 13;
  return x >>> 0;
}

/** Rules for a chapter (deterministic). Chapters 1–2 are clean for new players. */
export function getChapterModifiers(chapter: number): ChapterModifier[] {
  if (chapter < 3) return [];
  const count = chapter >= 16 ? 2 : 1;
  const out: ChapterModifier[] = [];
  let i = 0;
  while (out.length < count && i < 20) {
    const m = MODIFIERS[hash(chapter * 31 + i * 7) % MODIFIERS.length];
    if (!out.includes(m)) out.push(m);
    i++;
  }
  return out;
}

/** Random rules for endless / rush modes. */
export function randomModifiers(seed: number, count: number): ChapterModifier[] {
  const out: ChapterModifier[] = [];
  let i = 0;
  while (out.length < count && i < 30) {
    const m = MODIFIERS[hash(seed * 97 + i * 13) % MODIFIERS.length];
    if (!out.includes(m)) out.push(m);
    i++;
  }
  return out;
}

const ELITE_POOL: Behaviour[] = ['aura', 'avenge', 'counter', 'frenzy', 'deathheal', 'explode'];

/** Give foes their behaviours for this wave. */
export function decorateEnemies(enemies: CombatEnemy[], mods: ChapterModifier[], chapter: number, stage: number): void {
  for (const e of enemies) {
    const bh = new Set<Behaviour>(e.bh ?? []);
    for (const m of mods) if (m.give) bh.add(m.give);
    const elite = e.isBoss || e.scale >= 1.1;
    if (mods.some((m) => m.id === 'warlord') && elite) bh.add('aura');
    // From chapter 5, elites & bosses roll a personal behaviour
    if (chapter >= 5 && elite) bh.add(ELITE_POOL[hash(chapter * 13 + stage * 5 + e.id) % ELITE_POOL.length]);
    const hpM = mods.reduce((a, m) => a * (m.enemyHpMult ?? 1), 1);
    const atkM = mods.reduce((a, m) => a * (m.enemyAtkMult ?? 1), 1);
    if (hpM !== 1) {
      e.maxHp = Math.max(1, Math.round(e.maxHp * hpM));
      e.hp = e.maxHp;
    }
    if (atkM !== 1) e.atk = Math.max(1, Math.round(e.atk * atkM));
    e.bh = [...bh];
  }
}

export function has(e: CombatEnemy, b: Behaviour): boolean {
  return !!e.bh && e.bh.includes(b);
}
