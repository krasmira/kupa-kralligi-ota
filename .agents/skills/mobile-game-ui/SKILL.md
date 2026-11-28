---
name: mobile-game-ui
description: >-
  Studio-grade 3D casual mobile game UI design system for Kupa Krallığı (Supercell / Clash Royale / Brawl Stars / Cup Heroes craft).
  Activate whenever designing, restyling, or building mobile game menus, shop vaults, hero pedestals, equipment paper-dolls, talent halls, modals, or HUDs.
---

# Mobile Game UI Craft (Kupa Krallığı Design System)

Build every menu screen so it feels like a real top-grossing iOS/Android game (Clash Royale, Brawl Stars, Cup Heroes, Archero 2) — never an AI-generated web dashboard or flat wireframe mockup.

## 1. Visual Hierarchy & Full-Viewport Composition
- **Edge-to-edge atmospheric stages:** Every Lobby tab bleeds seamlessly behind the floating frosted top HUD (`position: absolute`) all the way to the top edge of the viewport. Never trap a scene inside a small box surrounded by empty flat color.
- **Zero dead voids:** Pair a rich upper 3D showcase stage (`flex: 1`, atmospheric radial light, rotating sunburst rays, subtle vignette, glowing stone/velvet pedestal) with a warm sculpted lower RPG tray/shelf holding controls, cards, or roster tiles.
- **One focal point per screen:**
  - `Savaş`: Full-bleed 3D sunlit world + hero on road + giant emerald `OYNA` CTA.
  - `Sandık`: Gleaming 3D Treasure Chest centerpiece + rarity odds + pity guarantee bar + dual Silver/Gold vault cards.
  - `Ekipman`: Paper-doll 3D hero flanked by 6 metallic rarity-framed slots + forge upgrade bench with `before → after` delta.
  - `Kahraman`: Heroic 3D character on sunlit pedestal + bold nameplate + upgrade/select bar + colorful roster strip.
  - `Yetenek`: Royal training hall header + 2-column beveled skill cards with live fill bars.

## 2. Real 3D Centerpieces (Never Blow Up Flat Icons)
- Never scale a simple flat 2D vector icon (`<svg>`) to `100px+` as a main prop (such as a Treasure Chest or Hero).
- Centerpiece props and characters MUST be real 3D studio renders (chroma-keyed `#FF00FF` cutouts or smooth lineless 3D volumetric renders) grounded with soft ambient contact shadows and subtle idle breathing/floating motion.
- Keep inline SVG icons exclusively for crisp small UI glyphs (`16px–36px`) inside pills, stat rows, and buttons.

## 3. Material-Matched Borders & Bevels (Kill the "Cartoon Wireframe" Look)
- Avoid slapping uniform heavy black `#1B2434` borders on every white box.
- Match each surface's rim and 3D bottom lip to a richer, deeper shade of its own material:
  - **Gold / Amber:** top shine `#FFF7CC`, body `#FACC15 -> #EA8C00`, rim/lip `#92400E`
  - **Royal Sapphire:** top shine `#93C5FD`, body `#3B82F6 -> #1D4ED8`, rim/lip `#1E3A8A`
  - **Emerald CTA:** top shine `#86EFAC`, body `#22C55E -> #15803D`, rim/lip `#0F5132`
  - **Amethyst Epic:** top shine `#E9D5FF`, body `#A855F7 -> #7E22CE`, rim/lip `#4C1D95`
  - **Warm Parchment Tray:** cream `#FFFDF7 -> #F3E5C8`, top wooden trim `#C97222 -> #78350F`, soft inner bevels (`inset 0 2px 0 rgba(255,255,255,0.65)`)
  - **Frosted HUD Glass:** `rgba(15, 23, 42, 0.58)` with `backdrop-filter: blur(10px)` and subtle `1.5px solid rgba(255, 255, 255, 0.24)` rim.

## 4. Typography & Readability (100% Turkish `latin-ext` Safe)
- Use ONLY **`Baloo 2` (700/800)** for display titles/buttons/numbers and **`Rubik` (600–800)** for UI body text — guaranteed full Turkish `Ğ, ğ, Ş, ş, İ, ı, Ç, Ö, Ü` coverage with zero fallback font mismatches.
- **High-contrast button labels:** Never choke `14px–18px` button text with heavy dark outlines (`-1px/1px` multi-directional black shadows make numbers muddy). Use clean `0 2px 2px rgba(0,0,0,0.45)` shadow on dark/saturated buttons (blue, green, purple, red) and deep espresso text (`#3F1D06`) with light top highlight on bright yellow/gold buttons!
- **Mobile readability minimums:** Navigation labels `>= 13px`, body/badges `>= 14px`, button prices `>= 16px`, titles `>= 22px`.

## 5. Tactile Motion & Verification
- Every pressable 3D button physically depresses on `:active` (`translateY(3px)` + reduced bottom lip shadow).
- Respect `prefers-reduced-motion: reduce` for ambient float, shimmer, and sunburst animations.
- Always verify every redesigned menu live at `390×844` mobile portrait viewport with zero horizontal overflow, zero clipping, and zero console errors.
