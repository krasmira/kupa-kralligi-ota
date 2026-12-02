import { drawFlags } from './drawFlags';
/**
 * Pets (Evcil Dostlar): 10 small companions that follow the hero in the lobby and in
 * battle and give a permanent bonus. 8 are bought with gold, 2 premium ones with gems.
 * Art re-uses the game's own pixel-art creature sprites, shrunk and recoloured.
 */
import { drawFullBodyEnemy } from './characters';
import { drawBaked } from './filterCache';
import { gothicAssets } from './gothicAssets';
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
    look: { kind: 'boss_golem', chapter: 61, tint: 'grayscale(1) sepia(0.6) hue-rotate(165deg) saturate(2.2) brightness(2.3) contrast(1.1)', scale: 0.24, fly: false },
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


/** Baby Ice Dragon: the game's own dragon sprite (it only has an idle sheet), given a real
 *  walk cycle by moving the front and back legs in turn while the body bobs. */
let dragonOff: HTMLCanvasElement | null = null;
function drawWalkingIceDragon(ctx: CanvasRenderingContext2D, scale: number, time: number, tint: string, animTime = time): boolean {
  const sheet = gothicAssets.get('dragon_idle');
  if (!sheet) return false;
  const FW = 144, FH = 64, PAD = 4;
  if (!dragonOff) { dragonOff = document.createElement('canvas'); dragonOff.width = FW; dragonOff.height = FH + PAD; }
  const o = dragonOff.getContext('2d');
  if (!o) return false;
  o.clearRect(0, 0, FW, FH + PAD);
  o.imageSmoothingEnabled = false;
  o.filter = tint;
  const fx = (Math.floor(animTime * 7.8) % 6) * FW;
  const t = time * 9;
  const bob = Math.round(Math.abs(Math.sin(t)) * 1.4);
  // body (legs cut out), bobbing with the steps
  o.save();
  o.beginPath();
  o.rect(0, 0, FW, FH + PAD);
  o.rect(108, 56, -34, 8); // hole where the legs are (counter-clockwise)
  o.clip('evenodd');
  drawBaked(o, sheet, fx, 0, FW, FH, 0, PAD - bob, FW, FH);
  o.restore();
  // legs: front (x 74-92) and back (x 92-108) step in turn; "forward" = left in the sheet
  const leg = (x0: number, w: number, ph: number): void => {
    const lift = Math.round(Math.max(0, Math.sin(t + ph)) * 3);
    const dx = Math.round(-Math.cos(t + ph) * 2.6);
    drawBaked(o, sheet, fx + x0, 56, w, 8, x0 + dx, 56 + PAD - lift, w, 8);
  };
  leg(92, 16, Math.PI);
  leg(74, 18, 0);
  o.filter = 'none';
  const ds = 1.75 * scale;
  const dw = FW * ds, dh = (FH + PAD) * ds;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  {
    ctx.fillStyle = 'rgba(10, 14, 22, 0.32)';
    ctx.beginPath();
    ctx.ellipse(6 * ds, 1, 22 * ds, 3.5 * ds, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // sprite body centre is around x≈90 of the frame; keep the feet on y
  ctx.drawImage(dragonOff, -90 * ds, -dh + 2 * ds, dw, dh);
  ctx.restore();
  return true;
}

const FACES_RIGHT = new Set(['seabird']);

export interface PetDrawOpts {
  /** Walking with the hero (steps) vs standing still (breathing). */
  moving?: boolean;
  /** 0..1 attack pose (lunge / bite). */
  attack?: number;
  alpha?: number;
}

/** Draws a pet facing right (it follows the hero). y = ground line. */
export function drawPet(ctx: CanvasRenderingContext2D, id: string | null | undefined, x: number, y: number, time: number, scale = 1, opts: PetDrawOpts = {}): void {
  const pet = getPet(id);
  if (!pet) return;
  const L = pet.look;
  const moving = opts.moving ?? true;
  const atk = opts.attack ?? 0;
  // flyers flap faster while travelling; walkers bounce on every step
  const flap = moving ? 6 : 3.2;
  const step = moving && !L.fly ? Math.abs(Math.sin(time * 9)) : 0;
  const bob = L.fly ? Math.sin(time * flap + x * 0.01) * 4 * scale - 26 * scale : -step * 3.2 * scale;
  ctx.save();
  if (opts.alpha !== undefined) ctx.globalAlpha *= opts.alpha;
  ctx.translate(x, y + bob);
  if (pet.premium) {
    const g = ctx.createRadialGradient(0, -14 * scale, 2, 0, -14 * scale, 30 * scale);
    g.addColorStop(0, pet.id === 'phoenix' ? 'rgba(251, 146, 60, 0.55)' : pet.id === 'icedragon' ? 'rgba(165, 243, 252, 0.5)' : 'rgba(253, 224, 71, 0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -14 * scale, 30 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  // walking: little forward tilt on each step; idle: slow breathing; attack: lean in + stretch
  if (moving && !L.fly) ctx.rotate(Math.sin(time * 9) * 0.05);
  if (!moving && !L.fly) ctx.scale(1 + Math.sin(time * 2.4) * 0.015, 1 - Math.sin(time * 2.4) * 0.02);
  if (atk > 0) {
    ctx.rotate(0.12 * atk);
    ctx.scale(1 + 0.12 * atk, 1 - 0.06 * atk);
  }
  // Most creature sprites face left -> mirror them so pets face the way the hero runs.
  // These sheets already face right, so they stay as they are.
  if (!FACES_RIGHT.has(pet.id)) ctx.scale(-1, 1);
  if (pet.id === 'icedragon' && drawWalkingIceDragon(ctx, L.scale * scale, moving ? time : 0, L.tint, time)) {
    ctx.restore();
    return;
  }
  drawFlags.noShadow = true;
  try {
    drawFullBodyEnemy(ctx, L.kind, 0, 0, {
      walkPhase: time * (moving ? 7 : 4),
      isWalking: !L.fly && moving,
      attackAnim: atk,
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
