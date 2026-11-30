import { drawFlags } from './drawFlags';
/**
 * Pets (Evcil Dostlar): 10 small companions that follow the hero in the lobby and in
 * battle and give a permanent bonus. 8 are bought with gold, 2 premium ones with gems.
 * Art re-uses the game's own pixel-art creature sprites, shrunk and recoloured.
 */
import { drawFullBodyEnemy } from './characters';
import { drawIceDragon } from './iceDragon';
import type { EnemyKind, RunBuild } from './types';

export type PetId =
  | 'bee'
  | 'snail'
  | 'crow'
  | 'emberskull'
  | 'ghost'
  | 'eye'
  | 'wolf'
  | 'seabird'
  | 'golddragon'
  | 'phoenix'
  | 'icedragon';

export interface PetDef {
  id: PetId;
  nameTr: string;
  nameEn: string;
  bonusTr: string;
  bonusEn: string;
  cost: number;
  currency: 'gold' | 'gems' | 'money';
  /** Shown on the buy button for real-money pets (store price). */
  priceLabel?: string;
  premium: boolean;
  /** Can't be bought — only found (Ice Dragon: hatched from the Frozen Cave egg) */
  earnOnly?: boolean;
  look: { kind: EnemyKind; chapter: number; tint: string; scale: number; fly: boolean };
}

export const PETS: PetDef[] = [
  {
    id: 'bee',
    nameTr: 'Vızvız',
    nameEn: 'Buzzy',
    bonusTr: 'Kritik şansı +%6',
    bonusEn: 'Crit chance +6%',
    cost: 250,
    currency: 'gold',
    premium: false,
    look: { kind: 'imp', chapter: 1, tint: '', scale: 0.5, fly: true },
  },
  {
    id: 'snail',
    nameTr: 'Kabukçuk',
    nameEn: 'Shelly',
    bonusTr: 'Zırh +%6',
    bonusEn: 'Armor +6%',
    cost: 400,
    currency: 'gold',
    premium: false,
    look: { kind: 'skeleton', chapter: 1, tint: 'hue-rotate(160deg) saturate(1.3)', scale: 0.46, fly: false },
  },
  {
    id: 'crow',
    nameTr: 'Karagöz',
    nameEn: 'Blackeye',
    bonusTr: 'Kazanılan altın +%15',
    bonusEn: 'Gold earned +15%',
    cost: 600,
    currency: 'gold',
    premium: false,
    look: { kind: 'imp', chapter: 76, tint: '', scale: 0.46, fly: true },
  },
  {
    id: 'emberskull',
    nameTr: 'Kıvılcım',
    nameEn: 'Ember',
    bonusTr: 'Saldırı +%8',
    bonusEn: 'Attack +8%',
    cost: 900,
    currency: 'gold',
    premium: false,
    look: { kind: 'imp', chapter: 31, tint: '', scale: 0.4, fly: true },
  },
  {
    id: 'ghost',
    nameTr: 'Pofuduk',
    nameEn: 'Puff',
    bonusTr: 'Her dalga başında canın %6’sı yenilenir',
    bonusEn: 'Heals 6% HP at the start of each wave',
    cost: 1200,
    currency: 'gold',
    premium: false,
    look: { kind: 'goblin', chapter: 46, tint: 'hue-rotate(120deg) brightness(1.2)', scale: 0.42, fly: true },
  },
  {
    id: 'eye',
    nameTr: 'Bakışçı',
    nameEn: 'Peeper',
    bonusTr: 'Kritik hasarı +%25',
    bonusEn: 'Crit damage +25%',
    cost: 1600,
    currency: 'gold',
    premium: false,
    look: { kind: 'imp', chapter: 46, tint: '', scale: 0.48, fly: true },
  },
  {
    id: 'wolf',
    nameTr: 'Kurtçuk',
    nameEn: 'Pup',
    bonusTr: 'Maksimum can +%10',
    bonusEn: 'Max HP +10%',
    cost: 2200,
    currency: 'gold',
    premium: false,
    look: { kind: 'goblin', chapter: 76, tint: 'brightness(1.15)', scale: 0.4, fly: false },
  },
  {
    id: 'seabird',
    nameTr: 'Martı',
    nameEn: 'Gull',
    bonusTr: 'Dalga ödülü top +%20',
    bonusEn: 'Wave ball reward +20%',
    cost: 3000,
    currency: 'gold',
    premium: false,
    look: { kind: 'imp', chapter: 91, tint: '', scale: 0.46, fly: true },
  },
  {
    id: 'golddragon',
    nameTr: 'Altın Alev Ruhu',
    nameEn: 'Golden Flame Spirit',
    bonusTr: 'Saldırı +%12 ve Kritik şansı +%5',
    bonusEn: 'Attack +12% and Crit chance +5%',
    cost: 0,
    currency: 'money',
    priceLabel: '79,99₺',
    premium: true,
    look: {
      kind: 'imp',
      chapter: 61,
      tint: 'sepia(0.85) saturate(2.6) hue-rotate(2deg) brightness(1.15)',
      scale: 0.48,
      fly: true,
    },
  },
  {
    id: 'phoenix',
    nameTr: 'Anka Kuşu',
    nameEn: 'Phoenix',
    bonusTr: 'Maks can +%12 ve her dalga %6 can yenileme',
    bonusEn: 'Max HP +12% and 6% HP regen each wave',
    cost: 0,
    currency: 'money',
    priceLabel: '129,99₺',
    premium: true,
    look: { kind: 'imp', chapter: 76, tint: 'invert(0.35) sepia(1) saturate(5) hue-rotate(-28deg) brightness(1.6)', scale: 0.5, fly: true },
  },
  {
    id: 'icedragon',
    nameTr: 'Yavru Buz Ejderi',
    nameEn: 'Baby Ice Dragon',
    bonusTr: 'Dondurma şansı +%8 ve saldırı +%6',
    bonusEn: 'Freeze chance +8% and attack +6%',
    cost: 0,
    currency: 'gems',
    premium: true,
    earnOnly: true,
    look: { kind: 'imp', chapter: 61, tint: 'hue-rotate(170deg) saturate(0.9) brightness(1.25)', scale: 0.5, fly: true },
  },
];

/** Pets fight too: a small hit every turn + their own ultimate every few turns. */
export interface PetCombat {
  hitPct: number; // % of hero ATK per turn
  ultEvery: number; // hero turns between ultimates
  ultTr: string;
  ultEn: string;
  color: string;
}
export const PET_COMBAT: Record<PetId, PetCombat> = {
  bee: { hitPct: 0.1, ultEvery: 4, ultTr: 'İĞNE FIRTINASI', ultEn: 'STINGER STORM', color: '#FDE047' },
  snail: { hitPct: 0.08, ultEvery: 5, ultTr: 'KABUK KALKANI', ultEn: 'SHELL GUARD', color: '#5EEAD4' },
  crow: { hitPct: 0.1, ultEvery: 4, ultTr: 'ALTIN GAGA', ultEn: 'GOLDEN BEAK', color: '#FBBF24' },
  emberskull: { hitPct: 0.12, ultEvery: 4, ultTr: 'ATEŞ TOPU', ultEn: 'FIREBALL', color: '#FB923C' },
  ghost: { hitPct: 0.08, ultEvery: 4, ultTr: 'RUH ŞİFASI', ultEn: 'SPIRIT MEND', color: '#86EFAC' },
  eye: { hitPct: 0.1, ultEvery: 5, ultTr: 'ÖLÜM BAKIŞI', ultEn: 'DEATH GAZE', color: '#C084FC' },
  wolf: { hitPct: 0.14, ultEvery: 4, ultTr: 'ULUMA', ultEn: 'HOWL', color: '#E2E8F0' },
  seabird: { hitPct: 0.12, ultEvery: 4, ultTr: 'DALIŞ', ultEn: 'DIVE BOMB', color: '#7DD3FC' },
  golddragon: { hitPct: 0.16, ultEvery: 4, ultTr: 'ALTIN NEFES', ultEn: 'GOLDEN BREATH', color: '#FDE047' },
  phoenix: { hitPct: 0.15, ultEvery: 5, ultTr: 'YENİDEN DOĞUŞ', ultEn: 'REBIRTH FLAME', color: '#FB923C' },
  icedragon: { hitPct: 0.16, ultEvery: 4, ultTr: 'BUZ NEFESİ', ultEn: 'FROST BREATH', color: '#A5F3FC' },
};

const BY_ID = new Map(PETS.map((p) => [p.id, p]));
export function getPet(id: string | null | undefined): PetDef | undefined {
  return id ? BY_ID.get(id as PetId) : undefined;
}

/** Permanent pet bonuses applied when a run starts. */
export function applyPetToBuild(b: RunBuild, id: string | null | undefined): void {
  switch (id) {
    case 'bee':
      b.critChance = Math.min(0.9, b.critChance + 0.06);
      break;
    case 'snail':
      b.armorPct = Math.min(0.78, b.armorPct + 0.06);
      break;
    case 'crow':
      b.goldBonusPct += 0.15;
      break;
    case 'emberskull':
      b.atkMult += 0.08;
      break;
    case 'eye':
      b.critMult += 0.25;
      break;
    case 'seabird':
      b.gateBoost += 0.8; // +20% wave balls (gateBoost × 0.25)
      break;
    case 'icedragon':
      b.freezeChance = Math.min(0.7, b.freezeChance + 0.08);
      b.atkMult += 0.06;
      break;
    case 'golddragon':
      b.atkMult += 0.12;
      b.critChance = Math.min(0.9, b.critChance + 0.05);
      break;
    default:
      break;
  }
}

export function petMaxHpMult(id: string | null | undefined): number {
  return id === 'wolf' ? 1.1 : id === 'phoenix' ? 1.12 : 1;
}

export function petWaveRegenPct(id: string | null | undefined): number {
  return id === 'ghost' || id === 'phoenix' ? 0.06 : 0;
}

/** Draws a pet facing right (it follows the hero). y = ground line. */
const FACES_RIGHT = new Set(['seabird']);

export function drawPet(ctx: CanvasRenderingContext2D, id: string | null | undefined, x: number, y: number, time: number, scale = 1): void {
  const pet = getPet(id);
  if (!pet) return;
  if (pet.id === 'icedragon') {
    // Baby Ice Dragon: a small version of the cave dragon, flapping beside the hero (faces right)
    const bob = Math.sin(time * 3.2 + x * 0.01) * 4 * scale - 22 * scale;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(-1, 1);
    drawIceDragon(ctx, 0, 0, 0.17 * scale, { wake: 1, attack: 0, hitFlash: 0, time: time * 1.6 });
    ctx.restore();
    return;
  }
  const L = pet.look;
  const bob = L.fly ? Math.sin(time * 3.2 + x * 0.01) * 4 * scale - 26 * scale : 0;
  ctx.save();
  ctx.translate(x, y + bob);
  if (pet.premium) {
    const g = ctx.createRadialGradient(0, -14 * scale, 2, 0, -14 * scale, 30 * scale);
    g.addColorStop(0, pet.id === 'phoenix' ? 'rgba(251, 146, 60, 0.55)' : 'rgba(253, 224, 71, 0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -14 * scale, 30 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  // Most creature sprites face left -> mirror them so pets face the way the hero runs.
  // These sheets already face right, so they stay as they are.
  if (!FACES_RIGHT.has(pet.id)) ctx.scale(-1, 1);
  drawFlags.noShadow = true;
  try {
  drawFullBodyEnemy(ctx, L.kind, 0, 0, {
    walkPhase: time * 6,
    isWalking: !L.fly,
    attackAnim: 0,
    hitFlash: 0,
    scale: L.scale * scale,
    chapter: L.chapter,
    tint: L.tint || undefined,
  });
  } finally {
    drawFlags.noShadow = false;
  }
  ctx.restore();
  // Premium sparkle
  if (pet.premium && Math.sin(time * 4 + x) > 0.85) {
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(x + 8 * scale, y + bob - 34 * scale, 2, 6);
    ctx.fillRect(x + 6 * scale, y + bob - 32 * scale, 6, 2);
  }
}
