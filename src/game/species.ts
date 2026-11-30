/**
 * Enemy species (Kupa Krallığı bestiary) — every one a different creature.
 * Each species re-uses one of the game's pixel-art enemy sprites ("look"), recoloured
 * with a themed tint and given its own name, stats and a combat trait — so every
 * season and every few chapters brings new foes instead of the same four mobs.
 */
import type { EnemyKind } from './types';

export type CombatRole = 'goblin' | 'skeleton' | 'orc' | 'imp';
export type SpeciesTrait = 'none' | 'armored' | 'regen' | 'vampire' | 'frenzy' | 'thorns' | 'swift' | 'brute' | 'shield' | 'healer' | 'bomber';

interface Look {
  kind: EnemyKind;
  chapter: number;
  bScale: number;
  yLift?: number;
  /** Hand-drawn TinyRPG monster sheet (see monsters.ts). */
  art?: string;
}

const LOOKS: Record<string, Look> = {
  // Boss art
  bGolem1: { kind: 'boss_golem', chapter: 1, bScale: 0.56 },
  bTroll1: { kind: 'boss_troll', chapter: 1, bScale: 0.62 },
  bOgre2: { kind: 'boss_golem', chapter: 16, bScale: 0.48 },
  bTroll2: { kind: 'boss_troll', chapter: 16, bScale: 0.5 },
  bHell3: { kind: 'boss_golem', chapter: 31, bScale: 0.42 },
  bTroll3: { kind: 'boss_troll', chapter: 31, bScale: 0.5 },
  bDemon4: { kind: 'boss_golem', chapter: 46, bScale: 0.48 },
  bTroll4: { kind: 'boss_troll', chapter: 46, bScale: 0.5 },
  bDragon5: { kind: 'boss_golem', chapter: 61, bScale: 0.46 },
  bTroll5: { kind: 'boss_troll', chapter: 61, bScale: 0.5, yLift: 4 },
  bBeh6: { kind: 'boss_golem', chapter: 76, bScale: 0.42 },
  bTroll6: { kind: 'boss_troll', chapter: 76, bScale: 0.5 },
  bWyrm7: { kind: 'boss_golem', chapter: 91, bScale: 0.46 },
  bTroll7: { kind: 'boss_troll', chapter: 91, bScale: 0.5, yLift: 4 },
  boar: { kind: 'goblin', chapter: 1, bScale: 0.85 },
  snail: { kind: 'skeleton', chapter: 1, bScale: 0.85 },
  bee: { kind: 'imp', chapter: 1, bScale: 0.72, yLift: 12 },
  wboar: { kind: 'orc', chapter: 1, bScale: 0.82 },
  ogreIce: { kind: 'orc', chapter: 16, bScale: 0.52 },
  hound: { kind: 'goblin', chapter: 31, bScale: 0.78 },
  skull: { kind: 'imp', chapter: 31, bScale: 0.62, yLift: 8 },
  ogreLava: { kind: 'orc', chapter: 31, bScale: 0.52 },
  ghost: { kind: 'goblin', chapter: 46, bScale: 0.66, yLift: 4 },
  eye: { kind: 'imp', chapter: 46, bScale: 0.78, yLift: 10 },
  ogreCrypt: { kind: 'orc', chapter: 46, bScale: 0.52 },
  houndPeak: { kind: 'goblin', chapter: 61, bScale: 0.78 },
  ogrePeak: { kind: 'skeleton', chapter: 61, bScale: 0.52 },
  skullPeak: { kind: 'imp', chapter: 61, bScale: 0.62, yLift: 8 },
  demon: { kind: 'orc', chapter: 61, bScale: 0.5, yLift: 4 },
  wolf: { kind: 'goblin', chapter: 76, bScale: 0.62 },
  crow: { kind: 'imp', chapter: 76, bScale: 0.7, yLift: 10 },
  ogreMoss: { kind: 'orc', chapter: 76, bScale: 0.52 },
  merman: { kind: 'goblin', chapter: 91, bScale: 0.8 },
  seabird: { kind: 'imp', chapter: 91, bScale: 0.7, yLift: 10 },
  seaghost: { kind: 'orc', chapter: 91, bScale: 0.62, yLift: 4 },
  // New hand-drawn monsters (TinyRPG battle sprites) — no recolours
  frog: { kind: 'goblin', chapter: 1, bScale: 0.86, art: 'frog' },
  mummy: { kind: 'skeleton', chapter: 1, bScale: 0.76, art: 'mummy' },
  twinOgre: { kind: 'orc', chapter: 1, bScale: 0.6, art: 'twinOgre' },
  slime: { kind: 'skeleton', chapter: 1, bScale: 1, art: 'slime' },
  sorcerer: { kind: 'imp', chapter: 1, bScale: 0.68, art: 'sorcerer' },
  centaur: { kind: 'goblin', chapter: 1, bScale: 0.66, art: 'centaur' },
  redDemon: { kind: 'orc', chapter: 1, bScale: 0.6, art: 'redDemon' },
  fireHaunt: { kind: 'skeleton', chapter: 1, bScale: 0.7, art: 'fireHaunt' },
  leaper: { kind: 'goblin', chapter: 1, bScale: 0.86, art: 'leaper' },
  treant: { kind: 'orc', chapter: 1, bScale: 0.76, art: 'treant' },
  vampire: { kind: 'orc', chapter: 1, bScale: 0.68, art: 'vampire' },
  witch: { kind: 'imp', chapter: 1, bScale: 0.8, art: 'witch' },
};

const TINTS: Record<string, string> = {
  '': '',
  frost: 'hue-rotate(170deg) saturate(0.85) brightness(1.18)',
  fire: 'sepia(0.6) hue-rotate(-30deg) saturate(2.2)',
  shadow: 'hue-rotate(230deg) saturate(1.2) brightness(0.68)',
  poison: 'hue-rotate(85deg) saturate(1.7)',
  gold: 'sepia(0.85) saturate(2.6) hue-rotate(2deg) brightness(1.12)',
  blood: 'hue-rotate(-40deg) saturate(2.1) brightness(0.85)',
  pale: 'grayscale(0.85) brightness(1.32)',
  abyss: 'hue-rotate(185deg) saturate(1.45) brightness(0.82)',
  moss: 'hue-rotate(62deg) saturate(0.7) brightness(0.95)',
  violet: 'hue-rotate(255deg) saturate(1.6)',
};

export interface EnemySpecies {
  id: string;
  season: number;
  intro: number; // season chapter (1..15) where it first appears
  role: CombatRole;
  look: Look;
  tint: string;
  nameTr: string;
  nameEn: string;
  trait: SpeciesTrait;
  hpMult: number;
  atkMult: number;
  scaleMult: number;
}

type Row = [season: number, intro: number, role: CombatRole, look: string, tint: string, nameTr: string, nameEn: string, trait: SpeciesTrait];

// prettier-ignore
const ROWS: Row[] = [
  // Every species is a different creature — no recoloured copies.
  // ── Sezon 1 · Yeşil Orman ──
  [1, 1, 'goblin', 'boar', '', 'Orman Domuzu', 'Forest Boar', 'none'],
  [1, 1, 'skeleton', 'snail', '', 'Kalkanlı Salyangoz', 'Shield Snail', 'shield'],
  [1, 1, 'imp', 'bee', '', 'Yaban Arısı', 'Wild Hornet', 'swift'],
  [1, 3, 'orc', 'wboar', '', 'Alfa Ak Domuz', 'Alpha White Boar', 'brute'],
  [1, 6, 'goblin', 'frog', '', 'Kılıçlı Kurbağa', 'Blade Frog', 'frenzy'],
  // ── Sezon 2 · Buzul Vadi ──
  [2, 1, 'goblin', 'wolf', '', 'Ayaz Kurdu', 'Frost Wolf', 'swift'],
  [2, 1, 'orc', 'ogreIce', '', 'Buz Devi', 'Ice Giant', 'brute'],
  [2, 5, 'skeleton', 'centaur', '', 'Kara Sentor', 'Dark Centaur', 'shield'],
  // ── Sezon 3 · Cehennem Çukuru ──
  [3, 1, 'goblin', 'hound', '', 'Cehennem Tazısı', 'Hell Hound', 'swift'],
  [3, 1, 'skeleton', 'fireHaunt', '', 'Alev Hortlağı', 'Fire Haunt', 'bomber'],
  [3, 5, 'orc', 'redDemon', '', 'Kızıl İblis', 'Crimson Demon', 'frenzy'],
  // ── Sezon 4 · Karanlık Zindan ──
  [4, 1, 'goblin', 'ghost', '', 'Zindan Hayaleti', 'Dungeon Ghost', 'none'],
  [4, 1, 'imp', 'eye', '', 'Uçan Göz İblisi', 'Flying Eye Demon', 'thorns'],
  [4, 1, 'skeleton', 'mummy', '', 'Mumya', 'Mummy', 'healer'],
  [4, 5, 'orc', 'vampire', '', 'Vampir Lordu', 'Vampire Lord', 'vampire'],
  // ── Sezon 5 · Ejderha Zirvesi ──
  [5, 1, 'goblin', 'leaper', '', 'Zıplayan İblis', 'Leaping Fiend', 'swift'],
  [5, 1, 'imp', 'skull', '', 'Alev Kafatası', 'Fire Skull', 'bomber'],
  [5, 1, 'orc', 'twinOgre', '', 'İki Başlı Dev', 'Two-Headed Giant', 'brute'],
  // ── Sezon 6 · Sisli Orman ──
  [6, 1, 'imp', 'crow', '', 'Kara Kuzgun', 'Black Raven', 'none'],
  [6, 1, 'skeleton', 'slime', '', 'Bataklık Balçığı', 'Bog Slime', 'bomber'],
  [6, 1, 'orc', 'treant', '', 'Ağaç Canavarı', 'Treant', 'healer'],
  // ── Sezon 7 · Batık Deniz ──
  [7, 1, 'goblin', 'merman', '', 'Balık Adam', 'Merfolk', 'shield'],
  [7, 1, 'imp', 'seabird', '', 'Deniz Kuşu', 'Sea Bird', 'swift'],
  [7, 1, 'orc', 'seaghost', '', 'Boğulmuş Ruh', 'Drowned Spirit', 'healer'],
  // ── Sezon 8 · Kavurucu Çöl ──
  [8, 1, 'skeleton', 'mummy', 'gold', 'Kum Mumyası', 'Sand Mummy', 'regen'],
  [8, 1, 'goblin', 'leaper', 'gold', 'Çöl Akrebi', 'Dune Scorpion', 'thorns'],
  [8, 1, 'imp', 'sorcerer', 'gold', 'Serap Büyücüsü', 'Mirage Mage', 'swift'],
  [8, 4, 'orc', 'twinOgre', 'gold', 'Kum Devi', 'Sand Giant', 'brute'],
  [8, 8, 'goblin', 'centaur', 'gold', 'Çöl Süvarisi', 'Desert Rider', 'frenzy'],
  [8, 11, 'skeleton', 'fireHaunt', 'gold', 'Güneş Hortlağı', 'Sun Haunt', 'bomber'],
];

const TRAIT_STATS: Record<SpeciesTrait, { hp: number; atk: number; scale: number }> = {
  none: { hp: 1, atk: 1, scale: 1 },
  armored: { hp: 1.05, atk: 0.95, scale: 1 },
  regen: { hp: 1, atk: 0.95, scale: 1 },
  vampire: { hp: 0.95, atk: 1.05, scale: 1 },
  frenzy: { hp: 1, atk: 1, scale: 1.02 },
  thorns: { hp: 1.05, atk: 0.9, scale: 1 },
  swift: { hp: 0.8, atk: 1.15, scale: 0.92 },
  brute: { hp: 1.35, atk: 1.2, scale: 1.1 },
  shield: { hp: 1, atk: 0.95, scale: 1 },
  healer: { hp: 0.95, atk: 0.85, scale: 1 },
  bomber: { hp: 0.85, atk: 1, scale: 1 },
};

export const SPECIES: EnemySpecies[] = ROWS.map(([season, intro, role, look, tint, nameTr, nameEn, trait], i) => {
  const ts = TRAIT_STATS[trait];
  // Later arrivals within a season are slightly tougher
  const progression = 1 + (intro - 1) * 0.015;
  return {
    id: `sp${i + 1}`,
    season,
    intro,
    role,
    look: LOOKS[look],
    tint: TINTS[tint] ?? '',
    nameTr,
    nameEn,
    trait,
    hpMult: ts.hp * progression,
    atkMult: ts.atk * progression,
    scaleMult: ts.scale,
  };
});

const BY_ID = new Map(SPECIES.map((s) => [s.id, s]));
export function getSpecies(id: string | undefined): EnemySpecies | undefined {
  return id ? BY_ID.get(id) : undefined;
}

/** Deterministic pick (same result for the shop preview and the real wave). */
export function pickSpecies(chapter: number, stage: number, slot: number, role: CombatRole): EnemySpecies {
  const season = Math.min(8, Math.floor((chapter - 1) / 15) + 1);
  const seasonChapter = ((chapter - 1) % 15) + 1;
  const unlocked = SPECIES.filter((s) => s.season === season && s.intro <= seasonChapter);
  const ofRole = unlocked.filter((s) => s.role === role);
  const pool = ofRole.length > 0 ? ofRole : unlocked;
  // Favour the newest arrivals so fresh enemies actually show up
  const sorted = [...pool].sort((a, b) => b.intro - a.intro);
  const h = Math.abs(Math.sin(chapter * 12.9898 + stage * 78.233 + slot * 37.719) * 43758.5453) % 1;
  const idx = Math.min(sorted.length - 1, Math.floor(Math.pow(h, 1.6) * sorted.length));
  return sorted[idx];
}

export const TRAIT_TEXT: Record<SpeciesTrait, { tr: string; en: string; tagTr: string; tagEn: string }> = {
  none: { tr: 'Bu bölgenin yaygın yaratıklarından.', en: 'A common creature of this land.', tagTr: 'Normal', tagEn: 'Normal' },
  armored: { tr: 'Aldığı hasarı %25 azaltır.', en: 'Takes 25% less damage.', tagTr: 'Zırhlı', tagEn: 'Armored' },
  regen: { tr: 'Her turunda canının bir kısmını yeniler.', en: 'Regenerates health every turn.', tagTr: 'Yenilenen', tagEn: 'Regen' },
  vampire: { tr: 'Vurduğu hasarın bir kısmını can olarak geri alır.', en: 'Heals from the damage it deals.', tagTr: 'Vampir', tagEn: 'Vampire' },
  frenzy: { tr: 'Canı yarının altına inince öfkelenir, daha sert vurur.', en: 'Hits much harder below half health.', tagTr: 'Öfkeli', tagEn: 'Frenzy' },
  thorns: { tr: 'Ona vurdukça sen de biraz hasar alırsın.', en: 'Reflects part of the damage it takes.', tagTr: 'Dikenli', tagEn: 'Thorns' },
  swift: { tr: 'Çevik: saldırıların bir kısmından kaçar.', en: 'Agile: dodges some of your attacks.', tagTr: 'Çevik', tagEn: 'Swift' },
  brute: { tr: 'İri yapılı; çok canlı ve güçlü.', en: 'Huge: lots of health and power.', tagTr: 'İri', tagEn: 'Brute' },
  shield: { tr: 'Kalkanı ilk vuruşu tamamen engeller, sonra kırılır.', en: 'Its shield fully blocks the first hit, then breaks.', tagTr: 'Kalkanlı', tagEn: 'Shield' },
  healer: { tr: 'Her turunda en yaralı arkadaşını iyileştirir. Önce onu indir!', en: 'Heals its most wounded ally every turn. Take it out first!', tagTr: 'Şifacı', tagEn: 'Healer' },
  bomber: { tr: 'Ölünce patlar ve sana hasar verir.', en: 'Explodes on death and damages you.', tagTr: 'Patlayan', tagEn: 'Bomber' },
};

// ───────────────────────── Bosses (21) ─────────────────────────
export type BossSlot = 'mini' | 'chapter' | 'final' | 'special';
export interface BossSpecies extends EnemySpecies {
  slot: BossSlot;
  variant: number;
}

type BossRow = [season: number, slot: BossSlot, look: string, tint: string, scaleMult: number, nameTr: string, nameEn: string, trait: SpeciesTrait];

// prettier-ignore
const BOSS_ROWS: BossRow[] = [
  // Bosses are unique giants or bigger "chief" versions of that land's creatures — never recoloured.
  [1, 'mini', 'bTroll1', '', 1, 'Troll Kralı', 'Troll King', 'none'],
  [1, 'chapter', 'wboar', '', 1.08, 'Domuz Reisi', 'Boar Chieftain', 'frenzy'],
  [1, 'final', 'bGolem1', '', 1, 'Karanlık Golem', 'Dark Golem', 'none'],
  [2, 'mini', 'centaur', '', 1.35, 'Sentor Reisi', 'Centaur Chief', 'frenzy'],
  [2, 'chapter', 'wolf', '', 1.08, 'Ak Kurt Reisi', 'White Wolf Alpha', 'regen'],
  [2, 'final', 'bOgre2', '', 1, 'Buzul Kralı', 'Frost King', 'armored'],
  [3, 'mini', 'fireHaunt', '', 1.35, 'Alev Hortlağı Reisi', 'Haunt Overlord', 'vampire'],
  [3, 'chapter', 'redDemon', '', 1.3, 'Ateş Prensi', 'Fire Prince', 'frenzy'],
  [3, 'final', 'bHell3', '', 1, 'Alev Lordu', 'Flame Lord', 'none'],
  [4, 'mini', 'mummy', '', 1.4, 'Firavun Mumyası', 'Pharaoh Mummy', 'regen'],
  [4, 'chapter', 'vampire', '', 1.3, 'Kont Drakul', 'Count Drakul', 'vampire'],
  [4, 'final', 'bDemon4', '', 1, 'Kemik Lordu', 'Bone Lord', 'none'],
  [5, 'mini', 'leaper', '', 1.4, 'İblis Şampiyonu', 'Fiend Champion', 'frenzy'],
  [5, 'chapter', 'twinOgre', '', 1.3, 'Titan Dev', 'Titan Giant', 'brute'],
  [5, 'final', 'bDragon5', '', 1, 'Kızıl Ejder', 'Crimson Dragon', 'none'],
  [6, 'mini', 'crow', '', 1.12, 'Kuzgun Kral', 'Raven King', 'vampire'],
  [6, 'chapter', 'slime', '', 1.5, 'Dev Balçık', 'Giant Slime', 'regen'],
  [6, 'final', 'treant', '', 1.6, 'Kadim Ağaç', 'Elder Treant', 'armored'],
  [7, 'mini', 'seabird', '', 1.12, 'Fırtına Martısı', 'Tempest Gull', 'swift'],
  [7, 'chapter', 'merman', '', 1.1, 'Triton Kral', 'Triton King', 'frenzy'],
  [7, 'final', 'bTroll7', '', 1, 'Cevuto', 'Cevuto', 'none'],
  [8, 'mini', 'centaur', 'gold', 1.4, 'Çöl Süvari Reisi', 'Desert Rider Chief', 'swift'],
  [8, 'chapter', 'twinOgre', 'gold', 1.35, 'Kum Titanı', 'Sand Titan', 'brute'],
  [8, 'final', 'bGolem1', 'gold', 1.1, 'Altın Sfenks', 'Golden Sphinx', 'armored'],
  // Season 0 = never picked by chance. Secret / hand-placed bosses:
  [0, 'special', 'bDragon5', 'frost', 1.12, 'Buz Ejderi', 'Ice Dragon', 'armored'],
  [0, 'special', 'witch', 'frost', 1.6, 'Buz Cadısı Morva', 'Morva the Frost Witch', 'healer'],
  [0, 'special', 'vampire', 'blood', 1.5, 'Kan Kontu', 'Blood Count', 'vampire'],
  [0, 'special', 'treant', 'shadow', 1.6, 'Kara Kök', 'Blackroot', 'regen'],
  [0, 'special', 'sorcerer', 'violet', 1.7, 'Rüzgâr Büyücüsü Zefir', 'Zephyr the Wind Mage', 'swift'],
  [0, 'special', 'twinOgre', 'abyss', 1.4, 'Derinlik Devi', 'Deep Giant', 'brute'],
];

const variantCounter = new Map<string, number>();
export const BOSSES: BossSpecies[] = BOSS_ROWS.map(([season, slot, look, tint, scaleMult, nameTr, nameEn, trait], i) => {
  const k = `${season}|${slot}`;
  const variant = variantCounter.get(k) ?? 0;
  variantCounter.set(k, variant + 1);
  const brute = trait === 'brute';
  return {
    id: `boss${i + 1}`,
    season,
    intro: 1,
    role: 'orc',
    look: LOOKS[look],
    tint: TINTS[tint] ?? '',
    nameTr,
    nameEn,
    trait,
    hpMult: brute ? 1.15 : 1,
    atkMult: brute ? 1.1 : 1,
    scaleMult,
    slot,
    variant,
  };
});
for (const b of BOSSES) BY_ID.set(b.id, b);

/** Wave 5 = mini-boss, wave 10 = chapter boss (season final on chapter 15). Rotates every chapter. */
/** Hand-placed chapter bosses so chapters don't repeat (chapter → boss name). */
const SPECIAL_CHAPTER_BOSS: Record<number, string> = {
  7: 'Kara Kök',
  19: 'Buz Cadısı Morva', // Sezon 2 · Bölüm 4
  27: 'Rüzgâr Büyücüsü Zefir',
  38: 'Kan Kontu',
  52: 'Derinlik Devi',
};

export function getBossByName(nameTr: string): BossSpecies | undefined {
  return BOSSES.find((b) => b.nameTr === nameTr);
}

export function pickBoss(chapter: number, isMajor: boolean): BossSpecies {
  const special = isMajor ? SPECIAL_CHAPTER_BOSS[chapter] : undefined;
  if (special) {
    const b = getBossByName(special);
    if (b) return b;
  }
  const season = Math.min(8, Math.floor((chapter - 1) / 15) + 1);
  const seasonChapter = ((chapter - 1) % 15) + 1;
  const slot: BossSlot = isMajor ? (seasonChapter === 15 ? 'final' : 'chapter') : 'mini';
  const list = BOSSES.filter((b) => b.season === season && b.slot === slot);
  return list[(seasonChapter - 1 + (isMajor ? 1 : 0)) % list.length];
}
