/** Turn-based 1v1 duel logic (clan PvP). Pure state machine, no DOM. */

export interface Duelist {
  name: string;
  heroId: string;
  maxHp: number;
  hp: number;
  atk: number;
  armorPct: number;
  energy: number; // 0..100
  guarding: boolean;
}

export type StrikeGrade = 'perfect' | 'good' | 'miss' | 'super';

export interface DuelLogEntry {
  actor: 'me' | 'opp';
  kind: 'hit' | 'guard';
  grade?: StrikeGrade;
  dmg?: number;
  heal?: number;
  blocked?: boolean;
}

export const DUEL_MAX_TURNS = 24;

export function makeDuelist(name: string, heroId: string, maxHp: number, atk: number, armorPct: number): Duelist {
  // Duel scale: keep fights ~6-10 swings regardless of progression
  const hp = Math.max(120, Math.round(maxHp));
  return { name, heroId, maxHp: hp, hp, atk: Math.max(8, Math.round(atk)), armorPct: Math.min(0.6, Math.max(0, armorPct)), energy: 0, guarding: false };
}

export function gradeFromCursor(x: number): StrikeGrade {
  const d = Math.abs(x - 0.5);
  if (d <= 0.1) return 'perfect';
  if (d <= 0.25) return 'good';
  return 'miss';
}

const MULT: Record<StrikeGrade, number> = { perfect: 1.7, good: 1.1, miss: 0.5, super: 2.5 };

/** Damage scaled so that a typical duel takes several turns (HP-relative). */
function rawDamage(att: Duelist, def: Duelist, grade: StrikeGrade): number {
  const base = att.atk * 0.55 + def.maxHp * 0.07;
  const rnd = 0.9 + Math.random() * 0.2;
  let dmg = base * MULT[grade] * rnd * (1 - def.armorPct * 0.6);
  if (def.guarding) dmg *= 0.45;
  return Math.max(1, Math.round(dmg));
}

export function strike(att: Duelist, def: Duelist, grade: StrikeGrade, actor: 'me' | 'opp'): DuelLogEntry {
  if (grade === 'super') att.energy = 0;
  const blocked = def.guarding;
  const dmg = rawDamage(att, def, grade);
  def.hp = Math.max(0, def.hp - dmg);
  def.guarding = false;
  if (grade !== 'super') att.energy = Math.min(100, att.energy + (grade === 'perfect' ? 40 : grade === 'good' ? 28 : 14));
  def.energy = Math.min(100, def.energy + 12);
  return { actor, kind: 'hit', grade, dmg, blocked };
}

export function guard(self: Duelist, actor: 'me' | 'opp'): DuelLogEntry {
  self.guarding = true;
  const heal = Math.round(self.maxHp * 0.06);
  self.hp = Math.min(self.maxHp, self.hp + heal);
  self.energy = Math.min(100, self.energy + 18);
  return { actor, kind: 'guard', heal };
}

/** Simple opponent brain: super when ready, guard sometimes when low, otherwise a skill-weighted swing. */
export function aiTurn(ai: Duelist, foe: Duelist): DuelLogEntry {
  ai.guarding = false;
  if (ai.energy >= 100) return strike(ai, foe, 'super', 'opp');
  if (ai.hp < ai.maxHp * 0.35 && Math.random() < 0.3) return guard(ai, 'opp');
  const r = Math.random();
  const grade: StrikeGrade = r < 0.27 ? 'perfect' : r < 0.78 ? 'good' : 'miss';
  return strike(ai, foe, grade, 'opp');
}
