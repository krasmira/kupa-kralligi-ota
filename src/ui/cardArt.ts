/**
 * 16 Custom Hand-Illustrated Comic-RPG Skill Card Artworks (512x512 HD, Non-Pixel!)
 * Stored in `public/assets/cards/<skillId>.png`.
 */

const VALID_CARDS = new Set([
  'extra_shot',
  'armor',
  'atk_up',
  'hp_heal',
  'lifesteal',
  'ricochet',
  'headshot',
  'balls_on_hit',
  'bonus_cup',
  'crit',
  'freeze',
  'dodge',
  'thorns',
  'burn',
  'gold_drop',
  'gate_boost',
]);

const SPECIAL_CARD_ART_MAP: Record<string, { baseArt: string; tint: string }> = {
  true_dmg: { baseArt: 'crit', tint: 'grayscale(0.4) brightness(1.25) contrast(1.1)' },
  anti_heal: { baseArt: 'burn', tint: 'hue-rotate(-25deg) saturate(1.6) brightness(0.9)' },
  haste: { baseArt: 'extra_shot', tint: 'hue-rotate(150deg) saturate(1.3)' },
  st_bleed: { baseArt: 'crit', tint: 'hue-rotate(-40deg) saturate(1.5) brightness(0.95)' },
  st_poison: { baseArt: 'burn', tint: 'hue-rotate(80deg) saturate(1.3)' },
  st_chill: { baseArt: 'freeze', tint: 'hue-rotate(20deg) saturate(1.4) brightness(1.08)' },
  st_stun: { baseArt: 'headshot', tint: 'hue-rotate(35deg) saturate(1.4)' },
  st_blind: { baseArt: 'dodge', tint: 'sepia(0.6) hue-rotate(-15deg) saturate(1.3)' },
};

export function getSkillCardArtSvg(skillId: string): string {
  const mapped = SPECIAL_CARD_ART_MAP[skillId];
  const safeId = mapped ? mapped.baseArt : VALID_CARDS.has(skillId) || skillId.startsWith('hero_') ? skillId : 'atk_up';
  const styleAttr = mapped ? ` style="filter:${mapped.tint}"` : '';
  const src = `./assets/cards/${safeId}.png`;
  return `
    <div class="gi-card-scene gi-card-scene--hd">
      <img
        class="hd-card-art"
        src="${src}"${styleAttr}
        alt=""
        aria-hidden="true"
      />
    </div>
  `;
}
