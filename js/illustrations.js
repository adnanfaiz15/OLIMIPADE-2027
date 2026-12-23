/* ============================================================================
 * ILUSTRASI SVG KUSTOM BERANIMASI (AWAN BERGERAK, JARUM JAM BERPUTAR,
 * KUNANG-KUNANG CAHAYA, MASKOT ARUNA BERKILAU, & 7 IKON CABOR)
 * ============================================================================ */

window.OLIMPIADE_ART = (function () {
  function getLogoSVG() {
    return `
      <svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true">
        <defs>
          <linearGradient id="logoGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFE1A8"/><stop offset="100%" stop-color="#F09546"/>
          </linearGradient>
          <linearGradient id="logoFlame" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#F07B92"/><stop offset="55%" stop-color="#FFB87A"/><stop offset="100%" stop-color="#FFF4C2"/>
          </linearGradient>
        </defs>
        <rect x="10" y="10" width="38" height="48" rx="7" transform="rotate(-8 29 34)" fill="#E7DDFC" stroke="#8C72D8" stroke-width="2.4"/>
        <rect x="16" y="8" width="38" height="48" rx="7" transform="rotate(6 35 32)" fill="#332569" stroke="#A5EBE0" stroke-width="2.2"/>
        <path d="M35 16 C39 22 44 25 41 32 C39 36 31 36 29 32 C26 26 32 22 35 16 Z" fill="url(#logoFlame)" class="svg-flame"/>
        <path d="M35 23 C37 26 39 28 37.5 31.5 C36.5 33.5 33.5 33.5 32.5 31.5 C31 28.5 33.5 26 35 23 Z" fill="#FFF7D6"/>
        <path d="M29 35 L41 35 L38 41 L32 41 Z" fill="url(#logoGold)"/>
        <path d="M32.5 41 L37.5 41 L36.3 51 L33.7 51 Z" fill="url(#logoGold)"/>
        <circle cx="23" cy="18" r="2.3" fill="#FFA6B6"/><circle cx="46" cy="48" r="2.3" fill="#A5EBE0"/>
      </svg>
    `;
  }

  function getScenicBackdropSVG() {
    return `
      <svg class="scenic-svg" viewBox="0 0 1440 780" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0%" stop-color="#76CEF8"/>
            <stop offset="46%" stop-color="#B0E6FD"/>
            <stop offset="82%" stop-color="#E5E4FF"/>
            <stop offset="100%" stop-color="#F4E8FA"/>
          </linearGradient>
          <linearGradient id="hillFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#C8B9F6"/><stop offset="100%" stop-color="#8C7AD6"/>
          </linearGradient>
          <linearGradient id="hillMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#9BE3DC"/><stop offset="100%" stop-color="#5EBAC2"/>
          </linearGradient>
          <linearGradient id="hillNear" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#7F70C8"/><stop offset="100%" stop-color="#4A3990"/>
          </linearGradient>
          <linearGradient id="pathCream" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFF8FF"/><stop offset="100%" stop-color="#E4DCF9"/>
          </linearGradient>
          <linearGradient id="balloonPurple" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#7A5EC9"/><stop offset="100%" stop-color="#4B368E"/>
          </linearGradient>
          <linearGradient id="balloonCoral" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFB87A"/><stop offset="100%" stop-color="#F07B92"/>
          </linearGradient>
        </defs>

        <rect width="1440" height="780" fill="url(#skyGrad)"/>

        <!-- Awan Pastel Lembut Bergerak Halus -->
        <g fill="#FFFFFF" opacity="0.92" class="cloud-drift-1">
          <path d="M-30 135 Q30 72 105 98 Q155 48 230 85 Q285 72 325 135 Z"/>
          <path d="M840 122 Q895 58 975 88 Q1035 32 1125 75 Q1190 62 1235 122 Z"/>
        </g>
        <g fill="#F8F4FF" opacity="0.86" class="cloud-drift-2">
          <path d="M350 96 Q395 50 458 72 Q505 38 565 72 Q610 66 640 102 Z"/>
          <path d="M1170 175 Q1225 115 1295 140 Q1350 98 1425 132 L1450 190 L1170 190 Z"/>
        </g>

        <!-- Balon Udara Ungu-Putih Ikonik OLIMIPADE 2027 (Kanan Atas) -->
        <g class="balloon-float-1" transform="translate(1155, 195)">
          <ellipse cx="0" cy="-34" rx="58" ry="68" fill="url(#balloonPurple)" stroke="#332569" stroke-width="3"/>
          <path d="M-24 -98 Q-38 -34 -16 30 Q0 35 16 30 Q38 -34 24 -98 Q0 -106 -24 -98 Z" fill="#EFE9FF" opacity="0.92"/>
          <path d="M-8 -102 Q-14 -34 -6 32 L6 32 Q14 -34 8 -102 Z" fill="#7D62CC"/>
          <path d="M-30 24 Q0 38 30 24 L26 36 Q0 46 -26 36 Z" fill="#E6DDFC"/>
          <line x1="-18" y1="36" x2="-13" y2="62" stroke="#543F98" stroke-width="2.5"/>
          <line x1="18" y1="36" x2="13" y2="62" stroke="#543F98" stroke-width="2.5"/>
          <line x1="0" y1="38" x2="0" y2="62" stroke="#543F98" stroke-width="2"/>
          <rect x="-18" y="60" width="36" height="24" rx="4" fill="#D59A62" stroke="#6E4623" stroke-width="2.5"/>
          <path d="M-16 70 L-8 78 L0 70 L8 78 L16 70" fill="none" stroke="#FFF4D6" stroke-width="2"/>
        </g>

        <!-- Balon Udara Mini Pastel Koral-Peach (Kiri Atas) -->
        <g class="balloon-float-2" transform="translate(215, 225) scale(0.72)">
          <ellipse cx="0" cy="-34" rx="56" ry="66" fill="url(#balloonCoral)" stroke="#6B3A5E" stroke-width="3"/>
          <path d="M-22 -96 Q-34 -34 -14 28 Q0 33 14 28 Q34 -34 22 -96 Q0 -103 -22 -96 Z" fill="#FFF4E8" opacity="0.9"/>
          <path d="M-7 -99 Q-12 -34 -5 30 L5 30 Q12 -34 7 -99 Z" fill="#A5EBE0"/>
          <line x1="-16" y1="32" x2="-11" y2="58" stroke="#6B3A5E" stroke-width="2.5"/>
          <line x1="16" y1="32" x2="11" y2="58" stroke="#6B3A5E" stroke-width="2.5"/>
          <rect x="-16" y="56" width="32" height="22" rx="4" fill="#C98A52" stroke="#5D3719" stroke-width="2.5"/>
        </g>

        <!-- Siluet Stadion & Menara Obor Pastel Indigo -->
        <g opacity="0.86">
          <path d="M510 420 Q720 345 930 420 L955 475 L485 475 Z" fill="#7B6AC4"/>
          <path d="M540 420 Q720 362 900 420" fill="none" stroke="#FFF8FF" stroke-width="5" stroke-dasharray="18 12" opacity="0.72"/>
          <rect x="462" y="305" width="46" height="170" rx="6" fill="#9A88DF"/>
          <polygon points="454,308 485,258 516,308" fill="#5D48A8"/>
          <circle cx="485" cy="346" r="16" fill="#FFF9FF" stroke="#F07B92" stroke-width="3"/>
          <line x1="485" y1="346" x2="485" y2="335" stroke="#332569" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="485" y1="346" x2="493" y2="349" stroke="#332569" stroke-width="2.5" stroke-linecap="round"/>
          <rect x="938" y="320" width="38" height="150" rx="5" fill="#9A88DF"/>
          <path d="M930 320 L984 320 L974 338 L940 338 Z" fill="#FFB87A"/>
          <path d="M957 275 C967 292 975 302 968 318 C963 324 951 324 946 318 C939 302 947 292 957 275 Z" fill="#FF96A8" class="svg-flame"/>
        </g>

        <!-- Bukit Pastel Lavender, Mint & Periwinkle -->
        <path d="M-40 495 Q180 400 420 468 Q720 535 1050 442 Q1280 385 1480 472 L1480 780 L-40 780 Z" fill="url(#hillFar)"/>
        <path d="M-40 540 Q240 455 540 520 Q860 590 1170 496 Q1350 452 1480 518 L1480 780 L-40 780 Z" fill="url(#hillMid)"/>
        <g fill="url(#hillNear)" opacity="0.88">
          <circle cx="40" cy="430" r="115"/><circle cx="155" cy="485" r="105"/>
          <circle cx="95" cy="605" r="140"/><circle cx="245" cy="645" r="125"/>
          <circle cx="1395" cy="440" r="125"/><circle cx="1305" cy="560" r="130"/><circle cx="1410" cy="665" r="135"/>
        </g>

        <path d="M510 780 Q610 680 655 615 Q690 562 670 505 L735 505 Q765 568 745 628 Q720 698 835 780 Z" fill="url(#pathCream)"/>

        <!-- Jam Pastel Coral-Lavender Berputar Real-Time -->
        <g class="whimsical-clock clock-float-1" transform="translate(885, 382)">
          <circle r="66" fill="#F07B92" stroke="#FFF9FF" stroke-width="6"/>
          <circle r="54" fill="#FFF9FF"/>
          <g stroke="#8C72D8" stroke-width="3" stroke-linecap="round">
            <line x1="0" y1="-46" x2="0" y2="-38"/><line x1="46" y1="0" x2="38" y2="0"/>
            <line x1="0" y1="46" x2="0" y2="38"/><line x1="-46" y1="0" x2="-38" y2="0"/>
          </g>
          <line x1="0" y1="0" x2="0" y2="-35" stroke="#332569" stroke-width="5" stroke-linecap="round" class="clock-hand-fast"/>
          <line x1="0" y1="0" x2="24" y2="-10" stroke="#332569" stroke-width="4" stroke-linecap="round" class="clock-hand-slow"/>
          <circle r="5.5" fill="#FFB87A"/>
        </g>

        <!-- Confetti Pita Pastel Melayang (Khas Feed OLIMIPADE 2027) -->
        <g class="fireflies-group">
          <rect x="130" y="340" width="14" height="6" rx="3" transform="rotate(-24 130 340)" fill="#F07B92" class="firefly ff-1"/>
          <rect x="330" y="190" width="13" height="5" rx="2.5" transform="rotate(28 330 190)" fill="#FFB87A" class="firefly ff-2"/>
          <rect x="595" y="160" width="14" height="6" rx="3" transform="rotate(-18 595 160)" fill="#8C72D8" class="firefly ff-3"/>
          <rect x="1010" y="210" width="14" height="6" rx="3" transform="rotate(34 1010 210)" fill="#45C4B6" class="firefly ff-1"/>
          <rect x="1285" y="310" width="14" height="6" rx="3" transform="rotate(-30 1285 310)" fill="#F07B92" class="firefly ff-2"/>
          <circle cx="265" cy="485" r="5.5" fill="#FFE1A8" class="firefly ff-2"/>
          <circle cx="1075" cy="455" r="5.5" fill="#A5EBE0" class="firefly ff-3"/>
          <circle cx="1225" cy="545" r="6" fill="#FFA6B6" class="firefly ff-1"/>
        </g>
      </svg>
    `;
  }

  function getMascotArunaSVG() {
    return `
      <svg viewBox="0 0 360 360" class="mascot-svg" role="img" aria-label="Maskot ARUNA Sang Rajawali Penjaga Obor">
        <defs>
          <radialGradient id="arunaGlow" cx="50%" cy="46%" r="50%">
            <stop offset="0%" stop-color="#FFF9FF"/><stop offset="62%" stop-color="#E5E4FF"/><stop offset="100%" stop-color="#C3E9FC"/>
          </radialGradient>
          <linearGradient id="wingGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFD28A"/><stop offset="52%" stop-color="#FFA278"/><stop offset="100%" stop-color="#E8708A"/>
          </linearGradient>
          <linearGradient id="jerseyEmerald" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#5843A6"/><stop offset="100%" stop-color="#2E215E"/>
          </linearGradient>
          <linearGradient id="torchFlame" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#F07B92"/><stop offset="48%" stop-color="#FFB87A"/><stop offset="100%" stop-color="#FFF6BA"/>
          </linearGradient>
        </defs>
        <circle cx="180" cy="182" r="154" fill="url(#arunaGlow)" stroke="#3E2E74" stroke-width="6"/>
        <circle cx="180" cy="182" r="142" fill="none" stroke="#8C72D8" stroke-width="2.5" stroke-dasharray="8 6" class="mascot-orbit-ring"/>
        <g fill="#5EC7BF" opacity="0.88">
          <ellipse cx="64" cy="240" rx="14" ry="7" transform="rotate(-35 64 240)"/>
          <ellipse cx="52" cy="212" rx="14" ry="7" transform="rotate(-18 52 212)"/>
          <ellipse cx="48" cy="182" rx="14" ry="7"/>
          <ellipse cx="54" cy="152" rx="14" ry="7" transform="rotate(20 54 152)"/>
          <ellipse cx="68" cy="124" rx="13" ry="6.5" transform="rotate(38 68 124)"/>
          <ellipse cx="296" cy="240" rx="14" ry="7" transform="rotate(35 296 240)"/>
          <ellipse cx="308" cy="212" rx="14" ry="7" transform="rotate(18 308 212)"/>
          <ellipse cx="312" cy="182" rx="14" ry="7"/>
          <ellipse cx="306" cy="152" rx="14" ry="7" transform="rotate(-20 306 152)"/>
          <ellipse cx="292" cy="124" rx="13" ry="6.5" transform="rotate(-38 292 124)"/>
        </g>
        <path d="M126 218 C80 202 52 162 66 128 C82 146 98 148 118 158 C95 162 84 180 100 194 C112 204 128 202 138 208 Z" fill="url(#wingGold)" stroke="#2E215E" stroke-width="4" stroke-linejoin="round" class="wing-flap-left"/>
        <path d="M234 218 C280 202 308 162 294 128 C278 146 262 148 242 158 C265 162 276 180 260 194 C248 204 232 202 222 208 Z" fill="url(#wingGold)" stroke="#2E215E" stroke-width="4" stroke-linejoin="round" class="wing-flap-right"/>
        <path d="M128 210 Q180 190 232 210 L246 306 Q180 326 114 306 Z" fill="url(#jerseyEmerald)" stroke="#2E215E" stroke-width="4.5" stroke-linejoin="round"/>
        <path d="M150 206 L180 240 L210 206" fill="none" stroke="#A5EBE0" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M135 268 Q180 282 225 268" fill="none" stroke="#FFA6B6" stroke-width="7" stroke-linecap="round"/>
        <polygon points="180,247 185,258 197,259 188,267 190,278 180,272 170,278 172,267 163,259 175,258" fill="#FFE1A8" stroke="#2E215E" stroke-width="2"/>
        <g>
          <path d="M158 92 C148 64 166 52 178 72 C182 48 204 54 198 80 C216 68 228 84 210 104 Z" fill="url(#wingGold)" stroke="#2E215E" stroke-width="4" stroke-linejoin="round"/>
          <ellipse cx="180" cy="148" rx="58" ry="54" fill="#FFF9FF" stroke="#2E215E" stroke-width="4.5"/>
          <path d="M124 152 Q112 162 126 170 Q116 179 134 182" fill="#FFF9FF" stroke="#2E215E" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M236 152 Q248 162 234 170 Q244 179 226 182" fill="#FFF9FF" stroke="#2E215E" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M232 118 Q266 108 278 126 Q256 132 236 132 Z" fill="#49368E" stroke="#2E215E" stroke-width="3.5"/>
          <path d="M234 128 Q262 134 270 150 Q250 146 232 138 Z" fill="#FFA6B6" stroke="#2E215E" stroke-width="3"/>
          <path d="M124 128 Q180 106 236 128 L234 146 Q180 124 126 146 Z" fill="#49368E" stroke="#2E215E" stroke-width="4"/>
          <path d="M128 136 Q180 116 232 136" fill="none" stroke="#A5EBE0" stroke-width="3.5"/>
          <circle cx="180" cy="126" r="10" fill="#FFF9FF" stroke="#FFB87A" stroke-width="3"/>
          <line x1="180" y1="126" x2="180" y2="120" stroke="#2E215E" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="180" y1="126" x2="185" y2="128" stroke="#2E215E" stroke-width="2.2" stroke-linecap="round"/>
          <ellipse cx="156" cy="156" rx="10" ry="12" fill="#2E215E"/>
          <circle cx="153" cy="152" r="3.8" fill="#FFFFFF"/><circle cx="160" cy="160" r="1.8" fill="#A5EBE0"/>
          <ellipse cx="204" cy="156" rx="10" ry="12" fill="#2E215E"/>
          <circle cx="201" cy="152" r="3.8" fill="#FFFFFF"/><circle cx="208" cy="160" r="1.8" fill="#A5EBE0"/>
          <ellipse cx="139" cy="171" rx="8" ry="4.5" fill="#FFA6B6" opacity="0.65"/>
          <ellipse cx="221" cy="171" rx="8" ry="4.5" fill="#FFA6B6" opacity="0.65"/>
          <path d="M164 168 Q180 156 196 168 Q192 188 180 194 Q168 188 164 168 Z" fill="#FFB87A" stroke="#2E215E" stroke-width="4" stroke-linejoin="round"/>
          <path d="M170 176 Q180 183 190 176" fill="none" stroke="#2E215E" stroke-width="3" stroke-linecap="round"/>
        </g>
        <g transform="translate(262, 168) rotate(12)">
          <path d="M0 -84 C18 -56 30 -38 20 -16 C12 -4 -12 -4 -20 -16 C-30 -38 -18 -56 0 -84 Z" fill="url(#torchFlame)" stroke="#D95D77" stroke-width="2.5" class="svg-flame"/>
          <path d="M0 -60 C10 -44 14 -32 8 -18 C4 -12 -4 -12 -8 -18 C-14 -32 -10 -44 0 -60 Z" fill="#FFF8D6"/>
          <path d="M-24 -16 L24 -16 L16 4 L-16 4 Z" fill="#FFB87A" stroke="#2E215E" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M-11 4 L11 4 L6 64 L-6 64 Z" fill="#E38B4F" stroke="#2E215E" stroke-width="3.5" stroke-linejoin="round"/>
          <ellipse cx="-3" cy="34" rx="14" ry="12" fill="#F09546" stroke="#2E215E" stroke-width="3.5"/>
        </g>
        <g fill="#A5EBE0" stroke="#543F98" stroke-width="1.2" class="sparkle-twinkle">
          <path d="M92 92 L96 102 L106 106 L96 110 L92 120 L88 110 L78 106 L88 102 Z"/>
          <path d="M294 86 L297 93 L304 96 L297 99 L294 106 L291 99 L284 96 L291 93 Z"/>
        </g>
      </svg>
    `;
  }

  function getSportIconSVG(type, color) {
    const c = color || '#B83B3B';
    switch (type) {
      case 'basketball':
        return `<svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true"><rect x="20" y="14" width="80" height="44" rx="6" fill="none" stroke="${c}" stroke-width="4.5"/><rect x="42" y="32" width="36" height="22" rx="3" fill="none" stroke="${c}" stroke-width="3.5"/><path d="M40 58 L46 86 L74 86 L80 58" fill="none" stroke="${c}" stroke-width="3.2" stroke-dasharray="5 3"/><line x1="36" y1="58" x2="84" y2="58" stroke="${c}" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="84" r="24" fill="#FAF4E6" stroke="${c}" stroke-width="4.5"/><path d="M36 84 H84 M60 60 V108 M43 67 Q58 84 43 101 M77 67 Q62 84 77 101" fill="none" stroke="${c}" stroke-width="3"/></svg>`;
      case 'basketball-women':
        return `<svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true"><path d="M36 38 L44 20 L60 32 L76 20 L84 38 Z" fill="${c}" opacity="0.2" stroke="${c}" stroke-width="4" stroke-linejoin="round"/><circle cx="44" cy="18" r="3.5" fill="${c}"/><circle cx="60" cy="14" r="4" fill="${c}"/><circle cx="76" cy="18" r="3.5" fill="${c}"/><circle cx="60" cy="76" r="28" fill="#FAF4E6" stroke="${c}" stroke-width="4.8"/><path d="M32 76 H88 M60 48 V104 M40 57 Q58 76 40 95 M80 57 Q62 76 80 95" fill="none" stroke="${c}" stroke-width="3.2"/><path d="M22 64 Q14 76 22 88 M98 64 Q106 76 98 88" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/></svg>`;
      case 'futsal':
        return `<svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true"><path d="M18 48 L28 24 H92 L102 48" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round"/><path d="M32 24 L36 48 M50 24 V48 M70 24 V48 M88 24 L84 48 M24 36 H96" stroke="${c}" stroke-width="2.2" opacity="0.55"/><circle cx="60" cy="74" r="28" fill="#FAF4E6" stroke="${c}" stroke-width="4.8"/><polygon points="60,59 72,68 67,82 53,82 48,68" fill="${c}"/><path d="M60 59 V46 M72 68 L85 62 M67 82 L76 95 M53 82 L44 95 M48 68 L35 62" stroke="${c}" stroke-width="3.2"/><path d="M18 76 H26 M14 86 H25" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/></svg>`;
      case 'volleyball':
        return `<svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true"><path d="M14 96 H106 M22 76 V104 M98 76 V104 M22 80 H98 M22 90 H98" stroke="${c}" stroke-width="3.2" stroke-linecap="round" opacity="0.7"/><circle cx="60" cy="52" r="30" fill="#FAF4E6" stroke="${c}" stroke-width="4.8"/><path d="M35 36 Q60 52 85 36" fill="none" stroke="${c}" stroke-width="3.4"/><path d="M31 56 Q60 44 74 78" fill="none" stroke="${c}" stroke-width="3.4"/><path d="M89 56 Q60 44 46 78" fill="none" stroke="${c}" stroke-width="3.4"/><path d="M60 22 Q54 44 60 54" fill="none" stroke="${c}" stroke-width="3.4"/><path d="M22 30 L30 22 M98 30 L90 22" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/></svg>`;
      case 'badminton':
        return `<svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true"><g stroke="${c}" stroke-width="3.8" fill="none" stroke-linecap="round"><ellipse cx="42" cy="44" rx="18" ry="24" transform="rotate(-38 42 44)"/><line x1="56" y1="62" x2="92" y2="100" stroke-width="5"/><ellipse cx="78" cy="44" rx="18" ry="24" transform="rotate(38 78 44)"/><line x1="64" y1="62" x2="28" y2="100" stroke-width="5"/></g><path d="M60 66 L48 92 L72 92 Z" fill="#FAF4E6" stroke="${c}" stroke-width="3.5" stroke-linejoin="round"/><path d="M60 66 V92 M54 78 L66 78" stroke="${c}" stroke-width="2.2"/><circle cx="60" cy="96" r="7" fill="${c}"/></svg>`;
      case 'gamepad':
        return `<svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true"><path d="M28 48 C18 48 14 66 18 82 C21 94 31 96 38 86 L46 76 H74 L82 86 C89 96 99 94 102 82 C106 66 102 48 92 48 H28 Z" fill="#FAF4E6" stroke="${c}" stroke-width="4.5" stroke-linejoin="round"/><path d="M36 58 V72 M29 65 H43" stroke="${c}" stroke-width="4.2" stroke-linecap="round"/><circle cx="80" cy="59" r="3.6" fill="${c}"/><circle cx="88" cy="66" r="3.6" fill="${c}"/><circle cx="72" cy="66" r="3.6" fill="${c}"/><circle cx="80" cy="73" r="3.6" fill="${c}"/><circle cx="60" cy="30" r="12" fill="none" stroke="${c}" stroke-width="3.5"/><polygon points="60,23 65,28 63,34 57,34 55,28" fill="${c}"/><path d="M60 42 V48" stroke="${c}" stroke-width="3.5"/></svg>`;
      case 'esports':
      default:
        return `<svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true"><path d="M24 26 L94 96 M24 96 L94 26" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/><path d="M22 86 L34 98 M98 86 L86 98" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/><path d="M60 20 L88 34 V62 C88 82 74 96 60 104 C46 96 32 82 32 62 V34 Z" fill="#FAF4E6" stroke="${c}" stroke-width="4.8" stroke-linejoin="round"/><polygon points="60,36 74,56 60,84 46,56" fill="${c}" opacity="0.22" stroke="${c}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="60" cy="57" r="6" fill="${c}"/></svg>`;
    }
  }

  // Kumpulan Ikon 2D Sederhana (Flat/Outline Minimalis — Tanpa Emoji)
  function icon(name, size = 16, extraClass = '') {
    const cls = `ui-ico${extraClass ? ' ' + extraClass : ''}`;
    const s = `width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true"`;
    const paths = {
      trophy: '<path d="M6 9H4a2 2 0 0 1-2-2V5h4"/><path d="M18 9h2a2 2 0 0 0 2-2V5h-4"/><path d="M6 4h12v6a6 6 0 0 1-12 0V4Z"/><path d="M12 16v4"/><path d="M8 20h8"/>',
      medal: '<circle cx="12" cy="14" r="6"/><path d="M9 8 7 2h10l-2 6"/>',
      crown: '<path d="M3 17h18l-1.5-9-4.5 4-3-6-3 6-4.5-4L3 17Z"/><path d="M4 20h16"/>',
      calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 10h18"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
      book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13Z"/><path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20"/>',
      lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
      settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
      wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 3v6.5"/><path d="M12 14.5V21"/><path d="M4.2 7.5 9.8 10.7"/><path d="M14.2 13.3 19.8 16.5"/><path d="M19.8 7.5 14.2 10.7"/><path d="M9.8 13.3 4.2 16.5"/>',
      bracket: '<path d="M3 6h6v12H3"/><path d="M9 12h6"/><path d="M15 8h6v8h-6"/>',
      list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
      file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h6"/>',
      news: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h5v5H7Z"/><path d="M15 9h2"/><path d="M15 13h2"/><path d="M7 16h10"/>',
      cloud: '<path d="M17.5 19H7a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17.3 9.2 4 4 0 0 1 17.5 19Z"/>',
      eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="3"/>',
      flame: '<path d="M12 3c2 3 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-4 2.5-5.5C9.5 10 11 11 11 11c0-3 0-6 1-8Z"/>',
      shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"/>',
      star: '<polygon points="12 3 14.9 8.9 21.4 9.8 16.7 14.4 17.8 20.8 12 17.8 6.2 20.8 7.3 14.4 2.6 9.8 9.1 8.9 12 3"/>',
      pin: '<path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z"/><circle cx="12" cy="11" r="2.2"/>',
      mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
      phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/>',
      instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/>',
      youtube: '<rect x="2" y="5" width="20" height="14" rx="4"/><polygon points="10 9 15.5 12 10 15" fill="currentColor" stroke="none"/>',
      twitter: '<path d="M4 4l16 16M20 4 4 20" stroke-width="2.2"/>',
      tiktok: '<path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"/>',
      whatsapp: '<path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 21l2-5.2A8.5 8.5 0 1 1 21 11.5Z"/><path d="M9.5 9.5c.3 1.5 2 3.5 4 4.2l1.2-.8 1.5.8-.5 1.5c-.8.4-2.5.1-4.5-1.4-2-1.5-3.2-3.4-3-4.6l1.3-.7Z"/>',
      video: '<rect x="2" y="5" width="15" height="14" rx="2"/><path d="m17 10 5-3v10l-5-3Z"/>',
      image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9" r="1.5"/><path d="m21 16-5-5-6 6-3-3-4 4"/>',
      pdf: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 14h8"/><path d="M8 18h5"/>',
      printer: '<path d="M6 9V3h12v6"/><rect x="6" y="14" width="12" height="7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>',
      link: '<path d="M10 13a5 5 0 0 0 7.1 0l2.8-2.8a5 5 0 0 0-7.1-7.1L11.2 4.7"/><path d="M14 11a5 5 0 0 0-7.1 0L4.1 13.8a5 5 0 0 0 7.1 7.1l1.6-1.6"/>',
      search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
      trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>',
      edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
      download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
      upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>',
      refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
      volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/>',
      volumeOff: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>',
      maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
      check: '<path d="M20 6 9 17l-5-5"/>',
      plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
      copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
      users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
      play: '<polygon points="6 4 20 12 6 20 6 4"/>',
      pause: '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
      stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
      minus: '<path d="M5 12h14"/>',
      bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
      radio: '<circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><path d="M16.24 7.76a6 6 0 0 1 0 8.48"/><path d="M7.76 16.24a6 6 0 0 1 0-8.48"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M4.93 19.07a10 10 0 0 1 0-14.14"/>',
      chevronDown: '<path d="m6 9 6 6 6-6"/>',
      award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
      save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/>',
      arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
      arrowLeft: '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
      chevLeft: '<path d="m15 18-6-6 6-6"/>',
      chevRight: '<path d="m9 18 6-6-6-6"/>',
      close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
      bird: '<path d="M16 7h.01"/><path d="M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20"/><path d="m20 7 2 .5-2 .5"/><path d="M10 18v3"/><path d="M14 17.75V21"/>',
      suitHeart: '<path d="M12 20s-7-4.6-7-9.6A4.1 4.1 0 0 1 9 6.2c1.5 0 2.5.8 3 1.8.5-1 1.5-1.8 3-1.8a4.1 4.1 0 0 1 4 4.2c0 5-7 9.6-7 9.6Z" fill="currentColor" stroke="none"/>',
      suitDiamond: '<polygon points="12 3 19 12 12 21 5 12" fill="currentColor" stroke="none"/>',
      suitClub: '<circle cx="12" cy="8.5" r="3.4" fill="currentColor" stroke="none"/><circle cx="8.2" cy="13" r="3.4" fill="currentColor" stroke="none"/><circle cx="15.8" cy="13" r="3.4" fill="currentColor" stroke="none"/><path d="M12 13v6M9.5 19h5" stroke="currentColor" stroke-width="2.2"/>',
      suitSpade: '<path d="M12 4s7 5.2 7 9.5a3.8 3.8 0 0 1-7 2 3.8 3.8 0 0 1-7-2C5 9.2 12 4 12 4Z" fill="currentColor" stroke="none"/><path d="M12 15v5M9.5 20h5" stroke="currentColor" stroke-width="2.2"/>',
    };
    return `<svg ${s}>${paths[name] || paths.star}</svg>`;
  }

  function suitIcon(suitChar, size = 14) {
    const map = { '♥': 'suitHeart', '♦': 'suitDiamond', '♣': 'suitClub', '♠': 'suitSpade' };
    return icon(map[suitChar] || 'suitDiamond', size, 'suit-svg-ico');
  }

  function medalBadge(tier, size = 14) {
    const t = tier === 'gold' ? 'gold' : tier === 'silver' ? 'silver' : 'bronze';
    const label = t === 'gold' ? '1' : t === 'silver' ? '2' : '3';
    return `<span class="medal-dot medal-dot-${t}" style="width:${size}px;height:${size}px;font-size:${Math.max(9, Math.round(size * 0.62))}px" aria-hidden="true">${label}</span>`;
  }

  // Lencana Logo Tim / Prodi Seragam dengan Nuansa Warna Unik per Prodi
  function prodiLogoBadge(prodi, sizeClass = 'sm') {
    const esc = (v) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const accent = (prodi && prodi.color) || '#184A38';
    const logoUrl = prodi && window.OLIMPIADE_DATA && window.OLIMPIADE_DATA.getProdiLogo
      ? window.OLIMPIADE_DATA.getProdiLogo(prodi)
      : (prodi && prodi.logo) || '';
    const code = (prodi && prodi.code) || '?';
    const name = (prodi && prodi.name) || 'Tim';
    if (logoUrl) {
      return `<span class="prodi-logo-badge size-${sizeClass}" style="--prodi-accent:${esc(accent)}" title="${esc(name)}"><img src="${esc(logoUrl)}" alt="Logo ${esc(name)}" loading="lazy" /></span>`;
    }
    return `<span class="prodi-logo-badge prodi-logo-fallback size-${sizeClass}" style="--prodi-accent:${esc(accent)}" title="${esc(name)}">${esc(code.slice(0, 4))}</span>`;
  }

  // Ilustrasi Siluet Stadion 2D + Balon Udara Mini (Tema Sky-Lavender-Indigo OLIMIPADE 2027)
  function getFooterStadiumSVG() {
    return `
      <svg class="footer-stadium-svg" viewBox="0 0 1440 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id="ftBgGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#eef5ff" stop-opacity="0"/>
            <stop offset="100%" stop-color="#d7e6fb" stop-opacity="0.72"/>
          </linearGradient>
        </defs>
        <rect width="1440" height="180" fill="url(#ftBgGrad)"/>

        <!-- Awan Pastel Sudut Kiri & Kanan -->
        <g fill="#ffffff" opacity="0.94">
          <path d="M-20 180 L-20 62 Q35 55 72 95 Q115 92 145 128 Q185 130 212 180 Z"/>
          <path d="M1460 180 L1460 62 Q1405 55 1368 95 Q1325 92 1295 128 Q1255 130 1228 180 Z"/>
        </g>
        <g fill="none" stroke="#6650b5" stroke-width="2.4" opacity="0.22">
          <path d="M18 175 Q60 126 118 140 Q150 146 176 176"/>
          <path d="M1422 175 Q1380 126 1322 140 Q1290 146 1264 176"/>
        </g>

        <!-- Balon Udara Mini Melayang di Langit Footer -->
        <g class="balloon-float-1" transform="translate(1035, 58) scale(0.36)">
          <ellipse cx="0" cy="-26" rx="52" ry="60" fill="#6B52B8" stroke="#2E2257" stroke-width="4"/>
          <path d="M-20 -82 Q-30 -26 -12 28 Q0 32 12 28 Q30 -26 20 -82 Z" fill="#EFE9FF"/>
          <rect x="-14" y="48" width="28" height="20" rx="4" fill="#D59A62" stroke="#5D3719" stroke-width="3"/>
          <line x1="-12" y1="30" x2="-9" y2="48" stroke="#2E2257" stroke-width="3"/>
          <line x1="12" y1="30" x2="9" y2="48" stroke="#2E2257" stroke-width="3"/>
        </g>

        <!-- Gawang Olahraga Kiri & Kanan -->
        <g stroke="#49368e" stroke-width="3.2" fill="none" opacity="0.72">
          <path d="M312 180 L328 118 L368 126 L362 180"/>
          <path d="M322 138 L366 144 M318 158 L364 162 M340 122 L334 180 M354 124 L348 180" stroke-width="1.3" opacity="0.6"/>
          <path d="M1128 180 L1112 118 L1072 126 L1078 180"/>
          <path d="M1118 138 L1074 144 M1122 158 L1076 162 M1100 122 L1106 180 M1086 124 L1092 180" stroke-width="1.3" opacity="0.6"/>
        </g>

        <!-- Siluet Paviliun Stadion Utama FMIPA -->
        <g>
          <!-- Bendera Stadion Pastel Coral-Peach -->
          <g class="footer-flag-sway">
            <line x1="572" y1="62" x2="572" y2="108" stroke="#2E2257" stroke-width="2.6"/>
            <polygon points="572,64 598,72 572,80" fill="#f07b92"/>
            <line x1="868" y1="62" x2="868" y2="108" stroke="#2E2257" stroke-width="2.6"/>
            <polygon points="868,64 894,72 868,80" fill="#ffb87a"/>
          </g>
          <!-- Atap Bertingkat Indigo-Lavender -->
          <polygon points="615,72 825,72 805,54 635,54" fill="#49368e"/>
          <polygon points="585,96 855,96 838,76 602,76" fill="#6650b5"/>
          <rect x="612" y="96" width="216" height="18" fill="#332569"/>
          <!-- Jendela Gerbang Mint-Gold -->
          <g fill="#a5ebe0" opacity="0.92">
            <rect x="630" y="100" width="24" height="9" rx="1.5"/>
            <rect x="664" y="100" width="24" height="9" rx="1.5"/>
            <rect x="698" y="100" width="44" height="9" rx="1.5" fill="#ffe1a8"/>
            <rect x="752" y="100" width="24" height="9" rx="1.5"/>
            <rect x="786" y="100" width="24" height="9" rx="1.5"/>
          </g>
          <!-- Sayap Kiri & Kanan Stadion -->
          <rect x="466" y="114" width="508" height="24" fill="#543f98"/>
          <rect x="406" y="138" width="628" height="42" fill="#332569"/>
          <!-- Tangga & Pintu Tengah -->
          <rect x="680" y="132" width="80" height="48" fill="#23194a"/>
          <g fill="#8c72d8" opacity="0.65">
            <rect x="688" y="142" width="64" height="5" rx="1"/>
            <rect x="684" y="152" width="72" height="5" rx="1"/>
            <rect x="680" y="162" width="80" height="5" rx="1"/>
          </g>
          <circle cx="720" cy="171" r="6" fill="#f2f7ff" stroke="#23194a" stroke-width="1.6"/>
          <circle cx="720" cy="171" r="2.2" fill="#f07b92"/>
        </g>

        <rect x="0" y="176" width="1440" height="6" fill="#2b1f59"/>
      </svg>
    `;
  }

  return { getLogoSVG, getScenicBackdropSVG, getMascotArunaSVG, getSportIconSVG, getFooterStadiumSVG, icon, suitIcon, medalBadge, prodiLogoBadge };
})();
