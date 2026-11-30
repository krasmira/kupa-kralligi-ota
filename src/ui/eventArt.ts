/** Hand-drawn vector illustrations for the between-wave events (same ink style as the skill cards). */
const O = '#1b1026';

export const MERCHANT_SVG = `<svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
  <linearGradient id="evCloak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c3aed"/><stop offset="1" stop-color="#3b0764"/></linearGradient>
  <linearGradient id="evHood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#4c1d95"/></linearGradient>
  <linearGradient id="evPack" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b45309"/><stop offset="1" stop-color="#78350f"/></linearGradient>
  <radialGradient id="evEye"><stop offset="0" stop-color="#fffbeb"/><stop offset=".5" stop-color="#fde047"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0"/></radialGradient>
</defs>
<ellipse cx="110" cy="188" rx="72" ry="10" fill="#000" opacity=".25"/>
<!-- backpack -->
<rect x="128" y="62" width="62" height="88" rx="14" fill="url(#evPack)" stroke="${O}" stroke-width="5"/>
<path d="M128 92 H190" stroke="${O}" stroke-width="4"/>
<rect x="138" y="40" width="12" height="26" rx="3" fill="#22c55e" stroke="${O}" stroke-width="4"/><rect x="136" y="34" width="16" height="9" rx="2" fill="#92400e" stroke="${O}" stroke-width="3"/>
<rect x="158" y="46" width="12" height="20" rx="3" fill="#38bdf8" stroke="${O}" stroke-width="4"/><rect x="156" y="40" width="16" height="9" rx="2" fill="#92400e" stroke="${O}" stroke-width="3"/>
<path d="M178 60 l8 -22" stroke="${O}" stroke-width="5" stroke-linecap="round"/><circle cx="187" cy="34" r="8" fill="#fde047" stroke="${O}" stroke-width="4"/>
<!-- cloak body -->
<path d="M70 92 C58 120 46 160 38 184 H182 C174 160 162 120 150 92 Z" fill="url(#evCloak)" stroke="${O}" stroke-width="6" stroke-linejoin="round"/>
<path d="M110 100 V184" stroke="#2e1065" stroke-width="5"/>
<path d="M60 150 C80 160 140 160 160 150" stroke="#a78bfa" stroke-width="4" fill="none" opacity=".7"/>
<!-- belt pouches -->
<rect x="74" y="132" width="22" height="20" rx="5" fill="#a16207" stroke="${O}" stroke-width="4"/>
<circle cx="138" cy="146" r="11" fill="#fbbf24" stroke="${O}" stroke-width="4"/><path d="M134 146 h8" stroke="#92400e" stroke-width="3"/>
<!-- hood -->
<path d="M110 14 C140 22 158 52 160 92 C150 108 70 108 60 92 C62 52 80 22 110 14 Z" fill="url(#evHood)" stroke="${O}" stroke-width="6" stroke-linejoin="round"/>
<path d="M110 14 C126 30 132 50 132 60" stroke="#c4b5fd" stroke-width="4" fill="none" opacity=".7" stroke-linecap="round"/>
<ellipse cx="110" cy="74" rx="32" ry="26" fill="#150b25"/>
<circle cx="98" cy="72" r="9" fill="url(#evEye)"/><circle cx="122" cy="72" r="9" fill="url(#evEye)"/>
<circle cx="98" cy="72" r="3" fill="#fffbeb"/><circle cx="122" cy="72" r="3" fill="#fffbeb"/>
<!-- arm + potion -->
<path d="M64 104 C46 112 38 124 40 134" stroke="${O}" stroke-width="20" fill="none" stroke-linecap="round"/>
<path d="M64 104 C46 112 38 124 40 134" stroke="#6d28d9" stroke-width="11" fill="none" stroke-linecap="round"/>
<path d="M30 110 h14 v12 c12 4 18 14 18 26 c0 16 -12 26 -25 26 c-13 0 -25 -10 -25 -26 c0 -12 6 -22 18 -26z" fill="#ef4444" stroke="${O}" stroke-width="5" stroke-linejoin="round"/>
<rect x="27" y="102" width="20" height="10" rx="3" fill="#92400e" stroke="${O}" stroke-width="4"/>
<ellipse cx="28" cy="144" rx="5" ry="9" fill="#fff" opacity=".55"/>
<path d="M14 92 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#fff" stroke="${O}" stroke-width="2"/>
<path d="M196 112 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#fde047" stroke="${O}" stroke-width="2"/>
</svg>`;

export const TRAP_SVG = `<svg viewBox="0 0 220 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
  <linearGradient id="evRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8a29e"/><stop offset="1" stop-color="#57534e"/></linearGradient>
  <linearGradient id="evPit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#292524"/><stop offset="1" stop-color="#0c0a09"/></linearGradient>
</defs>
<rect x="40" y="110" width="140" height="84" fill="url(#evPit)"/>
<g fill="#d6d3d1" stroke="${O}" stroke-width="4" stroke-linejoin="round">
  <path d="M52 194 l10 -34 10 34z"/><path d="M76 194 l10 -40 10 40z"/><path d="M100 194 l10 -32 10 32z"/><path d="M124 194 l10 -42 10 42z"/><path d="M148 194 l10 -30 10 30z"/>
</g>
<path d="M0 104 H52 L46 196 H0Z" fill="url(#evRock)" stroke="${O}" stroke-width="6" stroke-linejoin="round"/>
<path d="M220 104 H168 L174 196 H220Z" fill="url(#evRock)" stroke="${O}" stroke-width="6" stroke-linejoin="round"/>
<path d="M0 104 H52" stroke="#65a30d" stroke-width="8"/><path d="M168 104 H220" stroke="#65a30d" stroke-width="8"/>
<!-- broken bridge planks -->
<g stroke="${O}" stroke-width="4">
  <rect x="44" y="96" width="20" height="12" rx="2" fill="#b45309" transform="rotate(6 54 102)"/>
  <rect x="66" y="100" width="20" height="12" rx="2" fill="#a16207" transform="rotate(14 76 106)"/>
  <rect x="88" y="112" width="18" height="12" rx="2" fill="#92400e" transform="rotate(38 97 118)"/>
  <rect x="124" y="118" width="18" height="12" rx="2" fill="#92400e" transform="rotate(-42 133 124)"/>
  <rect x="140" y="102" width="20" height="12" rx="2" fill="#a16207" transform="rotate(-16 150 108)"/>
  <rect x="158" y="96" width="20" height="12" rx="2" fill="#b45309" transform="rotate(-6 168 102)"/>
</g>
<path d="M48 92 C70 98 86 110 100 122 M172 92 C150 98 134 110 122 124" stroke="#d6a76b" stroke-width="4" fill="none"/>
<!-- warning sign -->
<path d="M20 104 V58" stroke="${O}" stroke-width="10"/><path d="M20 104 V58" stroke="#92400e" stroke-width="5"/>
<path d="M20 10 L52 64 H-12Z" transform="translate(0 0)" fill="#facc15" stroke="${O}" stroke-width="6" stroke-linejoin="round"/>
<path d="M20 28 V46" stroke="${O}" stroke-width="7" stroke-linecap="round"/><circle cx="20" cy="55" r="4" fill="${O}"/>
<path d="M184 30 l4 9 9 4 -9 4 -4 9 -4 -9 -9 -4 9 -4z" fill="#fff" stroke="${O}" stroke-width="2"/>
</svg>`;

export const CHEST_ART = `<div class="ev-chest-wrap"><div class="ev-chest-rays"></div><img class="ev-chest-img ev-chest-whole" src="./assets/ui/royal-chest-hd.png" alt="" /><i class="ev-chest-spark s1"></i><i class="ev-chest-spark s2"></i><i class="ev-chest-spark s3"></i><i class="ev-chest-spark s4"></i></div>`;

/** Pixel-art versions (game sprite style) — these are what the dialog shows. */
export const MERCHANT_PX = `<img class="ev-px-img" src="./assets/ui/event-merchant.png" alt="" style="inline-size:140px" />`;
export const TRAP_PX = `<img class="ev-px-img" src="./assets/ui/event-trap.png" alt="" style="inline-size:168px" />`;
