/**
 * Crisp Glossy Vector RPG Icons (Cup Heroes / Clash / Brawl Stars UI Style)
 * Smooth illustrated SVGs with clean dark outlines & highlights for ALL menus,
 * while keeping in-game combat & characters authentic pixel-art!
 */

export type IconName =
  | 'coin'
  | 'gem'
  | 'cup'
  | 'ball'
  | 'sword'
  | 'shield'
  | 'heart'
  | 'lifesteal'
  | 'multishot'
  | 'crit'
  | 'headshot'
  | 'ricochet'
  | 'freeze'
  | 'ballsOnHit'
  | 'bonusCup'
  | 'dodge'
  | 'thorns'
  | 'burn'
  | 'goldDrop'
  | 'gateBoost'
  | 'chest'
  | 'gear'
  | 'reroll'
  | 'crown'
  | 'helm'
  | 'boots'
  | 'ring'
  | 'amulet'
  | 'skull'
  | 'speed'
  | 'check'
  | 'play'
  | 'map'
  | 'quest'
  | 'talent'
  | 'anvil'
  | 'powerUp';

const INK = '#141724';

const VECTOR_ICONS: Record<IconName, string> = {
  // Gold Coin
  coin: `<svg viewBox="0 0 36 36" fill="none">
    <circle cx="18" cy="18" r="15" fill="#F59E0B" stroke="${INK}" stroke-width="2.6"/>
    <circle cx="18" cy="17.2" r="11.5" fill="#FDE047" stroke="#B45309" stroke-width="1.6"/>
    <path d="M18 10.5l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7L18 10.5z" fill="#FFFBEB" stroke="#B45309" stroke-width="1.2" stroke-linejoin="round"/>
    <ellipse cx="13" cy="11.5" rx="3.2" ry="1.6" transform="rotate(-28 13 11.5)" fill="#FFFFFF" opacity="0.65"/>
  </svg>`,

  // Shiny Cyan Diamond Gem
  gem: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M10 6h16l7 9-15 16L3 15l7-9z" fill="#0EA5E9" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M10 6h16l7 9H3l7-9z" fill="#7DD3FC"/>
    <path d="M12 15h12l-6 16-6-16z" fill="#38BDF8"/>
    <path d="M10 6l2 9h12l2-9" stroke="#E0F2FE" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M10 6h16l7 9-15 16L3 15l7-9z" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
  </svg>`,

  // Glossy Broadsword (Silah — Ekipman UI Kit Steel & Gold Broadsword)
  sword: `<svg viewBox="0 0 48 48" fill="none">
    <!-- Sparkles -->
    <path d="M12 12l1.4 3.2 3.2 1.4-3.2 1.4-1.4 3.2-1.4-3.2-3.2-1.4 3.2-1.4L12 12z" fill="#FFFFFF" opacity="0.9"/>
    <circle cx="35" cy="27" r="1.6" fill="#FEF08A"/>
    <!-- Blade -->
    <path d="M39 6l3 3-19 22-6-6L39 6z" fill="#CBD5E1" stroke="#0B0D14" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M39 6L20 28l-3-3L39 6z" fill="#F8FAFC"/>
    <path d="M37 10L22 27" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.9"/>
    <!-- Golden Crossguard -->
    <path d="M14 21l13 13-3.4 3.4-13-13L14 21z" fill="#FACC15" stroke="#0B0D14" stroke-width="3" stroke-linejoin="round"/>
    <path d="M14 21l6.5 6.5-3.4 3.4-6.5-6.5L14 21z" fill="#FEF08A"/>
    <!-- Leather Grip -->
    <path d="M14 29.5l-6.5 6.5 4 4 6.5-6.5-4-4z" fill="#92400E" stroke="#0B0D14" stroke-width="2.8" stroke-linejoin="round"/>
    <!-- Ruby Pommel -->
    <circle cx="8" cy="39.5" r="3.8" fill="#EF4444" stroke="#0B0D14" stroke-width="2.8"/>
    <circle cx="7" cy="38.5" r="1.2" fill="#FECACA"/>
  </svg>`,

  // Polished Knight Cuirass Chestplate (Zırh — Ekipman UI Kit Steel & Gold Armor!)
  shield: `<svg viewBox="0 0 48 48" fill="none">
    <!-- Pauldrons (Shoulder Guards) -->
    <path d="M5 17c0-5 4-9 9-9h4v11H7c-1.1 0-2-.9-2-2z" fill="#CBD5E1" stroke="#0B0D14" stroke-width="3" stroke-linejoin="round"/>
    <path d="M43 17c0-5-4-9-9-9h-4v11h11c1.1 0 2-.9 2-2z" fill="#94A3B8" stroke="#0B0D14" stroke-width="3" stroke-linejoin="round"/>
    <path d="M6 17h11" stroke="#FACC15" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M31 17h11" stroke="#F59E0B" stroke-width="2.8" stroke-linecap="round"/>
    <!-- Main Breastplate Torso -->
    <path d="M13 11h22l2 17-13 6-13-6 2-17z" fill="#CBD5E1" stroke="#0B0D14" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M13 11h11v23l-13-6 2-17z" fill="#F1F5F9"/>
    <!-- Gold Collar & Waist Belt -->
    <path d="M17 11c2 3.2 12 3.2 14 0" stroke="#FACC15" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M12 27.5l12 4.5 12-4.5" stroke="#FACC15" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Lower Fauld Tassets -->
    <path d="M13 30l11 4.5L35 30l2 8-6 3-7-3-7 3-6-3 2-8z" fill="#94A3B8" stroke="#0B0D14" stroke-width="3" stroke-linejoin="round"/>
    <path d="M13 30l11 4.5v3.5l-7 3-6-3 2-8z" fill="#CBD5E1"/>
    <!-- Chest Specular Sparkle -->
    <path d="M19 18l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2L19 18z" fill="#FFFFFF"/>
  </svg>`,

  // Horned Viking/Knight Helm (Miğfer — Ekipman UI Kit Horned Steel Helmet!)
  helm: `<svg viewBox="0 0 48 48" fill="none">
    <!-- Left & Right Golden Horns -->
    <path d="M12 20C5 18 3 11 6 6c2 4 5 6 9 7l-3 7z" fill="#FDE68A" stroke="#0B0D14" stroke-width="3" stroke-linejoin="round"/>
    <path d="M36 20c7-2 9-9 6-14-2 4-5 6-9 7l3 7z" fill="#F59E0B" stroke="#0B0D14" stroke-width="3" stroke-linejoin="round"/>
    <!-- Steel Helmet Dome -->
    <path d="M11 23c0-7.8 5.8-13 13-13s13 5.2 13 13v13c0 2.2-1.8 4-4 4h-5l-1.5-8h-5L20 40h-5c-2.2 0-4-1.8-4-4V23z" fill="#94A3B8" stroke="#0B0D14" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M24 10c-7.2 0-13 5.2-13 13v13c0 2.2 1.8 4 4 4h5l1.5-8H24V10z" fill="#CBD5E1"/>
    <!-- T-Visor Eye Slots -->
    <path d="M14 24h8v4.5l-8-1.5V24zM34 24h-8v4.5l8-1.5V24z" fill="#0F172A" stroke="#0B0D14" stroke-width="2" stroke-linejoin="round"/>
    <!-- Center Ridge & Nose Guard -->
    <path d="M22 10h4v22h-4V10z" fill="#E2E8F0" stroke="#0B0D14" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M15 16c1.5-2.5 3.5-3.8 6-4.2" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  // Winged Leather Boot (Çizme — Ekipman UI Kit Brown Boot with White Wing!)
  boots: `<svg viewBox="0 0 48 48" fill="none">
    <!-- Boot Upper Cuff -->
    <rect x="13" y="8" width="16" height="7" rx="2.5" fill="#B47B4E" stroke="#0B0D14" stroke-width="3"/>
    <!-- Main Leather Boot Body -->
    <path d="M14 15h14v12l10 4.5c2.6 1.2 4 3.2 4 5.8V39H12V15h2z" fill="#8C532B" stroke="#0B0D14" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M14 15h8v24h-10V15h2z" fill="#A8683C"/>
    <!-- Thick Sole -->
    <rect x="11" y="37" width="32" height="5" rx="2.4" fill="#472814" stroke="#0B0D14" stroke-width="3"/>
    <!-- White Angel Wing on Heel -->
    <path d="M26 23c4-5 10-7 16-6-2 3.5-4 5.5-7 6.5 3-.3 5.5 0 7 1.5-3 2.5-6.5 3.5-11 3.5-2.5 0-4.5-1.5-5-5.5z" fill="#F8FAFC" stroke="#0B0D14" stroke-width="2.6" stroke-linejoin="round"/>
  </svg>`,

  // Ruby/Sapphire Golden Signet Ring (Yüzük — Ekipman UI Kit!)
  ring: `<svg viewBox="0 0 48 48" fill="none">
    <!-- Thick Golden Band -->
    <circle cx="24" cy="28" r="12.5" stroke="#0B0D14" stroke-width="11"/>
    <circle cx="24" cy="28" r="12.5" stroke="#D97706" stroke-width="5.6"/>
    <path d="M13 22a12.5 12.5 0 0 1 22 0" stroke="#FDE047" stroke-width="5" stroke-linecap="round"/>
    <!-- Gem Bezel -->
    <path d="M16 14h16l-2.5 5.5h-11L16 14z" fill="#FDE047" stroke="#0B0D14" stroke-width="2.5" stroke-linejoin="round"/>
    <!-- Faceted Ruby Gem -->
    <path d="M18 6h12l5 6.5L24 19.5 13 12.5 18 6z" fill="#E11D48" stroke="#0B0D14" stroke-width="3" stroke-linejoin="round"/>
    <path d="M18 6h12l5 6.5H13L18 6z" fill="#FDA4AF"/>
    <path d="M19 12.5h10L24 19.5l-5-7z" fill="#BE123C"/>
    <circle cx="19.5" cy="9.5" r="1.5" fill="#FFFFFF"/>
  </svg>`,

  // Silver Star Amulet with Glowing Purple Orb & Chain (Tılsım — Ekipman UI Kit!)
  amulet: `<svg viewBox="0 0 48 48" fill="none">
    <!-- Silver Chain -->
    <path d="M13 7c0 6.8 4.5 11 11 11s11-4.2 11-11" stroke="#0B0D14" stroke-width="6.5" stroke-linecap="round"/>
    <path d="M13 7c0 6.8 4.5 11 11 11s11-4.2 11-11" stroke="#CBD5E1" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="3 3"/>
    <!-- 8-Point Silver Star Frame -->
    <path d="M24 13l4.2 5.2 6.6-1.2-1.2 6.6L39 28l-5.4 4.2 1.2 6.6-6.6-1.2L24 43l-4.2-5.4-6.6 1.2 1.2-6.6L9 28l5.4-4.4-1.2-6.6 6.6 1.2L24 13z" fill="#CBD5E1" stroke="#0B0D14" stroke-width="3" stroke-linejoin="round"/>
    <!-- Glowing Purple Rune Gem -->
    <circle cx="24" cy="28" r="7.5" fill="#A855F7" stroke="#0B0D14" stroke-width="2.6"/>
    <circle cx="24" cy="28" r="5" fill="#C084FC"/>
    <path d="M23 24.5c-2 1.5-2 4.5 1 6 2-1 2.5-3 1-4.5" stroke="#FEF08A" stroke-width="2" stroke-linecap="round"/>
    <circle cx="21.5" cy="25.5" r="1.4" fill="#FFFFFF"/>
  </svg>`,

  // Blacksmith Anvil (BİRLEŞTİR — Ekipman UI Kit!)
  anvil: `<svg viewBox="0 0 48 48" fill="none">
    <path d="M7 17h31c3 0 5 2.5 5 5.5-4 2.5-8 3.5-13 3.5h-3l2 7h6v6H13v-6h5l2-7h-5c-5 0-8-3.5-8-9z" fill="#F59E0B" stroke="#0B0D14" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M7 17h31c2 0 3.5 1 4.4 2.5H8.2C7.4 18.8 7 18 7 17z" fill="#FEF08A"/>
  </svg>`,

  // Golden Upgrade Arrow (GÜÇLENDİR — Ekipman UI Kit!)
  powerUp: `<svg viewBox="0 0 48 48" fill="none">
    <path d="M24 7l15 16h-9v17H18V23H9L24 7z" fill="#FEF08A" stroke="#0B0D14" stroke-width="3.4" stroke-linejoin="round"/>
    <path d="M24 10.5L35 22h-6.5v16h-9V22H13L24 10.5z" fill="#FACC15"/>
    <path d="M24 10.5L13 22h6.5v16H24V10.5z" fill="#FEF9C3"/>
  </svg>`,

  // Heart (HP)
  heart: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M18 31S5 22.8 5 13.4C5 8.8 8.6 5.5 12.8 5.5c2.4 0 4.3 1.2 5.2 2.9.9-1.7 2.8-2.9 5.2-2.9 4.2 0 7.8 3.3 7.8 7.9C31 22.8 18 31 18 31z" fill="#EF4444" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <ellipse cx="12.2" cy="12" rx="2.8" ry="1.8" transform="rotate(-30 12.2 12)" fill="#FECACA" opacity="0.85"/>
  </svg>`,

  // Treasure Chest (Sandık / Mağaza)
  chest: `<svg viewBox="0 0 36 36" fill="none">
    <rect x="4" y="13" width="28" height="17" rx="4" fill="#B45309" stroke="${INK}" stroke-width="2.5"/>
    <path d="M5 14c0-4.5 3-7.5 7.5-7.5h11C28 6.5 31 9.5 31 14v3H5v-3z" fill="#D97706" stroke="${INK}" stroke-width="2.5"/>
    <rect x="4" y="15" width="28" height="4" fill="#FACC15" stroke="${INK}" stroke-width="2"/>
    <rect x="14.5" y="13.5" width="7" height="8" rx="2" fill="#FEF08A" stroke="${INK}" stroke-width="2.2"/>
    <circle cx="18" cy="17.5" r="1.4" fill="${INK}"/>
  </svg>`,

  // Golden Star (Yetenek)
  talent: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M18 4l4.2 8.7 9.6 1.3-7 6.8 1.7 9.5L18 25.8 9.5 30.3l1.7-9.5-7-6.8 9.6-1.3L18 4z" fill="#FACC15" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M18 8l2.6 5.4 5.9.8-4.3 4.2 1 5.8L18 21.5" fill="#FEF08A" opacity="0.65"/>
  </svg>`,

  // Crown / Trophy (Görevler / Kraliyet)
  crown: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M5 26L3 11l8.5 6.5L18 7l6.5 10.5L33 11l-2 15H5z" fill="#FACC15" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="5" y="25.5" width="26" height="4.5" rx="2" fill="#F59E0B" stroke="${INK}" stroke-width="2.3"/>
    <circle cx="18" cy="19" r="2.2" fill="#EF4444" stroke="${INK}" stroke-width="1.4"/>
  </svg>`,

  // Settings Gear
  gear: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M15.4 4h5.2l1 4.1c.9.3 1.8.7 2.6 1.2l3.8-1.9 3.6 3.6-1.9 3.8c.5.8.9 1.7 1.2 2.6l4.1 1v5.2l-4.1 1c-.3.9-.7 1.8-1.2 2.6l1.9 3.8-3.6 3.6-3.8-1.9c-.8.5-1.7.9-2.6 1.2l-1 4.1h-5.2l-1-4.1c-.9-.3-1.8-.7-2.6-1.2l-3.8 1.9-3.6-3.6 1.9-3.8c-.5-.8-.9-1.7-1.2-2.6l-4.1-1v-5.2l4.1-1c.3-.9.7-1.8 1.2-2.6L4.4 11 8 7.4l3.8 1.9c.8-.5 1.7-.9 2.6-1.2L15.4 4z" fill="#E2E8F0" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="18" cy="18" r="5.5" fill="#3B82F6" stroke="${INK}" stroke-width="2.4"/>
  </svg>`,

  // Bestiary Skull
  skull: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M18 5c-7.2 0-12 4.8-12 11.2 0 4 1.9 6.9 4.5 8.6V29a2.5 2.5 0 0 0 2.5 2.5h10a2.5 2.5 0 0 0 2.5-2.5v-4.2c2.6-1.7 4.5-4.6 4.5-8.6C30 9.8 25.2 5 18 5z" fill="#F8FAFC" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="13.5" cy="16.5" r="3" fill="${INK}"/>
    <circle cx="22.5" cy="16.5" r="3" fill="${INK}"/>
    <path d="M15 27v4M18 27v4M21 27v4" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  // White Cup Ball
  ball: `<svg viewBox="0 0 36 36" fill="none">
    <circle cx="18" cy="18" r="13.5" fill="#F8FAFC" stroke="${INK}" stroke-width="2.6"/>
    <circle cx="18" cy="18" r="11" fill="#E2E8F0"/>
    <ellipse cx="13.5" cy="12" rx="4.5" ry="2.8" transform="rotate(-25 13.5 12)" fill="#FFFFFF"/>
  </svg>`,

  // Royal Cup
  cup: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M8 6h20l-2.5 14c-.6 3.5-3.6 6-7.5 6s-6.9-2.5-7.5-6L8 6z" fill="#FACC15" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M15 26h6v4h-6v-4z" fill="#D97706" stroke="${INK}" stroke-width="2.2"/>
    <rect x="10" y="29" width="16" height="4" rx="2" fill="#FDE047" stroke="${INK}" stroke-width="2.2"/>
  </svg>`,

  // Checkmark
  check: `<svg viewBox="0 0 36 36" fill="none">
    <circle cx="18" cy="18" r="14" fill="#22C55E" stroke="${INK}" stroke-width="2.5"/>
    <path d="M11 18.5l4.8 4.8 9.2-9.8" stroke="#FFFFFF" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  // Skill Icons (Clean Vivid Vectors!)
  lifesteal: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M18 4c0 0 11 10.5 11 18.5a11 11 0 1 1-22 0C7 14.5 18 4 18 4z" fill="#EF4444" stroke="${INK}" stroke-width="2.5"/>
    <path d="M14 22c0-2.5 2-4.5 4-4.5" stroke="#FECACA" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`,

  multishot: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M6 18h20M20 12l6 6-6 6" stroke="#38BDF8" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M8 9h14M8 27h14" stroke="#FACC15" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  crit: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M20 3L8 20h9l-2 13 13-17h-9l1-13z" fill="#FACC15" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
  </svg>`,

  headshot: `<svg viewBox="0 0 36 36" fill="none">
    <circle cx="18" cy="18" r="12" stroke="#EF4444" stroke-width="3"/>
    <circle cx="18" cy="18" r="5" fill="#EF4444" stroke="${INK}" stroke-width="2"/>
    <path d="M18 3v6M18 27v6M3 18h6M27 18h6" stroke="#F8FAFC" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,

  ricochet: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M6 26l9-14 7 9 8-12" stroke="#C084FC" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M24 9h6v6" stroke="#FACC15" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  freeze: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M18 4v28M6 11l24 14M30 11L6 25" stroke="#7DD3FC" stroke-width="3.2" stroke-linecap="round"/>
    <circle cx="18" cy="18" r="4" fill="#E0F2FE" stroke="${INK}" stroke-width="2"/>
  </svg>`,

  ballsOnHit: `<svg viewBox="0 0 36 36" fill="none">
    <circle cx="13" cy="22" r="7" fill="#F8FAFC" stroke="${INK}" stroke-width="2.2"/>
    <circle cx="24" cy="14" r="6.5" fill="#FDE047" stroke="${INK}" stroke-width="2.2"/>
  </svg>`,

  bonusCup: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M8 7h20l-2.5 14c-.6 3.5-3.6 6-7.5 6s-6.9-2.5-7.5-6L8 7z" fill="#38BDF8" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M18 11v8M14 15h8" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  dodge: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M7 14h15M5 20h19M9 26h13" stroke="#34D399" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M23 11l7 7-7 7" stroke="#A7F3D0" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  thorns: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M18 4l4 10 10 4-10 4-4 10-4-10-10-4 10-4 4-10z" fill="#E879F9" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
  </svg>`,

  burn: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M18 4c5 6 11 10.5 11 18a11 11 0 1 1-22 0c0-4.5 2.5-8.5 5-11 0 3 2 4.5 3.5 4.5C15 11 16.5 7 18 4z" fill="#F97316" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M18 17c2.5 2.5 4.5 4.8 4.5 8a4.5 4.5 0 1 1-9 0c0-2 1-4 4.5-8z" fill="#FEF08A"/>
  </svg>`,

  goldDrop: `<svg viewBox="0 0 36 36" fill="none">
    <circle cx="14" cy="22" r="8" fill="#FACC15" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="23" cy="14" r="7" fill="#FDE047" stroke="${INK}" stroke-width="2.4"/>
  </svg>`,

  gateBoost: `<svg viewBox="0 0 36 36" fill="none">
    <rect x="5" y="10" width="26" height="16" rx="5" fill="#22C55E" stroke="${INK}" stroke-width="2.5"/>
    <path d="M13 18h10M18 13v10" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>
  </svg>`,

  reroll: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M27 14A10 10 0 1 0 28 21" stroke="#38BDF8" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M27 7v7h-7" stroke="#38BDF8" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  speed: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M6 10l10 8-10 8V10zM19 10l10 8-10 8V10z" fill="#FACC15" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
  </svg>`,

  play: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M10 7l19 11-19 11V7z" fill="#FFFFFF" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
  </svg>`,

  map: `<svg viewBox="0 0 36 36" fill="none">
    <path d="M4 9l9-3 10 3 9-3v21l-9 3-10-3-9 3V9z" fill="#FDE68A" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M13 6v21M23 9v21" stroke="${INK}" stroke-width="2"/>
  </svg>`,

  quest: `<svg viewBox="0 0 36 36" fill="none">
    <rect x="7" y="5" width="22" height="26" rx="4" fill="#FEF3C7" stroke="${INK}" stroke-width="2.5"/>
    <path d="M12 13h12M12 19h12M12 25h8" stroke="#B45309" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,
};

const DOBO_ICON_FILE: Partial<Record<IconName, string>> = {
  coin: './assets/ui/dobo/icons/coin_icon_128px.png',
  goldDrop: './assets/ui/dobo/icons/coins_icon_128px.png',
  gem: './assets/ui/dobo/icons/gem_icon_128px.png',
  chest: './assets/ui/dobo/icons/chestRuby_icon_128px.png',
  gear: './assets/ui/dobo/icons/settings_icon_128px.png',
  talent: './assets/ui/dobo/icons/skills_icon_128px.png',
  check: './assets/ui/dobo/icons/tickV1_icon_128px.png',
  quest: './assets/ui/dobo/icons/mail_icon_128px.png',
};

export function iconSvg(name: IconName, className = 'g-ico'): string {
  const doboSrc = DOBO_ICON_FILE[name];
  if (doboSrc) {
    return `<span class="${className} dobo-rpg-ico" aria-hidden="true"><img src="${doboSrc}" alt="" /></span>`;
  }
  const svg = VECTOR_ICONS[name] ?? VECTOR_ICONS.sword;
  return `<span class="${className} vec-rpg-ico" aria-hidden="true">${svg}</span>`;
}

/**
 * Rarity-specific equipment artwork!
 * A Lv.1 SIRADAN item looks like basic worn iron, while YAYGIN -> NADİR -> EPİK -> EFSANEVİ
 * transform in material, gem color, magical runes, wings/horns, and radiant aura!
 */
let weaponArt = 'weapon';
/** The weapon slot's art follows the selected hero: sword / arrows / mana crystal. */
export function setWeaponArt(prefix: string): void {
  weaponArt = prefix;
}
export function gearArtSrc(slot: string, rarity: string): string {
  return `./assets/gear/${slot === 'weapon' ? weaponArt : slot}_${rarity}.png`;
}

export function gearIconSvg(
  slot: 'weapon' | 'armor' | 'helm' | 'boots' | 'ring' | 'amulet',
  rarity: 'common' | 'rare' | 'epic' | 'legendary' | 'mythic',
  className = 'g-ico g-ico--lg',
): string {
  return `<span class="${className} vec-rpg-ico gear-tier-ico gear-tier-ico--${rarity}" aria-hidden="true"><img class="gear-hd-img" src="${gearArtSrc(slot, rarity)}" alt="" draggable="false" /></span>`;
}
