import { createOwnedGearItem, rollGearRune } from './data';
import type { GearItem, GearSlot, HeroId, OwnedGearItem, QuestId, SaveData, TalentId } from './types';

/**
 * Save "generation". While testing it stays 'test' -> nobody loses progress on updates.
 * On store launch day change it (e.g. to 'launch1'): every player then starts fresh,
 * both the on-device save and the cloud save (new Firestore collection).
 */
export const SAVE_GENERATION: string = 'test';
const SAVE_KEY = SAVE_GENERATION === 'test' ? 'cup_heroes_orig_save_v2' : `kupa_save_${SAVE_GENERATION}`;
/** Firestore collection that holds cloud saves for the current generation. */
export const CLOUD_SAVE_COLLECTION = SAVE_GENERATION === 'test' ? 'players' : `players_${SAVE_GENERATION}`;

function defaultGear(): Record<GearSlot, GearItem> {
  return {
    weapon: { slot: 'weapon', rarity: 'common', level: 1, cards: 0, equipped: true, rune: { stat: 'atk', value: 5 } },
    armor: { slot: 'armor', rarity: 'common', level: 1, cards: 0, equipped: true, rune: { stat: 'armor', value: 3 } },
    helm: { slot: 'helm', rarity: 'common', level: 1, cards: 0, equipped: true, rune: { stat: 'hp', value: 35 } },
    boots: { slot: 'boots', rarity: 'common', level: 1, cards: 0, equipped: true, rune: { stat: 'dodge', value: 3 } },
    ring: { slot: 'ring', rarity: 'common', level: 1, cards: 0, equipped: true, rune: { stat: 'crit', value: 4 } },
    amulet: { slot: 'amulet', rarity: 'common', level: 1, cards: 0, equipped: true, rune: { stat: 'balls', value: 1 } },
  };
}

export function createDefaultSave(): SaveData {
  return {
    playerName: 'KupaAvcısı',
    playerNameSet: false,
    gold: 130,
    gems: 75,
    chapter: 1,
    bestChapter: 1,
    bestStage: 1,
    selectedHero: 'woodie',
    unlockedHeroes: ['woodie'],
    heroLevels: {
      woodie: 1,
      barbarian: 1,
      knight: 1,
      rogue: 1,
      mage: 1,
      heroine: 1,
      dark_knight: 1,
      werewolf: 1,
      reaper: 1,
      toad: 1,
      nightmare: 1,
      dancer: 1,
      sorcerer: 1,
      witch: 1,
    },
    heroCards: {},
    gear: defaultGear(),
    gearBag: [],
    talents: {
      atk: 0,
      hp: 0,
      armor: 0,
      startBalls: 0,
      goldGain: 0,
      crit: 0,
    },
    stats: {
      kills: 0,
      balls: 0,
      cards: 0,
      bosses: 0,
      chests: 0,
    },
    questStage: {
      kills: 0,
      balls: 0,
      cards: 0,
      bosses: 0,
      chests: 0,
    },
    lastDailyClaimDate: '',
    dailyStreak: 0,
    noAdsOwned: false,
    starterPackOwned: false,
    battlePassPremium: false,
    battlePassFreeClaimed: [],
    battlePassPremClaimed: [],
    lang: 'tr',
    soundEnabled: true,
    hapticsEnabled: true,
  };
}

export function resetSave(): SaveData {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore storage issues
  }
  const fresh = createDefaultSave();
  writeSave(fresh);
  return fresh;
}

export function loadSave(): SaveData {
  const def = createDefaultSave();
  try {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('reset') === '1') {
      localStorage.removeItem(SAVE_KEY);
      const cleanUrl = window.location.pathname + window.location.hash;
      window.history.replaceState(null, '', cleanUrl);
      writeSave(def);
      return def;
    }
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const mergedGear = defaultGear();
    const migratedBag: OwnedGearItem[] = Array.isArray(parsed.gearBag) ? [...parsed.gearBag] : [];
    if (parsed.gear) {
      for (const slot of Object.keys(mergedGear) as GearSlot[]) {
        if (parsed.gear[slot]) {
          const item = { ...mergedGear[slot], ...parsed.gear[slot] };
          if (item.equipped === undefined) item.equipped = true;
          if (!item.rune) item.rune = rollGearRune(slot, item.rarity);
          // Migrate legacy invisible card counts into real visible bag items once
          if (!Array.isArray(parsed.gearBag) && item.cards > 0) {
            for (let c = 0; c < item.cards; c++) {
              migratedBag.push(createOwnedGearItem(slot, item.rarity, 1));
            }
            item.cards = 0;
          }
          mergedGear[slot] = item;
        }
      }
    }
    const loaded: SaveData = {
      ...def,
      ...parsed,
      heroLevels: { ...def.heroLevels, ...(parsed.heroLevels as Partial<Record<HeroId, number>>) },
      heroCards: parsed.heroCards && typeof parsed.heroCards === 'object' ? { ...parsed.heroCards } : {},
      gear: mergedGear,
      gearBag: migratedBag,
      talents: { ...def.talents, ...(parsed.talents as Partial<Record<TalentId, number>>) },
      stats: { ...def.stats, ...(parsed.stats as Partial<Record<QuestId, number>>) },
      questStage: { ...def.questStage, ...(parsed.questStage as Partial<Record<QuestId, number>>) },
      unlockedHeroes: Array.isArray(parsed.unlockedHeroes) && parsed.unlockedHeroes.length > 0 ? parsed.unlockedHeroes : def.unlockedHeroes,
      battlePassFreeClaimed: Array.isArray(parsed.battlePassFreeClaimed) ? parsed.battlePassFreeClaimed : [],
      battlePassPremClaimed: Array.isArray(parsed.battlePassPremClaimed) ? parsed.battlePassPremClaimed : [],
    };
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('rich') === '1') {
      loaded.gold = 9_999_999;
      loaded.gems = 99_999;
      const cleanUrl = window.location.pathname + window.location.hash;
      window.history.replaceState(null, '', cleanUrl);
      writeSave(loaded);
    }
    return loaded;
  } catch {
    return def;
  }
}

type SaveListener = (save: SaveData) => void;
const saveListeners: SaveListener[] = [];
/** Called after every local save (used for cloud backup). */
export function onSaveWritten(fn: SaveListener): void {
  saveListeners.push(fn);
}

/** Replace the local save with one restored from the cloud. */
export function overwriteLocalSave(save: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    /* ignore */
  }
}

export function writeSave(save: SaveData): void {
  save.lastSavedAt = Date.now();
  for (const fn of saveListeners) {
    try {
      fn(save);
    } catch {
      /* ignore */
    }
  }
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota issues
  }
}
