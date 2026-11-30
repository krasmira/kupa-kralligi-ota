/**
 * Weapon classes + unique (named) weapons.
 * Archers carry ARROWS, casters carry MANA CRYSTALS, everyone else a blade — same slot, own art & name.
 * Legendary/Mythic weapons can roll a unique: a passive + its own ultimate (replaces the SÜPER attack).
 */
import type { HeroId, RunBuild } from './types';

export type WeaponClass = 'blade' | 'bow' | 'staff';

const BOW: HeroId[] = ['woodie'];
const STAFF: HeroId[] = ['mage', 'sorcerer', 'witch'];

export function weaponClassOf(hero: HeroId | string): WeaponClass {
  if (BOW.includes(hero as HeroId)) return 'bow';
  if (STAFF.includes(hero as HeroId)) return 'staff';
  return 'blade';
}

export const WEAPON_SLOT_NAMES: Record<WeaponClass, [string, string]> = {
  blade: ['Silah', 'Weapon'],
  bow: ['Oklar', 'Arrows'],
  staff: ['Mana Kristali', 'Mana Crystal'],
};

/** Art file prefix for the weapon slot (assets/gear/<prefix>_<rarity>.png) */
export function weaponArtPrefix(c: WeaponClass): string {
  return c === 'bow' ? 'quiver' : c === 'staff' ? 'crystal' : 'weapon';
}

export type UniqueId = 'blood' | 'frost' | 'storm' | 'sun';

export interface UniqueDef {
  id: UniqueId;
  names: Record<WeaponClass, [string, string]>;
  passiveTr: string;
  passiveEn: string;
  ultTr: string;
  ultEn: string;
  ultDescTr: string;
  ultDescEn: string;
  color: string;
  apply: (b: RunBuild) => void;
}

export const UNIQUES: Record<UniqueId, UniqueDef> = {
  blood: {
    id: 'blood',
    names: { blade: ['Kan Kılıcı', 'Blood Sword'], bow: ['Kan Okları', 'Blood Arrows'], staff: ['Kan Kristali', 'Blood Crystal'] },
    passiveTr: 'Vuruşların %10 can çalar', passiveEn: 'Hits steal 10% as HP',
    ultTr: 'KAN BEDELİ', ultEn: 'BLOOD PRICE',
    ultDescTr: 'Canının %30’unu feda et, tüm düşmanlara ×5 hasar vur', ultDescEn: 'Sacrifice 30% of your HP to hit every foe for ×5',
    color: '#EF4444',
    apply: (b) => { b.lifestealPct += 0.1; },
  },
  frost: {
    id: 'frost',
    names: { blade: ['Ayaz Dişi', 'Frost Fang'], bow: ['Buz Okları', 'Ice Arrows'], staff: ['Buzul Kristali', 'Glacier Crystal'] },
    passiveTr: 'Vuruşların %10 dondurur', passiveEn: 'Hits freeze 10% of the time',
    ultTr: 'MUTLAK SIFIR', ultEn: 'ABSOLUTE ZERO',
    ultDescTr: 'Tüm düşmanları dondur ve ×3 hasar vur', ultDescEn: 'Freeze every foe and hit them for ×3',
    color: '#67E8F9',
    apply: (b) => { b.freezeChance = Math.min(0.7, b.freezeChance + 0.1); },
  },
  storm: {
    id: 'storm',
    names: { blade: ['Fırtına Kılıcı', 'Storm Blade'], bow: ['Yıldırım Okları', 'Thunder Arrows'], staff: ['Fırtına Kristali', 'Storm Crystal'] },
    passiveTr: '+%8 kritik şansı', passiveEn: '+8% crit chance',
    ultTr: 'YILDIRIM YAĞMURU', ultEn: 'THUNDER RAIN',
    ultDescTr: 'Rastgele düşmanlara 7 yıldırım düşür (her biri ×1.3)', ultDescEn: 'Drop 7 lightning bolts on random foes (×1.3 each)',
    color: '#FDE047',
    apply: (b) => { b.critChance = Math.min(0.9, b.critChance + 0.08); },
  },
  sun: {
    id: 'sun',
    names: { blade: ['Güneş Çekici', 'Sun Hammer'], bow: ['Güneş Okları', 'Sun Arrows'], staff: ['Güneş Kristali', 'Sun Crystal'] },
    passiveTr: '+%12 saldırı', passiveEn: '+12% ATK',
    ultTr: 'GÜNEŞ PATLAMASI', ultEn: 'SOLAR FLARE',
    ultDescTr: 'En güçlü düşmana ×6 hasar ve onu sersemlet', ultDescEn: 'Hit the strongest foe for ×6 and stun it',
    color: '#FB923C',
    apply: (b) => { b.atkMult += 0.12; },
  },
};

export function uniqueName(id: string | undefined, hero: HeroId | string, tr: boolean): string | null {
  const u = id ? UNIQUES[id as UniqueId] : undefined;
  if (!u) return null;
  return u.names[weaponClassOf(hero)][tr ? 0 : 1];
}

/** 30% of Legendary/Mythic weapons are uniques. */
export function rollUnique(slot: string, rarity: string): UniqueId | undefined {
  if (slot !== 'weapon' || (rarity !== 'legendary' && rarity !== 'mythic')) return undefined;
  if (Math.random() > 0.3) return undefined;
  const ids = Object.keys(UNIQUES) as UniqueId[];
  return ids[Math.floor(Math.random() * ids.length)];
}
