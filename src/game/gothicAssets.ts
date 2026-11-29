import { drawDesertBiome } from './desertArt';
import { drawFlags } from './drawFlags';
import { drawBaked } from './filterCache';
import type { CharacterDrawOpts } from './characters';
import { getSeasonBiome } from './data';
import { pixelFx } from './pixelFx';
import type { EnemyKind, HeroId } from './types';

/**
 * Legacy Collection — Gothicvania Real Pixel-Art Asset Loader & Renderer
 * Adds:
 * - 3 Playable Heroes: Bridge Heroine (`heroine`), Terrible Knight (`dark_knight`), WereWolf (`werewolf`)
 * - 8 Biome-Specific Animated Enemies & Bosses (Ogre, Hell-Hound, Fire-Skull, Hell-Beast, Ghost, Flying-Eye-Demon, Winged Demon, Red Dragon)
 * - 4 Hand-Drawn Parallax Biome Maps for Chapters 2..5 (Mountain Dusk, Lava Cavern, Gothic Castle, Dragon Treasure Hoard)
 */

const GOTHIC_BASE = './assets/Legacy Collection/Legacy Collection/Assets/Gothicvania';
const CHAR_BASE = `${GOTHIC_BASE}/Characters`;
const ENV_BASE = `${GOTHIC_BASE}/Environments`;

type ReadyListener = () => void;

class GothicAssetBank {
  private images = new Map<string, HTMLImageElement>();
  private listeners: ReadyListener[] = [];

  constructor() {
    // ── Playable Heroes ──
    this.load('heroine_idle', `${CHAR_BASE}/Bridge Heroine/Heroine base/Spritesheets/idle.png`);
    this.load('heroine_run', `${CHAR_BASE}/Bridge Heroine/Heroine base/Spritesheets/run.png`);
    this.load('heroine_atk', `${CHAR_BASE}/Bridge Heroine/Heroine base/Spritesheets/attack.png`);

    this.load('dk_idle', `${CHAR_BASE}/Terrible Knight/Spritesheets/player-Idle.png`);
    this.load('dk_run', `${CHAR_BASE}/Terrible Knight/Spritesheets/player-Run.png`);
    this.load('dk_atk', `${CHAR_BASE}/Terrible Knight/Spritesheets/player-Sword Slash.png`);

    this.load('wolf_idle', `${CHAR_BASE}/WereWolf/Spritesheets/werewolf-idle.png`);
    this.load('wolf_run', `${CHAR_BASE}/WereWolf/Spritesheets/werewolf-run.png`);
    this.load('wolf_atk', `${CHAR_BASE}/WereWolf/Spritesheets/werewolf-jump.png`);

    // ── Biome Enemies & Bosses ──
    this.load('ogre_idle', `${CHAR_BASE}/Ogre/Spritesheets/ogre-idle.png`);
    this.load('ogre_walk', `${CHAR_BASE}/Ogre/Spritesheets/ogre-walk.png`);
    this.load('ogre_atk', `${CHAR_BASE}/Ogre/Spritesheets/ogre-attack.png`);

    this.load('hound_idle', `${CHAR_BASE}/Hell-Hound-Files/Spritesheets/hell-hound-idle.png`);
    this.load('hound_run', `${CHAR_BASE}/Hell-Hound-Files/Spritesheets/hell-hound-run.png`);
    this.load('hound_walk', `${CHAR_BASE}/Hell-Hound-Files/Spritesheets/hell-hound-walk.png`);

    this.load('skull_fly', `${CHAR_BASE}/Fire-Skull-Files/Spritesheets/fire-skull.png`);

    this.load('hellbeast_idle', `${CHAR_BASE}/Hell-Beast-Files/Idle/Spritesheet.png`);
    this.load('hellbeast_atk', `${CHAR_BASE}/Hell-Beast-Files/Breath/Spritesheet.png`);

    this.load('ghost_idle', `${CHAR_BASE}/Ghost-Files/Spritesheets/ghost-Idle.png`);
    this.load('ghost_chase', `${CHAR_BASE}/Ghost-Files/Spritesheets/ghost-Chase.png`);
    this.load('ghost_atk', `${CHAR_BASE}/Ghost-Files/Spritesheets/ghost-Shriek.png`);

    this.load('eye_fly', `${CHAR_BASE}/flying-eye-demon/Spritesheet.png`);

    this.load('demon_idle', `${CHAR_BASE}/demon-Files/Spritesheets/demon-idle.png`);
    this.load('demon_atk', `${CHAR_BASE}/demon-Files/Spritesheets/demon-attack-no-breath.png`);

    this.load('dragon_idle', `${CHAR_BASE}/Grotto-escape-2-boss-dragon/spritesheets/idle.png`);
    this.load('dragon_atk', `${CHAR_BASE}/Grotto-escape-2-boss-dragon/spritesheets/breath.png`);

    // ── Chapter 2: Buzul Vadi (Mountain Dusk Parallax Layers) ──
    this.load('md_sky', `${ENV_BASE}/Mountain Dusk/version B/Layers/sky.png`);
    this.load('md_far_mtn', `${ENV_BASE}/Mountain Dusk/version B/Layers/far-mountains.png`);
    this.load('md_mid_mtn', `${ENV_BASE}/Mountain Dusk/version B/Layers/middle-mountains.png`);
    this.load('md_far_trees', `${ENV_BASE}/Mountain Dusk/version B/Layers/far-trees.png`);
    this.load('md_near_trees', `${ENV_BASE}/Mountain Dusk/version B/Layers/near-trees.png`);
    this.load('md_myst', `${ENV_BASE}/Mountain Dusk/version B/Layers/myst.png`);
    this.load('hf_tiles', './assets/Legacy-Fantasy - High Forest 2.3/Assets/Tiles.png');

    // ── Chapter 3: Cehennem Çukuru (Lava Cavern + Rocky Pass Tiles) ──
    this.load('lava_bg', `${ENV_BASE}/lava-background/PNG/background.png`);
    this.load('lava_rocks', `${ENV_BASE}/lava-background/PNG/middle-rocks.png`);
    this.load('lava_tile', `${ENV_BASE}/lava-background/PNG/lava-tile.png`);
    this.load('rp_back', `${ENV_BASE}/Rocky Pass Files/PNG/back.png`);
    this.load('rp_middle', `${ENV_BASE}/Rocky Pass Files/PNG/middle.png`);
    this.load('rp_near', `${ENV_BASE}/Rocky Pass Files/PNG/near.png`);
    this.load('rp_tileset', `${ENV_BASE}/Rocky Pass Files/PNG/tileset.png`);
    this.load('rp_crystal1', `${ENV_BASE}/Rocky Pass Files/PNG/Props/crystal-1.png`);
    this.load('rp_crystal2', `${ENV_BASE}/Rocky Pass Files/PNG/Props/crystal-2.png`);

    // ── Chapter 4: Karanlık Zindan (Haunted Forest + Gothic Horror Town + Dark Castle Interior) ──
    this.load('castle_bg', `${ENV_BASE}/Gothic-Castle-Files/PNG/layers/gothic-castle-background.png`);
    this.load('castle_tiles', `${ENV_BASE}/Gothic-Castle-Files/PNG/layers/gothic-castle-tileset.png`);
    this.load('dark_castle_bg', `${ENV_BASE}/Old-dark-Castle-tileset-Files/PNG/old-dark-castle-interior-background.png`);
    this.load('dark_castle_tiles', `${ENV_BASE}/Old-dark-Castle-tileset-Files/PNG/old-dark-castle-interior-tileset.png`);
    this.load('horror_clouds', `${ENV_BASE}/Gothic-Horror-Files/PNG/layers/clouds.png`);
    this.load('horror_town', `${ENV_BASE}/Gothic-Horror-Files/PNG/layers/town.png`);
    this.load('haunt_back', `${ENV_BASE}/HauntedForest/Layers/back.png`);
    this.load('haunt_mid', `${ENV_BASE}/HauntedForest/Layers/middle.png`);
    this.load('haunt_tiles', `${ENV_BASE}/HauntedForest/Layers/tileset.png`);
    this.load('haunt_pillars', `${ENV_BASE}/HauntedForest/Layers/Props/pillars.png`);
    this.load('haunt_tree1', `${ENV_BASE}/HauntedForest/Layers/Props/tree.png`);
    this.load('haunt_tree2', `${ENV_BASE}/HauntedForest/Layers/Props/tree-2.png`);
    this.load('nt_mtn', `${ENV_BASE}/night-town-background-files/layers/night-town-background-mountains.png`);
    this.load('nt_clouds', `${ENV_BASE}/night-town-background-files/layers/night-town-background-clouds.png`);
    this.load('nt_forest', `${ENV_BASE}/night-town-background-files/layers/night-town-background-forest.png`);

    // ── Chapter 5: Ejderha Zirvesi (Volcanic Canyon + Rocky Arch + Dragon Treasure Hoard!) ──
    this.load('hoard_bg', `${ENV_BASE}/treasure-hoard-platform/PNG/background.png`);
    this.load('hoard_back_gold', `${ENV_BASE}/treasure-hoard-platform/PNG/back-gold.png`);
    this.load('hoard_gold', `${ENV_BASE}/treasure-hoard-platform/PNG/gold.png`);
    this.load('hoard_ground', `${ENV_BASE}/treasure-hoard-platform/PNG/ground.png`);
    this.load('mc_sky', `${ENV_BASE}/Mountain Dusk/Version C/layers/sky.png`);
    this.load('mc_clouds', `${ENV_BASE}/Mountain Dusk/Version C/layers/clouds.png`);
    this.load('mc_far_mtn', `${ENV_BASE}/Mountain Dusk/Version C/layers/far-mountains.png`);
    this.load('mc_canyon', `${ENV_BASE}/Mountain Dusk/Version C/layers/canyon.png`);

    // ── Season 6: Sisli Orman (Mist Forest) ──
    this.load('mist_back', `${ENV_BASE}/mist-forest-background/layers/mist-forest-background-back.png`);
    this.load('mist_back_trees', `${ENV_BASE}/mist-forest-background/layers/mist-forest-background-back-trees.png`);
    this.load('mist_tree', `${ENV_BASE}/mist-forest-background/layers/mist-forest-background-tree.png`);
    this.load('mist_rocks', `${ENV_BASE}/mist-forest-background/layers/mist-forest-background-rocks.png`);
    this.load('wolf_run_cycle', `${CHAR_BASE}/wolf-runing-cycle/spritesheets/wolf-runing-cycle.png`);
    this.load('crow_fly', `${CHAR_BASE}/crow/Spritesheets/crow-fly.png`);

    // ── Season 7: Batık Deniz (Underwater Fantasy + Ships Graveyard) ──
    this.load('uw_far', `${ENV_BASE}/Underwater Fantasy/PNG/layers/far.png`);
    this.load('uw_sand', `${ENV_BASE}/Underwater Fantasy/PNG/layers/sand.png`);
    this.load('uw_fg1', `${ENV_BASE}/Underwater Fantasy/PNG/layers/foreground-1.png`);
    this.load('uw_fg2', `${ENV_BASE}/Underwater Fantasy/PNG/layers/foreground-2.png`);
    this.load('ship_mid', `${ENV_BASE}/ships-graveyard/PNG/layers/boat-middle.png`);
    this.load('ship_front', `${ENV_BASE}/ships-graveyard/PNG/layers/boat-front.png`);
    this.load('meerman', `${CHAR_BASE}/meerman/Spritesheet.png`);
    this.load('sea_bird', `${CHAR_BASE}/flying-bird/spritesheets/flying-creature-cycle.png`);
    this.load('sea_ghost', `${CHAR_BASE}/enemy-ghost/Spritesheets/particles.png`);
  }

  private requested = 0;
  private settled = 0;

  /** 0..1 share of requested images that finished loading (boot splash progress bar). */
  progress(): number {
    return this.requested > 0 ? Math.min(1, this.settled / this.requested) : 0;
  }

  /** True once every requested image finished loading (or failed). */
  allSettled(): boolean {
    return this.requested > 0 && this.settled >= this.requested;
  }

  private load(key: string, src: string): void {
    const img = new Image();
    this.requested++;
    img.onerror = () => {
      this.settled++;
    };
    img.src = encodeURI(src);
    img.onload = () => {
      this.settled++;
      this.images.set(key, img);
      // Decode off the main thread now so the first frame of a new map doesn't stall
      img.decode?.().catch(() => undefined);
      for (const fn of this.listeners) fn();
    };
  }

  get(key: string): HTMLImageElement | null {
    const img = this.images.get(key);
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  onReady(fn: ReadyListener): void {
    this.listeners.push(fn);
  }
}

export const gothicAssets = new GothicAssetBank();

/** Draw one of the 3 Gothicvania playable heroes (Bridge Heroine, Terrible Knight, WereWolf) */
export function drawGothicHero(
  ctx: CanvasRenderingContext2D,
  heroId: HeroId,
  x: number,
  y: number,
  opts: CharacterDrawOpts,
): boolean {
  if (heroId !== 'heroine' && heroId !== 'dark_knight' && heroId !== 'werewolf') {
    return false;
  }

  const scale = opts.scale ?? 1;
  let sheetKey = '';
  let frameW = 128;
  let frameH = 64;
  let frameCount = 4;
  let frameIdx = 0;
  let drawScale = 1.68 * scale;
  let footOffset = 2 * scale;
  let xNudge = 0;

  if (heroId === 'heroine') {
    frameW = 128;
    frameH = 64;
    drawScale = 1.72 * scale;
    footOffset = 2 * scale;
    if (opts.attackAnim > 0.05) {
      sheetKey = 'heroine_atk';
      frameCount = 5;
      frameIdx = Math.min(frameCount - 1, Math.floor((1 - opts.attackAnim) * frameCount));
    } else if (opts.isWalking) {
      sheetKey = 'heroine_run';
      frameCount = 7;
      frameIdx = Math.floor(Math.abs(opts.walkPhase) * 1.4) % frameCount;
    } else {
      sheetKey = 'heroine_idle';
      frameCount = 4;
      frameIdx = Math.floor(Math.abs(opts.walkPhase) * 1.1) % frameCount;
    }
  } else if (heroId === 'dark_knight') {
    frameW = 128;
    frameH = 96;
    drawScale = 1.78 * scale;
    footOffset = 2 * scale;
    if (opts.attackAnim > 0.05) {
      sheetKey = 'dk_atk';
      frameCount = 6;
      frameIdx = Math.min(frameCount - 1, Math.floor((1 - opts.attackAnim) * frameCount));
    } else if (opts.isWalking) {
      sheetKey = 'dk_run';
      frameCount = 12;
      frameIdx = Math.floor(Math.abs(opts.walkPhase) * 1.8) % frameCount;
    } else {
      sheetKey = 'dk_idle';
      frameCount = 4;
      frameIdx = Math.floor(Math.abs(opts.walkPhase) * 1.0) % frameCount;
    }
  } else {
    // werewolf (96x76, body centered slightly left inside frame -> nudge +10px)
    frameW = 96;
    frameH = 76;
    drawScale = 1.72 * scale;
    footOffset = 2 * scale;
    xNudge = 12 * scale;
    if (opts.attackAnim > 0.05) {
      sheetKey = 'wolf_atk';
      frameCount = 2;
      frameIdx = Math.min(frameCount - 1, Math.floor((1 - opts.attackAnim) * frameCount));
    } else if (opts.isWalking) {
      sheetKey = 'wolf_run';
      frameCount = 6;
      frameIdx = Math.floor(Math.abs(opts.walkPhase) * 1.45) % frameCount;
    } else {
      sheetKey = 'wolf_idle';
      frameCount = 5;
      frameIdx = Math.floor(Math.abs(opts.walkPhase) * 1.15) % frameCount;
    }
  }

  const sheet = gothicAssets.get(sheetKey);
  if (!sheet) return false;

  const dw = frameW * drawScale;
  const dh = frameH * drawScale;
  const lunge = opts.attackAnim > 0.05 ? Math.sin(opts.attackAnim * Math.PI) * 10 * scale : 0;

  ctx.save();
  ctx.translate(x + lunge, y);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(10, 14, 22, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * scale, 22 * scale, 6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.imageSmoothingEnabled = false;
  if (opts.hitFlash > 0.15) {
    ctx.filter = 'brightness(2.2)';
  }

  drawBaked(ctx, sheet, frameIdx * frameW, 0, frameW, frameH, -dw / 2 + xNudge, -dh + footOffset, dw, dh);
  ctx.restore();
  return true;
}

interface GothicEnemySpec {
  sheetKey: string;
  frameW: number;
  frameH: number;
  frameCount: number;
  animSpeed: number;
  baseScale: number;
  flipX?: boolean;
  yHover?: number;
  footPad?: number;
  tintFilter?: string;
  auraColor?: string;
  isAttackSheet?: boolean;
}

function resolveGothicEnemy(kind: EnemyKind, chapter: number, opts: CharacterDrawOpts): GothicEnemySpec | null {
  const biome = getSeasonBiome(chapter).season;
  if (biome === 1) return null; // Season 1 (Yeşil Orman, Ch 1..15) keeps classic Legacy-Fantasy High Forest mobs!

  const attacking = opts.attackAnim > 0.08;
  const walking = opts.isWalking;

  // ── Chapter 2: Buzul Vadi (Frost Ogre & Ice Beasts) ──
  if (biome === 2) {
    if (kind === 'orc' || kind === 'boss_troll' || kind === 'boss_golem') {
      const isFinal = kind === 'boss_golem';
      const isMid = kind === 'boss_troll';
      return {
        sheetKey: attacking ? 'ogre_atk' : walking ? 'ogre_walk' : 'ogre_idle',
        frameW: 144,
        frameH: 80,
        frameCount: attacking ? 7 : walking ? 6 : 4,
        animSpeed: 1.3,
        baseScale: isFinal ? 1.52 : isMid ? 1.34 : 1.16,
        footPad: 2,
        tintFilter: 'hue-rotate(155deg) saturate(1.15) brightness(1.12)', // Frosty Blue Ice Giant!
        auraColor: isFinal || isMid ? 'rgba(56, 189, 248, 0.5)' : undefined,
        isAttackSheet: attacking,
      };
    }
    return null; // Ch2 regular boars/bees remain with icy map backdrop
  }

  // ── Chapter 3: Cehennem Çukuru (Hell-Hound, Fire-Skull, Demon, Hell-Beast Boss) ──
  if (biome === 3) {
    if (kind === 'boss_golem') {
      return {
        sheetKey: attacking ? 'hellbeast_atk' : 'hellbeast_idle',
        frameW: 80,
        frameH: 160,
        frameCount: attacking ? 4 : 6,
        animSpeed: 1.35,
        baseScale: 1.48,
        footPad: 2,
        auraColor: 'rgba(249, 115, 22, 0.58)',
        isAttackSheet: attacking,
      };
    }
    if (kind === 'imp') {
      return {
        sheetKey: 'skull_fly',
        frameW: 96,
        frameH: 112,
        frameCount: 8,
        animSpeed: 1.8,
        baseScale: 0.82,
        yHover: -18 + Math.sin(opts.walkPhase * 1.5) * 6,
        footPad: 8,
        auraColor: 'rgba(239, 68, 68, 0.35)',
      };
    }
    if (kind === 'orc' || kind === 'boss_troll') {
      return {
        sheetKey: attacking ? 'ogre_atk' : walking ? 'ogre_walk' : 'ogre_idle',
        frameW: 144,
        frameH: 80,
        frameCount: attacking ? 7 : walking ? 6 : 4,
        animSpeed: 1.3,
        baseScale: kind === 'boss_troll' ? 1.34 : 1.15,
        footPad: 2,
        tintFilter: 'sepia(0.55) hue-rotate(-38deg) saturate(1.9) brightness(0.95)', // Scorched Lava Ogre
        auraColor: kind === 'boss_troll' ? 'rgba(239, 68, 68, 0.45)' : undefined,
        isAttackSheet: attacking,
      };
    }
    // goblin & skeleton -> Hell-Hound!
    return {
      sheetKey: walking || attacking ? 'hound_run' : 'hound_idle',
      frameW: 64,
      frameH: 48,
      frameCount: walking || attacking ? 5 : 11,
      animSpeed: walking ? 1.8 : 1.4,
      baseScale: 1.56,
      footPad: 2,
    };
  }

  // ── Chapter 4: Karanlık Zindan (Ghost, Flying-Eye-Demon, Shadow Ogre, Winged Skull Demon Boss) ──
  if (biome === 4) {
    if (kind === 'boss_golem') {
      return {
        sheetKey: attacking ? 'demon_atk' : 'demon_idle',
        frameW: attacking ? 192 : 160,
        frameH: attacking ? 176 : 144,
        frameCount: attacking ? 8 : 6,
        animSpeed: 1.25,
        baseScale: 0.92,
        footPad: 14,
        auraColor: 'rgba(56, 189, 248, 0.48)',
        isAttackSheet: attacking,
      };
    }
    if (kind === 'imp') {
      return {
        sheetKey: 'eye_fly',
        frameW: 48,
        frameH: 48,
        frameCount: 8,
        animSpeed: 2.0,
        baseScale: 1.48,
        flipX: true, // Naturally faces right -> flip left!
        yHover: -22 + Math.sin(opts.walkPhase * 1.7) * 6,
        footPad: 10,
      };
    }
    if (kind === 'orc' || kind === 'boss_troll') {
      return {
        sheetKey: attacking ? 'ogre_atk' : walking ? 'ogre_walk' : 'ogre_idle',
        frameW: 144,
        frameH: 80,
        frameCount: attacking ? 7 : walking ? 6 : 4,
        animSpeed: 1.25,
        baseScale: kind === 'boss_troll' ? 1.32 : 1.12,
        footPad: 2,
        tintFilter: 'hue-rotate(210deg) saturate(1.1) brightness(0.75)', // Haunted Crypt Ogre
        auraColor: kind === 'boss_troll' ? 'rgba(168, 85, 247, 0.5)' : undefined,
        isAttackSheet: attacking,
      };
    }
    // goblin & skeleton -> Haunted Ghost!
    return {
      sheetKey: attacking ? 'ghost_atk' : walking ? 'ghost_chase' : 'ghost_idle',
      frameW: 64,
      frameH: 80,
      frameCount: attacking || walking ? 4 : 7,
      animSpeed: 1.35,
      baseScale: 1.34,
      yHover: -8 + Math.sin(opts.walkPhase * 1.4) * 5,
      footPad: 14,
      isAttackSheet: attacking,
    };
  }

  // ── Season 6: Sisli Orman (Mist Wolves, Crows, Moss Ogres, Mist Behemoth boss) ──
  if (biome === 6) {
    if (kind === 'boss_golem') {
      return {
        sheetKey: attacking ? 'hellbeast_atk' : 'hellbeast_idle',
        frameW: 80,
        frameH: 160,
        frameCount: attacking ? 4 : 6,
        animSpeed: 1.3,
        baseScale: 1.5,
        footPad: 2,
        tintFilter: 'hue-rotate(115deg) saturate(0.55) brightness(1.15)',
        auraColor: 'rgba(203, 213, 225, 0.55)',
        isAttackSheet: attacking,
      };
    }
    if (kind === 'imp') {
      return {
        sheetKey: 'crow_fly',
        frameW: 48,
        frameH: 48,
        frameCount: 2,
        animSpeed: 1.6,
        baseScale: 1.35,
        yHover: -24 + Math.sin(opts.walkPhase * 1.5) * 6,
        footPad: 8,
      };
    }
    if (kind === 'orc' || kind === 'boss_troll') {
      return {
        sheetKey: attacking ? 'ogre_atk' : walking ? 'ogre_walk' : 'ogre_idle',
        frameW: 144,
        frameH: 80,
        frameCount: attacking ? 7 : walking ? 6 : 4,
        animSpeed: 1.25,
        baseScale: kind === 'boss_troll' ? 1.34 : 1.14,
        footPad: 2,
        tintFilter: 'hue-rotate(70deg) saturate(0.6) brightness(0.95)', // Moss-covered ogre
        auraColor: kind === 'boss_troll' ? 'rgba(148, 163, 184, 0.5)' : undefined,
        isAttackSheet: attacking,
      };
    }
    // goblin & skeleton -> Mist Wolf (sheet faces right -> flip)
    return {
      sheetKey: 'wolf_run_cycle',
      frameW: 56,
      frameH: 32,
      frameCount: 4,
      animSpeed: walking || attacking ? 1.9 : 0.9,
      baseScale: 1.85,
      flipX: true,
      footPad: 1,
      tintFilter: 'brightness(0.92) saturate(0.7)',
    };
  }

  // ── Season 7: Batık Deniz (Merfolk, Sea Birds, Drowned Spirits, Abyssal Sea Wyrm boss) ──
  if (biome === 7) {
    if (kind === 'boss_golem') {
      return {
        sheetKey: attacking ? 'dragon_atk' : 'dragon_idle',
        frameW: 144,
        frameH: 64,
        frameCount: attacking ? 7 : 6,
        animSpeed: 1.3,
        baseScale: 1.78,
        footPad: 2,
        tintFilter: 'hue-rotate(160deg) saturate(1.25) brightness(1.05)',
        auraColor: 'rgba(34, 211, 238, 0.52)',
        isAttackSheet: attacking,
      };
    }
    if (kind === 'imp') {
      return {
        sheetKey: 'sea_bird',
        frameW: 32,
        frameH: 32,
        frameCount: 7,
        animSpeed: 1.9,
        baseScale: 1.7,
        yHover: -26 + Math.sin(opts.walkPhase * 1.6) * 6,
        footPad: 6,
        tintFilter: 'sepia(0.4) hue-rotate(150deg) saturate(1.6)',
      };
    }
    if (kind === 'orc' || kind === 'boss_troll') {
      return {
        sheetKey: 'sea_ghost',
        frameW: 64,
        frameH: 64,
        frameCount: 6,
        animSpeed: 1.4,
        baseScale: kind === 'boss_troll' ? 1.9 : 1.5,
        yHover: -6 + Math.sin(opts.walkPhase * 1.3) * 4,
        footPad: 10,
        tintFilter: 'hue-rotate(185deg) saturate(1.2)', // Drowned coral spirit
        auraColor: kind === 'boss_troll' ? 'rgba(45, 212, 191, 0.5)' : undefined,
      };
    }
    // goblin & skeleton -> Merfolk
    return {
      sheetKey: 'meerman',
      frameW: 27,
      frameH: 32,
      frameCount: 2,
      animSpeed: 1.3,
      baseScale: 2.3,
      footPad: 1,
    };
  }

  // ── Chapter 5: Ejderha Zirvesi (Hell-Hound, Fire-Skull, Winged Demon, Red Dragon Final Boss!) ──
  if (kind === 'boss_golem') {
    return {
      sheetKey: attacking ? 'dragon_atk' : 'dragon_idle',
      frameW: 144,
      frameH: 64,
      frameCount: attacking ? 7 : 6,
      animSpeed: 1.3,
      baseScale: 1.75,
      footPad: 2,
      auraColor: 'rgba(245, 158, 11, 0.52)',
      isAttackSheet: attacking,
    };
  }
  if (kind === 'imp') {
    return {
      sheetKey: 'skull_fly',
      frameW: 96,
      frameH: 112,
      frameCount: 8,
      animSpeed: 1.9,
      baseScale: 0.84,
      yHover: -18 + Math.sin(opts.walkPhase * 1.6) * 6,
      footPad: 8,
    };
  }
  if (kind === 'boss_troll' || kind === 'orc') {
    return {
      sheetKey: 'demon_idle',
      frameW: 160,
      frameH: 144,
      frameCount: 6,
      animSpeed: 1.25,
      baseScale: kind === 'boss_troll' ? 0.86 : 0.72,
      footPad: 14,
      tintFilter: 'hue-rotate(-135deg) saturate(1.4)', // Crimson-Horned Dragon Guard Demon!
      auraColor: kind === 'boss_troll' ? 'rgba(239, 68, 68, 0.45)' : undefined,
    };
  }
  if (kind === 'skeleton') {
    return {
      sheetKey: attacking ? 'ogre_atk' : walking ? 'ogre_walk' : 'ogre_idle',
      frameW: 144,
      frameH: 80,
      frameCount: attacking ? 7 : walking ? 6 : 4,
      animSpeed: 1.3,
      baseScale: 1.15,
      footPad: 2,
      tintFilter: 'sepia(0.4) hue-rotate(-20deg) saturate(1.6)',
      isAttackSheet: attacking,
    };
  }
  return {
    sheetKey: walking || attacking ? 'hound_run' : 'hound_idle',
    frameW: 64,
    frameH: 48,
    frameCount: walking || attacking ? 5 : 11,
    animSpeed: 1.75,
    baseScale: 1.56,
    footPad: 2,
  };
}

/** Draw Biome-Themed Gothicvania Enemy or Chapter Boss (Chapters 2..5) */
export function drawGothicEnemy(
  ctx: CanvasRenderingContext2D,
  kind: EnemyKind,
  chapter: number,
  x: number,
  y: number,
  opts: CharacterDrawOpts,
): boolean {
  const spec = resolveGothicEnemy(kind, chapter, opts);
  if (!spec) return false;

  const sheet = gothicAssets.get(spec.sheetKey);
  if (!sheet) return false;

  const scale = opts.scale ?? 1;
  const drawScale = spec.baseScale * scale;
  const dw = spec.frameW * drawScale;
  const dh = spec.frameH * drawScale;
  const yHover = (spec.yHover ?? 0) * scale;
  const footPad = (spec.footPad ?? 2) * drawScale;

  let frameIdx = Math.floor(Math.abs(opts.walkPhase) * spec.animSpeed) % spec.frameCount;
  if (spec.isAttackSheet && opts.attackAnim > 0.05) {
    frameIdx = Math.min(spec.frameCount - 1, Math.floor((1 - opts.attackAnim) * spec.frameCount));
  }

  const lunge = opts.attackAnim > 0 ? -Math.sin(opts.attackAnim * Math.PI) * 12 * scale : 0;

  ctx.save();
  ctx.translate(x + lunge, y);

  // Boss / Elite radial aura
  if (spec.auraColor || opts.eliteAura || kind === 'boss_troll' || kind === 'boss_golem') {
    const aura = ctx.createRadialGradient(0, -dh * 0.4 + yHover, 6, 0, -dh * 0.4 + yHover, dw * 0.56);
    aura.addColorStop(0, spec.auraColor ?? 'rgba(168, 85, 247, 0.46)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -dh * 0.4 + yHover, dw * 0.56, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft ground shadow
  ctx.fillStyle = 'rgba(10, 14, 22, 0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 2 * scale, (kind === 'boss_golem' ? 36 : 24) * scale, 6 * scale, 0, 0, Math.PI * 2);
  if (!drawFlags.noShadow) ctx.fill();

  ctx.imageSmoothingEnabled = false;
  const filters: string[] = [];
  if (spec.tintFilter) filters.push(spec.tintFilter);
  if (opts.hitFlash > 0.18) filters.push('brightness(2.2)');
  else if (opts.frozen) filters.push('hue-rotate(175deg) brightness(1.35) saturate(1.6)');
  if (filters.length > 0) ctx.filter = filters.join(' ');

  if (spec.flipX) ctx.scale(-1, 1);

  drawBaked(ctx, sheet, frameIdx * spec.frameW, 0, spec.frameW, spec.frameH, -dw / 2, -dh + footPad + yHover, dw, dh);

  // Flame burn spark indicator
  if (opts.burning && opts.burning > 0) {
    ctx.filter = 'none';
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(dw * 0.2, -dh * 0.6 + yHover, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(dw * 0.2, -dh * 0.6 + yHover, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return true;
}

/** Helper to horizontally tile a parallax PNG layer cleanly */
function drawTiledLayer(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  stageW: number,
  topY: number,
  drawH: number,
  scrollX: number,
  parallax: number,
): void {
  const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const tileW = Math.max(48, Math.round(drawH * aspect));
  const off = ((scrollX * parallax) % tileW + tileW) % tileW;
  for (let x = -off - tileW; x < stageW + tileW; x += tileW) {
    drawBaked(ctx, img, Math.floor(x), topY, tileW + 1, drawH);
  }
}

/**
 * Draw Real Gothicvania Hand-Drawn Parallax Biome Map for Chapters 2, 3, 4, and 5!
 * Works for both Battle Arena (`isLobby = false`) and Full-Bleed Home Lobby (`isLobby = true`).
 * Returns `false` for Chapter 1 (keeps Legacy-Fantasy High Forest) or while PNGs are still loading.
 */
export function drawGothicBiomeMap(
  ctx: CanvasRenderingContext2D,
  stageW: number,
  surfaceBottomY: number,
  scrollX: number,
  chapter: number,
  time: number,
  isLobby: boolean,
  fullCanvasH?: number,
): boolean {
  const biome = getSeasonBiome(chapter).season;
  if (biome === 1) return false;

  const groundY = isLobby ? Math.round((fullCanvasH ?? surfaceBottomY) * 0.69) : surfaceBottomY - 62;
  const totalH = isLobby ? (fullCanvasH ?? surfaceBottomY) : surfaceBottomY;
  const topY = isLobby ? 0 : -260;
  // Full-screen scale: stretch parallax layers to fill sky-to-ground span
  const FS = Math.max(1, (groundY - topY) / 330);

  // Verify primary background image is ready before drawing
  if (biome === 2 && !gothicAssets.get('md_far_mtn')) return false;
  if (biome === 3 && !gothicAssets.get('lava_bg')) return false;
  if (biome === 4 && !gothicAssets.get('castle_bg')) return false;
  if (biome === 5 && !gothicAssets.get('hoard_bg')) return false;
  if (biome === 6 && !gothicAssets.get('mist_back')) return false;
  if (biome === 7 && !gothicAssets.get('uw_far')) return false;
  if (biome > 8) return false;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, topY, stageW, totalH - topY + 4);
  ctx.clip();
  ctx.imageSmoothingEnabled = false;

  // ── CHAPTER 2: BUZUL VADİ (Mountain Dusk + Crisp Frost Grading + Carved Ice-Stone Walkway!) ──
  if (biome === 2) {
    const sky = gothicAssets.get('md_sky');
    const farMtn = gothicAssets.get('md_far_mtn');
    const midMtn = gothicAssets.get('md_mid_mtn');
    const farTrees = gothicAssets.get('md_far_trees');
    const nearTrees = gothicAssets.get('md_near_trees');
    const myst = gothicAssets.get('md_myst');
    const hfTiles = gothicAssets.get('hf_tiles');

    const grad = ctx.createLinearGradient(0, topY, 0, groundY);
    grad.addColorStop(0, '#07223B');
    grad.addColorStop(0.5, '#1D6FA3');
    grad.addColorStop(1, '#BAE6FD');
    ctx.fillStyle = grad;
    ctx.fillRect(0, topY, stageW, groundY - topY + 20);

    const layerH = Math.max(240, groundY - topY);
    ctx.save();
    // Crisp frosty alpine color grading on Mountain Dusk layers
    ctx.filter = 'hue-rotate(-14deg) saturate(0.78) brightness(1.16)';
    if (sky) {
      ctx.globalAlpha = 0.42;
      drawTiledLayer(ctx, sky, stageW, topY, layerH, scrollX, 0.04);
      ctx.globalAlpha = 1;
    }
    if (farMtn) drawTiledLayer(ctx, farMtn, stageW, groundY - 260 * FS, 265 * FS, scrollX, 0.12);
    if (midMtn) drawTiledLayer(ctx, midMtn, stageW, groundY - 240 * FS, 248 * FS, scrollX, 0.24);
    if (farTrees) drawTiledLayer(ctx, farTrees, stageW, groundY - 210 * FS, 222 * FS, scrollX, 0.42);
    if (nearTrees) drawTiledLayer(ctx, nearTrees, stageW, groundY - 196 * FS, 208 * FS, scrollX, 0.65);
    if (myst) {
      ctx.globalAlpha = 0.55;
      drawTiledLayer(ctx, myst, stageW, groundY - 160 * FS, 170 * FS, scrollX + time * 10, 0.35);
    }
    ctx.restore();

    // Rolling Snowbanks along back edge of the walkway
    const driftSpan = 128;
    const driftOff = ((scrollX * 0.85) % driftSpan + driftSpan) % driftSpan;
    for (let dx = -driftOff - driftSpan; dx < stageW + driftSpan; dx += driftSpan) {
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.ellipse(dx + 44, groundY - 2, 54, 15, 0, Math.PI, 0);
      ctx.ellipse(dx + 104, groundY - 2, 46, 13, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(dx + 42, groundY - 3, 40, 10, 0, Math.PI, 0);
      ctx.fill();
    }

    // 1:1 Yeşil Orman Structured Walkway Geometry — Snow-Packed Frost Trail + Carved Ice-Stone Cliff Blocks!
    const cliffY = isLobby ? groundY + 56 : surfaceBottomY - 34;

    // Top snow shoulder border
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, groundY - 7, stageW, 8);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(0, groundY - 1, stageW, 3);

    // Compacted Frost-Cobble Walking Surface (between groundY and cliffY)
    const roadGrad = ctx.createLinearGradient(0, groundY, 0, cliffY + 12);
    roadGrad.addColorStop(0, '#E0F2FE');
    roadGrad.addColorStop(0.24, '#BAE6FD');
    roadGrad.addColorStop(0.72, '#7DD3FC');
    roadGrad.addColorStop(1, '#38BDF8');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, groundY + 1, stageW, Math.max(24, cliffY - groundY + 8));

    // Subtle icy stepping stones & frost tracks on the road so it reads as a real 3D path
    const stoneSpan = 72;
    const stoneOff = ((scrollX * 0.96) % stoneSpan + stoneSpan) % stoneSpan;
    for (let sx = -stoneOff - stoneSpan; sx < stageW + stoneSpan; sx += stoneSpan) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(sx + 22, groundY + 18, 16, 4.5, 0, 0, Math.PI * 2);
      ctx.ellipse(sx + 54, groundY + 30, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(14, 116, 144, 0.24)';
      ctx.fillRect(sx + 10, groundY + 21, 24, 2);
      ctx.fillRect(sx + 44, groundY + 33, 20, 2);
    }

    // Deep Frozen Abyss below cliffY
    ctx.fillStyle = '#0B1D33';
    ctx.fillRect(0, cliffY + 8, stageW, Math.max(0, totalH - cliffY));

    // Real Carved Frost-Rock Cliff Blocks along the front edge (matching Yeşil Orman's 80x64 front blocks!)
    if (hfTiles) {
      ctx.save();
      ctx.filter = 'hue-rotate(125deg) saturate(0.75) brightness(1.32)';
      const tileW = 80;
      const tileOff = ((scrollX * 1.0) % tileW + tileW) % tileW;
      for (let tx = -tileOff - tileW; tx < stageW + tileW; tx += tileW) {
        drawBaked(ctx, hfTiles, 0, 0, 80, 64, Math.floor(tx), cliffY, tileW, 64);
      }
      ctx.restore();
    }

    // Crisp White Snow Cap & Hanging Crystal Icicles on top of the front cliff blocks
    const snowOff = ((scrollX * 1.0) % 36 + 36) % 36;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, cliffY - 2, stageW, 7);
    for (let ix = -snowOff - 36; ix < stageW + 36; ix += 36) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ix + 10, cliffY + 4, 6, 0, Math.PI);
      ctx.arc(ix + 24, cliffY + 3, 5, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.moveTo(ix + 14, cliffY + 5);
      ctx.lineTo(ix + 21, cliffY + 5);
      ctx.lineTo(ix + 17.5, cliffY + 17);
      ctx.closePath();
      ctx.fill();
    }
  }

  // ── CHAPTER 3: CEHENNEM ÇUKURU (Lava Cavern + Carved Volcanic Basalt Walkway & Magma Ledge!) ──
  else if (biome === 3) {
    const bg = gothicAssets.get('lava_bg')!;
    const rocks = gothicAssets.get('lava_rocks');
    const lavaTile = gothicAssets.get('lava_tile');
    const hfTiles = gothicAssets.get('hf_tiles');
    const crystal1 = gothicAssets.get('rp_crystal1');

    const grad = ctx.createLinearGradient(0, topY, 0, groundY);
    grad.addColorStop(0, '#120204');
    grad.addColorStop(0.55, '#450A0A');
    grad.addColorStop(1, '#C2410C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, topY, stageW, totalH - topY + 10);

    const bgH = Math.max(280, groundY - topY + 24);
    drawTiledLayer(ctx, bg, stageW, groundY - bgH + 16, bgH, scrollX, 0.14);
    if (rocks) {
      const rocksH = Math.max(260, groundY - topY + 20);
      drawTiledLayer(ctx, rocks, stageW, topY - 6, rocksH, scrollX, 0.38);
    }

    // Glowing Crimson Crystals & Jagged Basalt Ridges along back edge of road
    const propSpan = 176;
    const propOff = ((scrollX * 0.85) % propSpan + propSpan) % propSpan;
    for (let px = -propOff - propSpan; px < stageW + propSpan; px += propSpan) {
      ctx.fillStyle = '#260B0E';
      ctx.beginPath();
      ctx.moveTo(px + 8, groundY + 2);
      ctx.lineTo(px + 34, groundY - 26);
      ctx.lineTo(px + 64, groundY + 2);
      ctx.lineTo(px + 98, groundY - 18);
      ctx.lineTo(px + 132, groundY + 2);
      ctx.closePath();
      ctx.fill();
      if (crystal1) {
        drawBaked(ctx, crystal1, Math.floor(px + 56), groundY - 28, 28, 30);
      }
    }

    const cliffY = isLobby ? groundY + 56 : surfaceBottomY - 34;

    // Top Scorched Rim with Molten Ember Line
    ctx.fillStyle = '#451A1C';
    ctx.fillRect(0, groundY - 6, stageW, 7);
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(0, groundY - 1, stageW, 2);

    // Structured Volcanic Basalt Walkway (Rich Ash-Bronze -> Charred Obsidian with real depth!)
    const roadGrad = ctx.createLinearGradient(0, groundY, 0, cliffY + 10);
    roadGrad.addColorStop(0, '#5C241E');
    roadGrad.addColorStop(0.22, '#471B18');
    roadGrad.addColorStop(0.7, '#2E1011');
    roadGrad.addColorStop(1, '#1A0809');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, groundY + 1, stageW, Math.max(24, cliffY - groundY + 10));

    // Glowing Magma Fissures & Basalt Slabs across the road
    const pulse = 0.68 + 0.32 * Math.sin(time * 4.0);
    const slabSpan = 96;
    const slabOff = ((scrollX * 0.96) % slabSpan + slabSpan) % slabSpan;
    for (let sx = -slabOff - slabSpan; sx < stageW + slabSpan; sx += slabSpan) {
      // Basalt flagstone highlight
      ctx.fillStyle = 'rgba(154, 52, 18, 0.35)';
      ctx.fillRect(sx + 8, groundY + 9, 36, 12);
      ctx.fillRect(sx + 52, groundY + 25, 34, 12);
      ctx.fillStyle = 'rgba(15, 4, 6, 0.55)';
      ctx.fillRect(sx + 8, groundY + 21, 36, 2);
      ctx.fillRect(sx + 52, groundY + 37, 34, 2);

      // Glowing magma vein
      ctx.strokeStyle = `rgba(251, 146, 60, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx + 14, groundY + 31);
      ctx.lineTo(sx + 32, groundY + 24);
      ctx.lineTo(sx + 48, groundY + 34);
      ctx.stroke();
    }

    // Bubbling Lava River in the abyss below cliffY
    if (lavaTile) {
      drawTiledLayer(ctx, lavaTile, stageW, cliffY + 18, 48, scrollX + time * 20, 0.85);
    }

    // Carved Volcanic Rock Cliff Blocks along the front edge (Seamless Scorched Obsidian Cliff Blocks!)
    if (hfTiles) {
      ctx.save();
      ctx.filter = 'sepia(0.85) hue-rotate(-50deg) saturate(2.4) brightness(0.68)';
      const tw = 80;
      const tOff = ((scrollX * 1.0) % tw + tw) % tw;
      for (let tx = -tOff - tw; tx < stageW + tw; tx += tw) {
        drawBaked(ctx, hfTiles, 0, 0, 80, 64, Math.floor(tx), cliffY, tw, 64);
      }
      ctx.restore();
    }
    // Glowing molten magma rim along top of front cliff blocks
    ctx.fillStyle = `rgba(251, 146, 60, ${(0.75 + 0.25 * Math.sin(time * 4.5)).toFixed(2)})`;
    ctx.fillRect(0, cliffY - 1, stageW, 3);
  }

  // ── CHAPTER 4: KARANLIK ZİNDAN (Completely Rebuilt: Full Moon + Gothic Cathedral Town + Haunted Skull Trees + Stone Road!) ──
  else if (biome === 4) {
    const ntClouds = gothicAssets.get('nt_clouds');
    const ntMtn = gothicAssets.get('nt_mtn');
    const ntForest = gothicAssets.get('nt_forest');
    const horrorTown = gothicAssets.get('horror_town');
    const hauntTree1 = gothicAssets.get('haunt_tree1');
    const hauntTree2 = gothicAssets.get('haunt_tree2');
    const hfTiles = gothicAssets.get('hf_tiles');

    // Deep Royal Violet-Indigo Night Sky
    const grad = ctx.createLinearGradient(0, topY, 0, groundY);
    grad.addColorStop(0, '#070514');
    grad.addColorStop(0.45, '#1B1138');
    grad.addColorStop(0.82, '#311E5E');
    grad.addColorStop(1, '#4C2882');
    ctx.fillStyle = grad;
    ctx.fillRect(0, topY, stageW, totalH - topY + 10);

    // Full Glowing Blood-Violet Moon & Halo in upper sky
    const moonX = stageW * 0.76;
    const moonY = isLobby ? 148 : 82;
    const moonHalo = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 96);
    moonHalo.addColorStop(0, 'rgba(243, 232, 255, 0.95)');
    moonHalo.addColorStop(0.32, 'rgba(192, 132, 252, 0.42)');
    moonHalo.addColorStop(1, 'rgba(192, 132, 252, 0)');
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 96, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F3E8FF';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 22, 0, Math.PI * 2);
    ctx.fill();

    // Layer 1: Transparent Night Clouds drifting across the moonlit sky (zero solid rectangle cutoff!)
    if (ntClouds) {
      ctx.save();
      ctx.filter = 'hue-rotate(90deg) saturate(1.4) brightness(1.15)';
      ctx.globalAlpha = 0.65;
      drawTiledLayer(ctx, ntClouds, stageW, groundY - 320 * FS, 180 * FS, scrollX + time * 5, 0.08);
      ctx.restore();
    }

    // Layer 2: Distant Dark Mountain Peaks
    if (ntMtn) {
      ctx.save();
      ctx.filter = 'hue-rotate(95deg) saturate(1.25) brightness(0.95)';
      drawTiledLayer(ctx, ntMtn, stageW, groundY - 265 * FS, 268 * FS, scrollX, 0.14);
      ctx.restore();
    }

    // Layer 3: Gothic Cathedral Spires & Illuminated Haunted Castle Windows!
    if (horrorTown) {
      ctx.save();
      ctx.filter = 'hue-rotate(175deg) saturate(1.15) brightness(0.98)';
      drawTiledLayer(ctx, horrorTown, stageW, groundY - 236 * FS, 240 * FS, scrollX, 0.24);
      ctx.restore();
    }

    // Layer 4: Transparent Night Pine Ridge Silhouette along base of town (100% transparent sky above!)
    if (ntForest) {
      ctx.save();
      ctx.filter = 'hue-rotate(95deg) saturate(1.3) brightness(0.9)';
      ctx.globalAlpha = 0.78;
      drawTiledLayer(ctx, ntForest, stageW, groundY - 126 * FS, 130 * FS, scrollX, 0.4);
      ctx.restore();
    }

    // Layer 5: Transparent Gnarled Skull Trees (`tree.png` & `tree-2.png`) flanking the dungeon path!
    if (hauntTree1 && hauntTree2) {
      const treeSpan = 260;
      const tOff = ((scrollX * 0.64) % treeSpan + treeSpan) % treeSpan;
      for (let tx = -tOff - treeSpan; tx < stageW + treeSpan; tx += treeSpan) {
        drawBaked(ctx, hauntTree1, Math.floor(tx - 10), groundY - 168, 165, 174);
        drawBaked(ctx, hauntTree2, Math.floor(tx + 128), groundY - 142, 150, 148);
      }
    }

    // Spectral Purple Ground Mist along back edge of road
    const mist = ctx.createLinearGradient(0, groundY - 44, 0, groundY + 8);
    mist.addColorStop(0, 'rgba(139, 92, 246, 0)');
    mist.addColorStop(1, 'rgba(109, 40, 217, 0.42)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, groundY - 44, stageW, 52);

    // Structured Cursed Flagstone Dungeon Walkway
    const cliffY = isLobby ? groundY + 56 : surfaceBottomY - 34;

    // Top mossy-violet curb stones
    ctx.fillStyle = '#7C3AED';
    ctx.fillRect(0, groundY - 6, stageW, 4);
    ctx.fillStyle = '#4C1D95';
    ctx.fillRect(0, groundY - 2, stageW, 3);

    // Slate-Violet Cobblestone Road Surface
    const roadGrad = ctx.createLinearGradient(0, groundY, 0, cliffY + 10);
    roadGrad.addColorStop(0, '#43386B');
    roadGrad.addColorStop(0.28, '#322954');
    roadGrad.addColorStop(0.74, '#211A3B');
    roadGrad.addColorStop(1, '#120E24');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, groundY + 1, stageW, Math.max(24, cliffY - groundY + 10));

    // Carved Dungeon Flagstones & Glowing Arcane Runes on the walkway
    const flagSpan = 88;
    const flagOff = ((scrollX * 0.96) % flagSpan + flagSpan) % flagSpan;
    const runeGlow = 0.55 + 0.4 * Math.sin(time * 3.2);
    for (let fx = -flagOff - flagSpan; fx < stageW + flagSpan; fx += flagSpan) {
      ctx.fillStyle = 'rgba(139, 92, 246, 0.24)';
      ctx.fillRect(fx + 6, groundY + 8, 36, 13);
      ctx.fillRect(fx + 48, groundY + 24, 34, 13);
      ctx.fillStyle = 'rgba(9, 6, 20, 0.65)';
      ctx.fillRect(fx + 6, groundY + 21, 36, 2);
      ctx.fillRect(fx + 48, groundY + 37, 34, 2);

      // Glowing cyan-violet rune sigil between flagstones
      ctx.fillStyle = `rgba(192, 132, 252, ${runeGlow.toFixed(2)})`;
      ctx.fillRect(fx + 22, groundY + 30, 8, 2);
      ctx.fillRect(fx + 25, groundY + 27, 2, 8);
    }

    // Front Carved Dungeon Stone Cliff Wall (Tinted Forest Stone Blocks!)
    if (hfTiles) {
      ctx.save();
      ctx.filter = 'hue-rotate(185deg) saturate(1.15) brightness(0.78)';
      const tw = 80;
      const tOff = ((scrollX * 1.0) % tw + tw) % tw;
      for (let tx = -tOff - tw; tx < stageW + tw; tx += tw) {
        drawBaked(ctx, hfTiles, 0, 0, 80, 64, Math.floor(tx), cliffY, tw, 64);
      }
      ctx.restore();
    }
  }

  // ── CHAPTER 5: EJDERHA ZİRVESİ (Completely Rebuilt: Volcanic Sunset Sky + Canyon Peaks + Rocky Arch + Golden Hoard!) ──
  else if (biome === 5) {
    const mcClouds = gothicAssets.get('mc_clouds');
    const mcFarMtn = gothicAssets.get('mc_far_mtn');
    const mcCanyon = gothicAssets.get('mc_canyon');
    const rpNear = gothicAssets.get('rp_near');
    const backGold = gothicAssets.get('hoard_back_gold');
    const frontGold = gothicAssets.get('hoard_gold');
    const groundTile = gothicAssets.get('hoard_ground');

    // Dramatic Dragon-Peak Volcanic Sunset Sky Gradient
    const grad = ctx.createLinearGradient(0, topY, 0, groundY);
    grad.addColorStop(0, '#1F060D');
    grad.addColorStop(0.38, '#7F1D1D');
    grad.addColorStop(0.74, '#EA580C');
    grad.addColorStop(1, '#FACC15');
    ctx.fillStyle = grad;
    ctx.fillRect(0, topY, stageW, totalH - topY + 10);

    // Blazing Golden Dragon Sun on the horizon
    const sunX = stageW * 0.5;
    const sunY = groundY - 125;
    const sunGrad = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120);
    sunGrad.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
    sunGrad.addColorStop(0.35, 'rgba(251, 146, 60, 0.55)');
    sunGrad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 120, 0, Math.PI * 2);
    ctx.fill();

    // Layer 1: High Volcanic Storm Clouds (Mountain Dusk Version C)
    if (mcClouds) {
      drawTiledLayer(ctx, mcClouds, stageW, groundY - 310 * FS, 185 * FS, scrollX + time * 6, 0.08);
    }

    // Layer 2: Distant Crimson Mountain Peaks
    if (mcFarMtn) {
      drawTiledLayer(ctx, mcFarMtn, stageW, groundY - 245 * FS, 248 * FS, scrollX, 0.16);
    }

    // Layer 3: Lava-Filled Canyon Cliffs (Mountain Dusk Version C Canyon with Glowing Magma River!)
    if (mcCanyon) {
      drawTiledLayer(ctx, mcCanyon, stageW, groundY - 215 * FS, 220 * FS, scrollX, 0.28);
    }

    // Layer 4: Giant Natural Stone Archways (Rocky Pass Near Layer!)
    if (rpNear) {
      drawTiledLayer(ctx, rpNear, stageW, groundY - 185 * FS, 190 * FS, scrollX, 0.45);
    }

    // Layer 5: Gleaming Dragon Treasure Hoard (Golden Hills & Treasure Chests along the trail edge!)
    if (backGold) drawTiledLayer(ctx, backGold, stageW, groundY - 102 * FS, 102 * FS, scrollX, 0.62);
    if (frontGold) drawTiledLayer(ctx, frontGold, stageW, groundY - 74 * FS, 78 * FS, scrollX, 0.78);

    // Structured Royal Dragon-Citadel Walkway & Golden Stone Ledge
    const cliffY = isLobby ? groundY + 56 : surfaceBottomY - 34;

    // Gleaming Gold Top Curb
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(0, groundY - 6, stageW, 3);
    ctx.fillStyle = '#D97706';
    ctx.fillRect(0, groundY - 3, stageW, 4);

    // Imperial Crimson-Bronze & Gold Walkway Surface
    const roadGrad = ctx.createLinearGradient(0, groundY, 0, cliffY + 10);
    roadGrad.addColorStop(0, '#78350F');
    roadGrad.addColorStop(0.25, '#5C2415');
    roadGrad.addColorStop(0.72, '#3B1510');
    roadGrad.addColorStop(1, '#1F0A08');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, groundY + 1, stageW, Math.max(24, cliffY - groundY + 10));

    // Royal Gold-Trimmed Paving Stones & Scattered Gold Coins on the Road
    const paveSpan = 84;
    const paveOff = ((scrollX * 0.96) % paveSpan + paveSpan) % paveSpan;
    for (let px = -paveOff - paveSpan; px < stageW + paveSpan; px += paveSpan) {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.32)';
      ctx.fillRect(px + 8, groundY + 9, 34, 12);
      ctx.fillRect(px + 48, groundY + 25, 30, 12);
      ctx.fillStyle = 'rgba(254, 240, 138, 0.75)';
      ctx.beginPath();
      ctx.arc(px + 24, groundY + 32, 2.5, 0, Math.PI * 2);
      ctx.arc(px + 66, groundY + 15, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Deep Dark Abyss below cliffY so bottom area is never mustard-yellow
    ctx.fillStyle = '#0F0706';
    ctx.fillRect(0, cliffY + 8, stageW, Math.max(0, totalH - cliffY));

    // Front Carved Golden-Crowned Dragon Lair Cliff Blocks
    if (groundTile) {
      const tw = 52;
      const off = ((scrollX * 1.0) % tw + tw) % tw;
      for (let tx = -off - tw; tx < stageW + tw; tx += tw) {
        drawBaked(ctx, groundTile, 0, 0, 48, 48, Math.floor(tx), cliffY - 2, tw + 1, 56);
      }
    }
  }

  // ── SEASON 6: SİSLİ ORMAN (Mist Forest parallax + mossy stone trail) ──
  else if (biome === 6) {
    const back = gothicAssets.get('mist_back')!;
    const backTrees = gothicAssets.get('mist_back_trees');
    const tree = gothicAssets.get('mist_tree');
    const rocks = gothicAssets.get('mist_rocks');

    const grad = ctx.createLinearGradient(0, topY, 0, groundY);
    grad.addColorStop(0, '#5B6B73');
    grad.addColorStop(0.55, '#9FB4B4');
    grad.addColorStop(1, '#C9D8D2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, topY, stageW, totalH - topY + 10);

    // Every layer is stretched over the full sky-to-ground span so the forest fills the whole screen.
    const fullH = Math.max(260, groundY - topY + 18);
    drawTiledLayer(ctx, back, stageW, groundY - fullH + 18, fullH, scrollX, 0.12);
    if (backTrees) drawTiledLayer(ctx, backTrees, stageW, groundY - fullH + 14, fullH, scrollX, 0.26);
    if (tree) drawTiledLayer(ctx, tree, stageW, groundY - fullH + 10, fullH, scrollX, 0.42);
    if (rocks) drawTiledLayer(ctx, rocks, stageW, groundY - fullH * 0.62 + 8, fullH * 0.62, scrollX, 0.62);

    // Low drifting fog bank
    const fog = ctx.createLinearGradient(0, groundY - 70, 0, groundY + 6);
    fog.addColorStop(0, 'rgba(226, 232, 240, 0)');
    fog.addColorStop(1, 'rgba(226, 232, 240, 0.55)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, groundY - 70, stageW, 76);

    const cliffY = isLobby ? groundY + 56 : surfaceBottomY - 34;
    ctx.fillStyle = '#65A30D';
    ctx.fillRect(0, groundY - 5, stageW, 4);
    const roadGrad = ctx.createLinearGradient(0, groundY, 0, cliffY + 10);
    roadGrad.addColorStop(0, '#4B5D4F');
    roadGrad.addColorStop(0.5, '#36453B');
    roadGrad.addColorStop(1, '#1F2A24');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, groundY - 1, stageW, Math.max(24, cliffY - groundY + 10));
    const span = 76;
    const off = ((scrollX * 0.96) % span + span) % span;
    for (let px = -off - span; px < stageW + span; px += span) {
      ctx.fillStyle = 'rgba(203, 213, 225, 0.16)';
      ctx.fillRect(px + 6, groundY + 10, 30, 11);
      ctx.fillRect(px + 42, groundY + 26, 26, 11);
      ctx.fillStyle = 'rgba(132, 204, 22, 0.5)';
      ctx.fillRect(px + 30, groundY + 4, 8, 3);
    }
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, cliffY + 8, stageW, Math.max(0, totalH - cliffY));
  }

  // ── SEASON 8: KAVURUCU ÇÖL (procedural pixel desert: pyramids, ruins, cacti) ──
  else if (biome === 8) {
    drawDesertBiome(ctx, stageW, topY, groundY, totalH, scrollX, time, isLobby ? groundY + 56 : surfaceBottomY - 34);
  }

  // ── SEASON 7: BATIK DENİZ (Underwater ruins + sunken ships on a sandy sea floor) ──
  else if (biome === 7) {
    const far = gothicAssets.get('uw_far')!;
    const sand = gothicAssets.get('uw_sand');
    const fg1 = gothicAssets.get('uw_fg1');
    const fg2 = gothicAssets.get('uw_fg2');
    const shipMid = gothicAssets.get('ship_mid');
    const shipFront = gothicAssets.get('ship_front');

    const grad = ctx.createLinearGradient(0, topY, 0, groundY);
    grad.addColorStop(0, '#04263D');
    grad.addColorStop(0.6, '#0E5A8A');
    grad.addColorStop(1, '#2C83C4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, topY, stageW, totalH - topY + 10);

    // Sun rays from the surface
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#BAE6FD';
    for (let r = 0; r < 4; r++) {
      const rx = ((r * 130 + time * 8 - scrollX * 0.05) % (stageW + 200) + stageW + 200) % (stageW + 200) - 100;
      ctx.beginPath();
      ctx.moveTo(rx, topY);
      ctx.lineTo(rx + 40, topY);
      ctx.lineTo(rx + 120, groundY);
      ctx.lineTo(rx + 60, groundY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Underwater layers are stretched over the full water column so the sea fills the whole screen.
    const fullH = Math.max(260, groundY - topY + 18);
    drawTiledLayer(ctx, far, stageW, groundY - fullH + 14, fullH, scrollX, 0.16);
    if (sand) drawTiledLayer(ctx, sand, stageW, groundY - fullH + 14, fullH, scrollX, 0.3);
    if (shipMid) {
      const span = 360;
      const off = ((scrollX * 0.44) % span + span) % span;
      for (let sx = -off; sx < stageW + span; sx += span) {
        drawBaked(ctx, shipMid, Math.floor(sx + 40), groundY - 96, 152, 118);
      }
    }
    if (fg1) drawTiledLayer(ctx, fg1, stageW, groundY - fullH * 0.8 + 14, fullH * 0.8, scrollX, 0.5);
    if (fg2) drawTiledLayer(ctx, fg2, stageW, groundY - fullH * 0.7 + 14, fullH * 0.7, scrollX, 0.62);
    if (shipFront) {
      const span = 520;
      const off = ((scrollX * 0.7) % span + span) % span;
      for (let sx = -off; sx < stageW + span; sx += span) {
        drawBaked(ctx, shipFront, Math.floor(sx + 280), groundY - 150, 130, 152);
      }
    }

    const cliffY = isLobby ? groundY + 56 : surfaceBottomY - 34;
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(0, groundY - 5, stageW, 4);
    const roadGrad = ctx.createLinearGradient(0, groundY, 0, cliffY + 10);
    roadGrad.addColorStop(0, '#D9B98A');
    roadGrad.addColorStop(0.5, '#B08D61');
    roadGrad.addColorStop(1, '#6B5235');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, groundY - 1, stageW, Math.max(24, cliffY - groundY + 10));
    const span = 90;
    const off = ((scrollX * 0.96) % span + span) % span;
    for (let px = -off - span; px < stageW + span; px += span) {
      ctx.fillStyle = 'rgba(120, 53, 15, 0.22)';
      ctx.beginPath();
      ctx.ellipse(px + 20, groundY + 16, 14, 3, 0, 0, Math.PI * 2);
      ctx.ellipse(px + 62, groundY + 32, 18, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F472B6';
      ctx.fillRect(px + 44, groundY + 6, 3, 6);
    }
    ctx.fillStyle = '#082F49';
    ctx.fillRect(0, cliffY + 8, stageW, Math.max(0, totalH - cliffY));
  }

  // Atmospheric Looping PixelFX Biome Props (Ice Crystal Ch2, Fire Brazier Ch3 & Ch5, Spirit Flame Ch4!)
  const fxTimeSec = isLobby ? time * 0.2 : time;
  const fxPropSpan = 290;
  const fxPropOff = ((scrollX * 0.88) % fxPropSpan + fxPropSpan) % fxPropSpan;
  for (let i = -1; i <= Math.ceil(stageW / fxPropSpan) + 1; i++) {
    const fxX = i * fxPropSpan - fxPropOff + 96;
    if (fxX < -60 || fxX > stageW + 60) continue;
    if (biome === 2) {
      pixelFx.drawLoop(ctx, 'ice-crystal', fxX, groundY - 8 + Math.sin(fxTimeSec * 2.2 + i) * 5, fxTimeSec, 0.48, i * 0.7);
    } else if (biome === 3 || biome === 5) {
      pixelFx.drawLoop(ctx, 'brazier', fxX, groundY + 4, fxTimeSec, 0.5, i * 0.9);
    } else if (biome === 4) {
      pixelFx.drawLoop(ctx, 'spirit-flame', fxX, groundY - 22 + Math.sin(fxTimeSec * 2 + i) * 6, fxTimeSec, 0.52, i * 0.6);
    }
  }

  // Atmospheric Weather Particles (Snow Ch2, Embers Ch3, Ghost Wisps Ch4, Gold Sparks Ch5)
  const moteColor =
    biome === 2 ? '#FFFFFF' : biome === 3 ? '#FB923C' : biome === 4 ? '#C4B5FD' : biome === 6 ? '#E2E8F0' : biome === 7 ? '#A5F3FC' : biome === 8 ? '#FFE8B0' : '#FDE047';
  const moteCount = biome === 2 ? 28 : 20;
  for (let i = 0; i < moteCount; i++) {
    const mx = ((i * 71 + time * (biome === 2 ? -14 : 12 + (i % 4) * 5)) % (stageW + 20) + stageW + 20) % (stageW + 20) - 10;
    const baseY = (i * 53) % Math.max(80, groundY);
    const my =
      biome === 2
        ? ((baseY + time * 30) % (groundY + 28))
        : biome === 3 || biome === 5 || biome === 7
          ? groundY - ((baseY + time * 26) % Math.max(80, groundY))
          : baseY + Math.sin(time * 1.3 + i) * 10;
    const alpha = 0.28 + 0.6 * (0.5 + 0.5 * Math.sin(time * 2.1 + i * 1.7));
    ctx.fillStyle = moteColor;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(mx, my, 1.7 + (i % 3) * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Lobby Scrims (top chapter pill contrast & bottom SAVAŞ CTA contrast)
  if (isLobby) {
    const topScrim = ctx.createLinearGradient(0, 0, 0, 172);
    topScrim.addColorStop(0, 'rgba(8, 12, 22, 0.54)');
    topScrim.addColorStop(1, 'rgba(8, 12, 22, 0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, stageW, 172);

    const botScrim = ctx.createLinearGradient(0, groundY + 52, 0, totalH);
    botScrim.addColorStop(0, 'rgba(8, 12, 20, 0)');
    botScrim.addColorStop(0.55, 'rgba(8, 12, 20, 0.68)');
    botScrim.addColorStop(1, 'rgba(6, 10, 16, 0.92)');
    ctx.fillStyle = botScrim;
    ctx.fillRect(0, groundY + 52, stageW, totalH - groundY - 52);
  }

  ctx.restore();
  return true;
}
