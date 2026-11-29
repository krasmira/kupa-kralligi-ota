/**
 * Extra game modes:
 *  - Sonsuz Dalga (endless): waves never end. Every 10 waves the foes get two chapters tougher and
 *    a new random rule joins. Best wave = record, record sets your league.
 *  - Savaş Koşusu (rush): 5 stages × 5 waves. Each stage is harder and adds a rule. Daily seed.
 *  - Meclis Arenası (arena): 3 duels against rival champions scaled to your power. Trophies → league.
 */
import type { GameMode, HeroId } from './types';

export interface League {
  min: number;
  tr: string;
  en: string;
  color: string;
}

export const ENDLESS_LEAGUES: League[] = [
  { min: 0, tr: 'Bronz', en: 'Bronze', color: '#CD7F32' },
  { min: 10, tr: 'Gümüş', en: 'Silver', color: '#CBD5E1' },
  { min: 20, tr: 'Altın', en: 'Gold', color: '#FACC15' },
  { min: 35, tr: 'Elmas', en: 'Diamond', color: '#67E8F9' },
  { min: 50, tr: 'Efsane', en: 'Legend', color: '#F472B6' },
];

export const ARENA_LEAGUES: League[] = [
  { min: 0, tr: 'Bronz', en: 'Bronze', color: '#CD7F32' },
  { min: 300, tr: 'Gümüş', en: 'Silver', color: '#CBD5E1' },
  { min: 700, tr: 'Altın', en: 'Gold', color: '#FACC15' },
  { min: 1200, tr: 'Elmas', en: 'Diamond', color: '#67E8F9' },
  { min: 2000, tr: 'Efsane', en: 'Legend', color: '#F472B6' },
];

export function leagueFor(list: League[], v: number): League {
  let out = list[0];
  for (const l of list) if (v >= l.min) out = l;
  return out;
}

export const RUSH_STAGES = 5;
export const RUSH_WAVES_PER_STAGE = 5;
export const ARENA_ROUNDS = 3;
export const ARENA_DAILY_TICKETS = 5;

export function modeMaxStages(mode: GameMode): number {
  if (mode === 'endless') return 0; // infinite
  if (mode === 'rush') return RUSH_STAGES * RUSH_WAVES_PER_STAGE;
  if (mode === 'arena') return ARENA_ROUNDS;
  return 10;
}

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function daySeed(): number {
  const d = new Date();
  return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
}

/** Rival champions for the arena (names are flavour; look = a hero). */
export const RIVAL_NAMES: Array<[string, string]> = [
  ['Demir Yumruk', 'Iron Fist'], ['Kara Gölge', 'Black Shade'], ['Fırtına Gözü', 'Storm Eye'],
  ['Kızıl Diken', 'Red Thorn'], ['Ay Bekçisi', 'Moon Warden'], ['Kül Kraliçesi', 'Ash Queen'],
  ['Taş Yürek', 'Stoneheart'], ['Gece Kuşu', 'Nightbird'], ['Altın Pençe', 'Golden Claw'],
];

export interface ModeInfo {
  id: Exclude<GameMode, 'chapters'>;
  tr: string;
  en: string;
  descTr: string;
  descEn: string;
  unlockChapter: number;
}

export const MODE_LIST: ModeInfo[] = [
  { id: 'endless', tr: 'Sonsuz Dalga', en: 'Endless Waves', descTr: 'Dalgalar bitmez. Her 10 dalgada düşmanlar güçlenir, yeni kural eklenir. Rekorun ligini belirler.', descEn: 'Waves never end. Every 10 waves foes grow stronger and a new rule joins. Your record sets your league.', unlockChapter: 4 },
  { id: 'rush', tr: 'Savaş Koşusu', en: 'Battle Rush', descTr: '5 aşama × 5 dalga. Her aşama daha zor ve bir kural daha ekler. Kurallar her gün değişir.', descEn: '5 stages × 5 waves. Each stage is harder and adds another rule. Rules change daily.', unlockChapter: 6 },
  { id: 'arena', tr: 'Meclis Arenası', en: 'Council Arena', descTr: 'Gücüne göre ayarlanan 3 rakip şampiyonla düello. Kazan, kupa topla, ligde yüksel.', descEn: 'Duel 3 rival champions scaled to your power. Win trophies and climb the league.', unlockChapter: 8 },
];

export function pickRivalHero(seed: number, exclude: HeroId): HeroId {
  const all: HeroId[] = ['woodie', 'barbarian', 'knight', 'rogue', 'mage', 'heroine', 'dark_knight', 'werewolf', 'reaper', 'toad', 'nightmare', 'dancer', 'sorcerer', 'witch'];
  const pool = all.filter((h) => h !== exclude);
  return pool[Math.abs(seed) % pool.length];
}
