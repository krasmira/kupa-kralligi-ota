import { setExtraTint } from './filterCache';
import { getSeasonBiome, heroSizeFix } from './data';
import { drawGothicEnemy, drawGothicHero } from './gothicAssets';
import { drawExtraHero } from './extraHeroes';
import { drawDistinctHero } from './heroSprites';
import { drawLegacyEnemy, drawLegacyHero } from './legacyAssets';
import { drawPixelEnemy, drawPixelHero } from './pixelSprites';
import { drawShadowBoss, drawShadowHero } from './shadowAssets';
import type { EnemyKind, HeroId } from './types';
import { drawMonsterArt, isMonsterArt } from './monsters';

export interface CharacterDrawOpts {
  /** Extra colour tint (enemy species variants) */
  tint?: string;
  walkPhase: number;
  isWalking: boolean;
  attackAnim: number;
  hitFlash: number;
  scale?: number;
  frozen?: boolean;
  burning?: number;
  eliteAura?: boolean;
  chapter?: number;
  /** New hand-drawn monster sheet (overrides kind/chapter lookup). */
  art?: string;
}

export function drawFullBodyHero(
  ctx: CanvasRenderingContext2D,
  heroId: HeroId,
  x: number,
  y: number,
  rawOpts: CharacterDrawOpts,
): void {
  const opts = { ...rawOpts, scale: (rawOpts.scale ?? 1) * heroSizeFix(heroId) };
  // Gothicvania heroes 9..12: Grim Reaper, Venom Toad, Nightmare Steed, Wind Dancer
  if (drawExtraHero(ctx, heroId, x, y, opts)) return;
  // Real Gothicvania playable heroes: Bridge Heroine, Terrible Knight, WereWolf
  if (drawGothicHero(ctx, heroId, x, y, opts)) return;
  // Real SHADOW Series heroes: Blind Huntress (woodie), Shadeflit (rogue), Hallokin (mage)
  if (drawShadowHero(ctx, heroId, x, y, opts)) return;
  // Horned Viking Barbarian
  if (drawDistinctHero(ctx, heroId, x, y, opts)) return;
  // Real Legacy-Fantasy animated broadsword Knight
  if (drawLegacyHero(ctx, heroId, x, y, opts)) return;
  drawPixelHero(ctx, heroId, x, y, opts);
}

export function drawFullBodyEnemy(
  ctx: CanvasRenderingContext2D,
  kind: EnemyKind,
  x: number,
  y: number,
  opts: CharacterDrawOpts,
): void {
  if (isMonsterArt(opts.art) && drawMonsterArt(ctx, opts.art, x, y, opts)) return;
  setExtraTint(opts.tint);
  try {
    // Real Gothicvania biome enemies & chapter bosses for Seasons 2..7!
    const season = opts.chapter ? getSeasonBiome(opts.chapter).season : 1;
    if (season >= 2 && drawGothicEnemy(ctx, kind, opts.chapter ?? 1, x, y, opts)) return;
    // Real SHADOW Series - Shadowed Wetlands Boss v1.1 for Chapter 1 Final Boss!
    if (kind === 'boss_golem' && drawShadowBoss(ctx, x, y, opts)) return;
    if (!drawLegacyEnemy(ctx, kind, x, y, opts)) {
      drawPixelEnemy(ctx, kind, x, y, opts);
    }
  } finally {
    setExtraTint(null);
  }
}
