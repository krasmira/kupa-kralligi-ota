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

const SPECIAL_CARD_ART_MAP: Record<string, { baseArt: string; tint: string }> = {};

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
