/**
 * Status-effect system (hero signature mechanics).
 *
 * Every hero applies one or two signature statuses on hit. Statuses live on the enemy (`e.st`)
 * and tick at the start of that enemy's turn.
 *
 *  - Bleed  : stacks build up; at the threshold (normal 5 / elite 7 / boss 10) the foe starts
 *             BLEEDING for 2 turns and takes ×1.75 damage. Stacks reset.
 *  - Poison : each stack deals a slice of hero ATK at the foe's turn start, then −1 stack.
 *  - Burn   : (legacy `e.burning`) damage over time, handled in the engine.
 *  - Chill  : fills a 0..100 bar; when full the foe FREEZES (skips a turn, takes bonus dmg).
 *  - Stun   : skips the foe's next turn(s).
 *  - Blind  : the foe's attacks miss 50% of the time while it lasts (turns).
 *  - Root   : the foe can't step forward and takes +30% damage (turns).
 */
import type { CombatEnemy, HeroId } from './types';

export interface EnemyStatus {
  bleed: number;
  bleedTurns: number;
  poison: number;
  chill: number;
  stun: number;
  blind: number;
  root: number;
}

export function st(e: CombatEnemy): EnemyStatus {
  if (!e.st) e.st = { bleed: 0, bleedTurns: 0, poison: 0, chill: 0, stun: 0, blind: 0, root: 0 };
  return e.st;
}

export function bleedThreshold(e: CombatEnemy): number {
  if (e.isBoss) return 10;
  return e.scale >= 1.15 ? 7 : 5;
}

export const BLEED_MULT = 1.75;
export const ROOT_MULT = 1.3;
export const POISON_ATK_PER_STACK = 0.14;

/** What a hero's normal hits apply. Chances are 0..1, stacks/amounts are per hit. */
export interface HeroStatusKit {
  bleed?: number;
  poison?: number;
  burn?: number;
  chill?: number;
  stunChance?: number;
  blindChance?: number;
  rootChance?: number;
  /** Extra rule text */
  titleTr: string;
  titleEn: string;
  descTr: string;
  descEn: string;
}

export const HERO_STATUS: Record<HeroId, HeroStatusKit> = {
  woodie: {
    bleed: 1,
    stunChance: 0.08,
    titleTr: 'Dikenli Ok',
    titleEn: 'Barbed Arrow',
    descTr: 'Okları +1 Kanama yükü bırakır, %8 şansla sersemletir.',
    descEn: 'Arrows add +1 Bleed stack, 8% chance to stun.',
  },
  barbarian: {
    stunChance: 0.18,
    bleed: 1,
    titleTr: 'Yer Sarsan',
    titleEn: 'Earthshaker',
    descTr: '%18 şansla sersemletir, her vuruş +1 Kanama.',
    descEn: '18% chance to stun, every hit +1 Bleed.',
  },
  knight: {
    stunChance: 0.22,
    titleTr: 'Kalkan Darbesi',
    titleEn: 'Shield Bash',
    descTr: '%22 şansla düşmanı 1 tur sersemletir.',
    descEn: '22% chance to stun the foe for 1 turn.',
  },
  rogue: {
    bleed: 2,
    titleTr: 'Kesik Bıçak',
    titleEn: 'Serrated Blade',
    descTr: 'Her vuruş +2 Kanama. Kanayan düşman ×1.75 hasar alır.',
    descEn: 'Each hit +2 Bleed. Bleeding foes take ×1.75 damage.',
  },
  mage: {
    chill: 34,
    titleTr: 'Ayaz',
    titleEn: 'Frostbite',
    descTr: 'Her vuruş Soğuk barını doldurur; dolunca düşman donar.',
    descEn: 'Each hit fills the Chill bar; when full the foe freezes.',
  },
  heroine: {
    burn: 1,
    bleed: 1,
    titleTr: 'Kızıl Kılıç',
    titleEn: 'Crimson Edge',
    descTr: 'Vuruşlar +1 Yanık ve +1 Kanama bırakır.',
    descEn: 'Hits add +1 Burn and +1 Bleed.',
  },
  dark_knight: {
    blindChance: 0.3,
    bleed: 1,
    titleTr: 'Karanlık Perde',
    titleEn: 'Dark Veil',
    descTr: '%30 şansla Körlük (düşman %50 ıska geçer), +1 Kanama.',
    descEn: '30% chance to Blind (foe misses 50%), +1 Bleed.',
  },
  werewolf: {
    bleed: 2,
    rootChance: 0.12,
    titleTr: 'Parçalayan Pençe',
    titleEn: 'Rending Claw',
    descTr: '+2 Kanama, %12 şansla düşmanı yere çiviler (Kök).',
    descEn: '+2 Bleed, 12% chance to pin the foe (Root).',
  },
  reaper: {
    poison: 1,
    chill: 18,
    titleTr: 'Ölüm Soluğu',
    titleEn: 'Death Breath',
    descTr: '+1 Zehir ve Soğuk barını doldurur.',
    descEn: '+1 Poison and fills the Chill bar.',
  },
  toad: {
    poison: 2,
    rootChance: 0.2,
    titleTr: 'Bataklık Salyası',
    titleEn: 'Swamp Slime',
    descTr: '+2 Zehir, %20 şansla Kök (ilerleyemez, +%30 hasar alır).',
    descEn: '+2 Poison, 20% chance to Root (can’t advance, +30% dmg taken).',
  },
  nightmare: {
    burn: 1,
    stunChance: 0.1,
    titleTr: 'Cehennem Nalı',
    titleEn: 'Hellfire Hooves',
    descTr: '+1 Yanık, %10 şansla sersemletir.',
    descEn: '+1 Burn, 10% chance to stun.',
  },
  dancer: {
    blindChance: 0.35,
    titleTr: 'Göz Alıcı',
    titleEn: 'Dazzle',
    descTr: '%35 şansla Körlük: düşmanın saldırıları %50 ıska geçer.',
    descEn: '35% chance to Blind: foe attacks miss 50%.',
  },
  sorcerer: {
    poison: 1,
    stunChance: 0.12,
    titleTr: 'Lanet Dokunuşu',
    titleEn: 'Cursed Touch',
    descTr: '+1 Zehir, %12 şansla sersemletir.',
    descEn: '+1 Poison, 12% chance to stun.',
  },
  witch: {
    poison: 1,
    burn: 1,
    titleTr: 'Kazan Kaynıyor',
    titleEn: 'Boiling Cauldron',
    descTr: 'Vuruşlar +1 Zehir ve +1 Yanık bırakır.',
    descEn: 'Hits add +1 Poison and +1 Burn.',
  },
};

/** Bonus multipliers a hero's run build can add on top of the kit (from shop cards / modifiers). */
export interface StatusBoosts {
  bleed: number;
  poison: number;
  chill: number;
  stun: number;
  blind: number;
  poisonDmg: number;
  /** Fraction of every hit added as true damage (ignores armour & shields) */
  trueDmg: number;
  /** 0..0.9: enemies heal this much less (regen, healers, vampires, lifesteal, death-heal) */
  antiHeal: number;
  /** Chance per hero turn for +1 shot; also speeds the fight up */
  haste: number;
}

export function emptyBoosts(): StatusBoosts {
  return { bleed: 0, poison: 0, chill: 0, stun: 0, blind: 0, poisonDmg: 0, trueDmg: 0, antiHeal: 0, haste: 0 };
}
