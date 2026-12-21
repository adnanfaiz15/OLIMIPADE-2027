/* ============================================================================
 * ILUSTRASI SVG KUSTOM (STORYBOOK LANDSCAPE, MASKOT ARUNA, & 7 IKON CABOR)
 * Desain terinspirasi estetika Storybook Playing-Card & Wonderland Clocks
 * dengan palet Deep Forest Emerald, Cream Parchment, Coral Rose, & Gold.
 * ============================================================================ */

window.OLIMPIADE_ART = (function () {
  // 1. Logo Emblem Navbar (Obor + Kartu + Mahkota)
  function getLogoSVG() {
    return `
      <svg viewBox="0 0 64 64" width="40" height="40" aria-hidden="true">
        <defs>
          <linearGradient id="logoGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFE082"/>
            <stop offset="100%" stop-color="#D48E1F"/>
          </linearGradient>
          <linearGradient id="logoFlame" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#FF5E7E"/>
            <stop offset="55%" stop-color="#FF9F43"/>
            <stop offset="100%" stop-color="#FFF2A6"/>
          </linearGradient>
        </defs>
        <rect x="10" y="10" width="38" height="48" rx="6" transform="rotate(-8 29 34)" fill="#FAF4E6" stroke="#D48E1F" stroke-width="2.5"/>
        <rect x="16" y="8" width="38" height="48" rx="6" transform="rotate(6 35 32)" fill="#184A38" stroke="#FFE082" stroke-width="2.2"/>
        <path d="M35 16 C39 22 44 25 41 32 C39 36 31 36 29 32 C26 26 32 22 35 16 Z" fill="url(#logoFlame)"/>
        <path d="M35 23 C37 26 39 28 37.5 31.5 C36.5 33.5 33.5 33.5 32.5 31.5 C31 28.5 33.5 26 35 23 Z" fill="#FFF7D1"/>
        <path d="M29 35 L41 35 L38 41 L32 41 Z" fill="url(#logoGold)"/>
        <path d="M32.5 41 L37.5 41 L36.3 51 L33.7 51 Z" fill="url(#logoGold)"/>
        <circle cx="23" cy="18" r="2.2" fill="#FF7B93"/>
        <circle cx="46" cy="48" r="2.2" fill="#FFE082"/>
      </svg>
    `;
  }

  // 2. Latar Scenic Storybook (Bukit Zamrud, Awan, Stadion, Jalan Setapak, & Jam Fantasi ala Referensi)
  function getScenicBackdropSVG() {
    return `
      <svg class="scenic-svg" viewBox="0 0 1440 780" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#58A4D9"/>
            <stop offset="55%" stop-color="#87C9EE"/>
            <stop offset="100%" stop-color="#CBEBFA"/>
          </linearGradient>
          <linearGradient id="hillFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#48996B"/>
            <stop offset="100%" stop-color="#276947"/>
          </linearGradient>
          <linearGradient id="hillMid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2E8354"/>
            <stop offset="100%" stop-color="#174D35"/>
          </linearGradient>
          <linearGradient id="hillNear" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#236D45"/>
            <stop offset="100%" stop-color="#103827"/>
          </linearGradient>
          <linearGradient id="pathCream" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FAF4E6"/>
            <stop offset="100%" stop-color="#E9DDBE"/>
          </linearGradient>
        </defs>

        <!-- Langit Cerah -->
        <rect width="1440" height="780" fill="url(#skyGrad)"/>

        <!-- Awan Bergaya Storybook -->
        <g fill="#FFFFFF" opacity="0.92">
          <path d="M-20 120 Q30 70 95 95 Q135 55 200 85 Q245 75 275 120 Z"/>
          <path d="M350 92 Q385 52 440 70 Q480 42 535 72 Q575 68 600 98 Z" opacity="0.85"/>
          <path d="M880 115 Q925 60 995 85 Q1045 38 1125 75 Q1180 65 1215 115 Z"/>
          <path d="M1240 165 Q1285 115 1350 135 Q1395 100 1460 130 L1460 180 L1240 180 Z" opacity="0.88"/>
        </g>

        <!-- Siluet Stadion Olimpiade & Menara Obor di Kejauhan -->
        <g opacity="0.82">
          <path d="M510 410 Q720 335 930 410 L955 465 L485 465 Z" fill="#3D7F62"/>
          <path d="M540 410 Q720 352 900 410" fill="none" stroke="#FAF4E6" stroke-width="5" stroke-dasharray="18 12" opacity="0.6"/>
          <!-- Menara Kiri (terinspirasi menara jam di referensi) -->
          <rect x="462" y="295" width="46" height="170" rx="6" fill="#9E6248"/>
          <polygon points="454,298 485,248 516,298" fill="#6F412F"/>
          <circle cx="485" cy="336" r="16" fill="#FAF4E6" stroke="#E8A838" stroke-width="3"/>
          <line x1="485" y1="336" x2="485" y2="325" stroke="#183A5A" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="485" y1="336" x2="493" y2="339" stroke="#183A5A" stroke-width="2.5" stroke-linecap="round"/>
          <!-- Menara Obor Kanan -->
          <rect x="938" y="310" width="38" height="150" rx="5" fill="#9E6248"/>
          <path d="M930 310 L984 310 L974 328 L940 328 Z" fill="#E8A838"/>
          <path d="M957 265 C967 282 975 292 968 308 C963 314 951 314 946 308 C939 292 947 282 957 265 Z" fill="#FF8C5A" class="svg-flame"/>
        </g>

        <!-- Pohon Cemara Latar Tengah -->
        <g fill="#266C48">
          <polygon points="340,465 375,345 410,465"/>
          <polygon points="390,465 422,368 454,465"/>
          <polygon points="615,455 645,358 675,455"/>
          <polygon points="658,465 692,340 726,465"/>
          <polygon points="1030,465 1068,350 1106,465"/>
        </g>

        <!-- Jam Fantasi Tengah (mirip jam besar merah-putih & emas di referensi!) -->
        <g class="whimsical-clock clock-float-1" transform="translate(865, 360)">
          <circle r="76" fill="#C94A4A" stroke="#FAF4E6" stroke-width="6"/>
          <circle r="63" fill="#FAF4E6"/>
          <g stroke="#C94A4A" stroke-width="3" stroke-linecap="round">
            <line x1="0" y1="-54" x2="0" y2="-45"/>
            <line x1="54" y1="0" x2="45" y2="0"/>
            <line x1="0" y1="54" x2="0" y2="45"/>
            <line x1="-54" y1="0" x2="-45" y2="0"/>
          </g>
          <line x1="0" y1="0" x2="-24" y2="-36" stroke="#183A5A" stroke-width="6" stroke-linecap="round"/>
          <line x1="0" y1="0" x2="30" y2="-16" stroke="#183A5A" stroke-width="4.5" stroke-linecap="round"/>
          <circle r="6" fill="#E8A838"/>
        </g>

        <!-- Jam Emas Berdiri Kanan Tengah -->
        <g transform="translate(1130, 310)">
          <rect x="-8" y="40" width="16" height="190" fill="#D5A642"/>
          <circle r="54" fill="#E6BE58" stroke="#A67A1E" stroke-width="4"/>
          <circle r="43" fill="#FAF4E6"/>
          <line x1="0" y1="0" x2="12" y2="-28" stroke="#183A5A" stroke-width="4" stroke-linecap="round"/>
          <line x1="0" y1="0" x2="-22" y2="-8" stroke="#183A5A" stroke-width="3.5" stroke-linecap="round"/>
          <circle r="4.5" fill="#C94A4A"/>
        </g>

        <!-- Perbukitan Zamrud Berlapis -->
        <path d="M-40 490 Q180 390 420 460 Q720 530 1050 435 Q1280 375 1480 465 L1480 780 L-40 780 Z" fill="url(#hillFar)"/>
        <path d="M-40 535 Q240 445 540 515 Q860 585 1170 490 Q1350 445 1480 510 L1480 780 L-40 780 Z" fill="url(#hillMid)"/>

        <!-- Semak Tinggi Kiri & Kanan (Framing Storybook) -->
        <g fill="url(#hillNear)">
          <circle cx="40" cy="380" r="120"/>
          <circle cx="150" cy="435" r="110"/>
          <circle cx="95" cy="560" r="145"/>
          <circle cx="240" cy="605" r="130"/>
          <circle cx="1395" cy="400" r="130"/>
          <circle cx="1310" cy="530" r="135"/>
          <circle cx="1410" cy="645" r="140"/>
        </g>

        <!-- Jalan Setapak Krem Berkelok ke Arah Stadion -->
        <path d="M510 780 Q610 680 655 615 Q690 562 670 505 L735 505 Q765 568 745 628 Q720 698 835 780 Z" fill="url(#pathCream)"/>
        <path d="M590 740 L635 725 M665 670 L705 660 M688 605 L720 598" stroke="#D5C5A3" stroke-width="4" stroke-linecap="round" opacity="0.7"/>

        <!-- Jam Kiri Oval (persis referensi) -->
        <g class="whimsical-clock clock-float-2" transform="translate(120, 355) rotate(-8)">
          <ellipse rx="36" ry="48" fill="#E3975B" stroke="#FAF4E6" stroke-width="3"/>
          <ellipse rx="27" ry="38" fill="#FAF4E6"/>
          <line x1="0" y1="0" x2="-4" y2="-22" stroke="#183A5A" stroke-width="3.5" stroke-linecap="round"/>
          <line x1="0" y1="0" x2="14" y2="10" stroke="#183A5A" stroke-width="3" stroke-linecap="round"/>
          <circle r="3.5" fill="#E3975B"/>
        </g>

        <!-- Jam Besar Kanan Koral-Pink dengan Bunga (persis referensi!) -->
        <g class="whimsical-clock clock-float-1" transform="translate(1365, 310) rotate(6)">
          <ellipse rx="84" ry="96" fill="#C9884B" stroke="#FAF4E6" stroke-width="4"/>
          <ellipse rx="68" ry="80" fill="#F8A8C0"/>
          <line x1="0" y1="0" x2="18" y2="-45" stroke="#183A5A" stroke-width="6" stroke-linecap="round"/>
          <line x1="0" y1="0" x2="-16" y2="32" stroke="#183A5A" stroke-width="5" stroke-linecap="round"/>
          <circle r="6" fill="#FAF4E6"/>
          <!-- Aksen Bunga Kecil -->
          <circle cx="-68" cy="-58" r="11" fill="#FF7B93"/>
          <circle cx="-68" cy="-58" r="4" fill="#FFE082"/>
          <circle cx="-78" cy="-35" r="9" fill="#FFB3C1"/>
          <circle cx="-78" cy="-35" r="3.5" fill="#FFE082"/>
        </g>

        <!-- Jam Kecil Biru Kanan Bawah -->
        <g class="whimsical-clock clock-float-2" transform="translate(1355, 565)">
          <circle r="44" fill="#6185C7" stroke="#FAF4E6" stroke-width="3"/>
          <circle r="34" fill="#FAF4E6"/>
          <line x1="0" y1="0" x2="-16" y2="-16" stroke="#183A5A" stroke-width="4" stroke-linecap="round"/>
          <line x1="0" y1="0" x2="18" y2="-4" stroke="#183A5A" stroke-width="3.5" stroke-linecap="round"/>
        </g>

        <!-- Titik Cahaya / Kunang-Kunang Dekoratif di Semak -->
        <g fill="#A8E6B8" opacity="0.45">
          <circle cx="88" cy="485" r="8"/><circle cx="145" cy="520" r="5"/>
          <circle cx="62" cy="615" r="10"/><circle cx="195" cy="655" r="7"/>
          <circle cx="1290" cy="490" r="8"/><circle cx="1360" cy="660" r="9"/>
          <circle cx="1245" cy="625" r="6"/><circle cx="290" cy="560" r="5"/>
        </g>
      </svg>
    `;
  }

  // 3. Ilustrasi Maskot Kustom: ARUNA — Sang Rajawali Penjaga Obor & Waktu
  function getMascotArunaSVG() {
    return `
      <svg viewBox="0 0 360 360" class="mascot-svg" role="img" aria-label="Maskot ARUNA Sang Rajawali Penjaga Obor">
        <defs>
          <radialGradient id="arunaGlow" cx="50%" cy="46%" r="50%">
            <stop offset="0%" stop-color="#FFF4C2"/>
            <stop offset="65%" stop-color="#F6E5B8"/>
            <stop offset="100%" stop-color="#E7D19B"/>
          </radialGradient>
          <linearGradient id="wingGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#F7C443"/>
            <stop offset="55%" stop-color="#E38B29"/>
            <stop offset="100%" stop-color="#C2413B"/>
          </linearGradient>
          <linearGradient id="jerseyEmerald" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#21684D"/>
            <stop offset="100%" stop-color="#113A2B"/>
          </linearGradient>
          <linearGradient id="torchFlame" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stop-color="#FF5B7A"/>
            <stop offset="45%" stop-color="#FF9A3C"/>
            <stop offset="100%" stop-color="#FFF5A5"/>
          </linearGradient>
        </defs>

        <!-- Medali Latar + Daun Laurel -->
        <circle cx="180" cy="182" r="154" fill="url(#arunaGlow)" stroke="#184A38" stroke-width="6"/>
        <circle cx="180" cy="182" r="142" fill="none" stroke="#D48E1F" stroke-width="2.5" stroke-dasharray="8 6"/>

        <!-- Mahkota Daun Laurel Kiri & Kanan -->
        <g fill="#267351" opacity="0.88">
          <ellipse cx="64" cy="240" rx="14" ry="7" transform="rotate(-35 64 240)"/>
          <ellipse cx="52" cy="212" rx="14" ry="7" transform="rotate(-18 52 212)"/>
          <ellipse cx="48" cy="182" rx="14" ry="7" transform="rotate(0 48 182)"/>
          <ellipse cx="54" cy="152" rx="14" ry="7" transform="rotate(20 54 152)"/>
          <ellipse cx="68" cy="124" rx="13" ry="6.5" transform="rotate(38 68 124)"/>

          <ellipse cx="296" cy="240" rx="14" ry="7" transform="rotate(35 296 240)"/>
          <ellipse cx="308" cy="212" rx="14" ry="7" transform="rotate(18 308 212)"/>
          <ellipse cx="312" cy="182" rx="14" ry="7" transform="rotate(0 312 182)"/>
          <ellipse cx="306" cy="152" rx="14" ry="7" transform="rotate(-20 306 152)"/>
          <ellipse cx="292" cy="124" rx="13" ry="6.5" transform="rotate(-38 292 124)"/>
        </g>

        <!-- Sayap Kiri & Kanan Terbentang Gagah -->
        <path d="M126 218 C80 202 52 162 66 128 C82 146 98 148 118 158 C95 162 84 180 100 194 C112 204 128 202 138 208 Z" fill="url(#wingGold)" stroke="#12372A" stroke-width="4" stroke-linejoin="round"/>
        <path d="M234 218 C280 202 308 162 294 128 C278 146 262 148 242 158 C265 162 276 180 260 194 C248 204 232 202 222 208 Z" fill="url(#wingGold)" stroke="#12372A" stroke-width="4" stroke-linejoin="round"/>

        <!-- Tubuh & Jersey Atlet Zamrud -->
        <path d="M128 210 Q180 190 232 210 L246 306 Q180 326 114 306 Z" fill="url(#jerseyEmerald)" stroke="#12372A" stroke-width="4.5" stroke-linejoin="round"/>
        <!-- Kerah V Emas & Garis Koral -->
        <path d="M150 206 L180 240 L210 206" fill="none" stroke="#FFE082" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M135 268 Q180 282 225 268" fill="none" stroke="#FF7B93" stroke-width="7" stroke-linecap="round"/>
        <!-- Emblem Bintang Juara di Dada -->
        <polygon points="180,247 185,258 197,259 188,267 190,278 180,272 170,278 172,267 163,259 175,258" fill="#FFE082" stroke="#12372A" stroke-width="2"/>

        <!-- Kepala Rajawali ARUNA -->
        <g>
          <!-- Jambul Api Emas-Koral -->
          <path d="M158 92 C148 64 166 52 178 72 C182 48 204 54 198 80 C216 68 228 84 210 104 Z" fill="url(#wingGold)" stroke="#12372A" stroke-width="4" stroke-linejoin="round"/>
          <!-- Dasar Kepala Bulu Krem-Emas -->
          <ellipse cx="180" cy="148" rx="58" ry="54" fill="#FFF7E4" stroke="#12372A" stroke-width="4.5"/>
          <!-- Corak Pipi Bulu -->
          <path d="M124 152 Q112 162 126 170 Q116 179 134 182" fill="#FFF7E4" stroke="#12372A" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M236 152 Q248 162 234 170 Q244 179 226 182" fill="#FFF7E4" stroke="#12372A" stroke-width="3.5" stroke-linecap="round"/>

          <!-- Ikat Kepala Sporty Zamrud + Garis Koral + Ekor Pita -->
          <path d="M232 118 Q266 108 278 126 Q256 132 236 132 Z" fill="#184A38" stroke="#12372A" stroke-width="3.5"/>
          <path d="M234 128 Q262 134 270 150 Q250 146 232 138 Z" fill="#FF7B93" stroke="#12372A" stroke-width="3"/>
          <path d="M124 128 Q180 106 236 128 L234 146 Q180 124 126 146 Z" fill="#184A38" stroke="#12372A" stroke-width="4"/>
          <path d="M128 136 Q180 116 232 136" fill="none" stroke="#FFE082" stroke-width="3.5"/>
          <!-- Lencana Jam Kecil di Dahi Ikat Kepala -->
          <circle cx="180" cy="126" r="10" fill="#FAF4E6" stroke="#E8A838" stroke-width="3"/>
          <line x1="180" y1="126" x2="180" y2="120" stroke="#12372A" stroke-width="2.2" stroke-linecap="round"/>
          <line x1="180" y1="126" x2="185" y2="128" stroke="#12372A" stroke-width="2.2" stroke-linecap="round"/>

          <!-- Mata Bersemangat & Ekspresif -->
          <ellipse cx="156" cy="156" rx="10" ry="12" fill="#12372A"/>
          <circle cx="153" cy="152" r="3.8" fill="#FFFFFF"/>
          <circle cx="160" cy="160" r="1.8" fill="#FFE082"/>

          <ellipse cx="204" cy="156" rx="10" ry="12" fill="#12372A"/>
          <circle cx="201" cy="152" r="3.8" fill="#FFFFFF"/>
          <circle cx="208" cy="160" r="1.8" fill="#FFE082"/>

          <!-- Rona Pipi Ceria -->
          <ellipse cx="139" cy="171" rx="8" ry="4.5" fill="#FF7B93" opacity="0.55"/>
          <ellipse cx="221" cy="171" rx="8" ry="4.5" fill="#FF7B93" opacity="0.55"/>

          <!-- Paruh Emas Tersenyum Percaya Diri -->
          <path d="M164 168 Q180 156 196 168 Q192 188 180 194 Q168 188 164 168 Z" fill="#F4A825" stroke="#12372A" stroke-width="4" stroke-linejoin="round"/>
          <path d="M170 176 Q180 183 190 176" fill="none" stroke="#12372A" stroke-width="3" stroke-linecap="round"/>
        </g>

        <!-- Tangan Kanan Memegang Obor Olimpiade Menyala -->
        <g transform="translate(262, 168) rotate(12)">
          <!-- Api Obor Beranimasi -->
          <path d="M0 -84 C18 -56 30 -38 20 -16 C12 -4 -12 -4 -20 -16 C-30 -38 -18 -56 0 -84 Z" fill="url(#torchFlame)" stroke="#C2413B" stroke-width="2.5" class="svg-flame"/>
          <path d="M0 -60 C10 -44 14 -32 8 -18 C4 -12 -4 -12 -8 -18 C-14 -32 -10 -44 0 -60 Z" fill="#FFF8CE"/>
          <!-- Mangkuk & Gagang Obor Emas -->
          <path d="M-24 -16 L24 -16 L16 4 L-16 4 Z" fill="#E8A838" stroke="#12372A" stroke-width="3.5" stroke-linejoin="round"/>
          <path d="M-11 4 L11 4 L6 64 L-6 64 Z" fill="#D48E1F" stroke="#12372A" stroke-width="3.5" stroke-linejoin="round"/>
          <!-- Genggaman Sayap/Tangan -->
          <ellipse cx="-3" cy="34" rx="14" ry="12" fill="#E38B29" stroke="#12372A" stroke-width="3.5"/>
        </g>

        <!-- Kilau Bintang -->
        <g fill="#FFE082" stroke="#D48E1F" stroke-width="1.2">
          <path d="M92 92 L96 102 L106 106 L96 110 L92 120 L88 110 L78 106 L88 102 Z"/>
          <path d="M294 86 L297 93 L304 96 L297 99 L294 106 L291 99 L284 96 L291 93 Z"/>
        </g>
      </svg>
    `;
  }

  // 4. Ikon Ilustrasi Khusus untuk 7 Kartu Lomba (Playing-Card Vintage Emblem)
  function getSportIconSVG(type, color) {
    const c = color || '#B83B3B';
    switch (type) {
      case 'basketball':
        return `
          <svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true">
            <rect x="20" y="14" width="80" height="44" rx="6" fill="none" stroke="${c}" stroke-width="4.5"/>
            <rect x="42" y="32" width="36" height="22" rx="3" fill="none" stroke="${c}" stroke-width="3.5"/>
            <path d="M40 58 L46 86 L74 86 L80 58" fill="none" stroke="${c}" stroke-width="3.2" stroke-dasharray="5 3"/>
            <line x1="36" y1="58" x2="84" y2="58" stroke="${c}" stroke-width="5" stroke-linecap="round"/>
            <circle cx="60" cy="84" r="24" fill="#FAF4E6" stroke="${c}" stroke-width="4.5"/>
            <path d="M36 84 H84 M60 60 V108 M43 67 Q58 84 43 101 M77 67 Q62 84 77 101" fill="none" stroke="${c}" stroke-width="3"/>
          </svg>
        `;
      case 'basketball-women':
        return `
          <svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true">
            <path d="M36 38 L44 20 L60 32 L76 20 L84 38 Z" fill="${c}" opacity="0.2" stroke="${c}" stroke-width="4" stroke-linejoin="round"/>
            <circle cx="44" cy="18" r="3.5" fill="${c}"/>
            <circle cx="60" cy="14" r="4" fill="${c}"/>
            <circle cx="76" cy="18" r="3.5" fill="${c}"/>
            <circle cx="60" cy="76" r="28" fill="#FAF4E6" stroke="${c}" stroke-width="4.8"/>
            <path d="M32 76 H88 M60 48 V104 M40 57 Q58 76 40 95 M80 57 Q62 76 80 95" fill="none" stroke="${c}" stroke-width="3.2"/>
            <path d="M22 64 Q14 76 22 88 M98 64 Q106 76 98 88" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/>
          </svg>
        `;
      case 'futsal':
        return `
          <svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true">
            <path d="M18 48 L28 24 H92 L102 48" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round"/>
            <path d="M32 24 L36 48 M50 24 V48 M70 24 V48 M88 24 L84 48 M24 36 H96" stroke="${c}" stroke-width="2.2" opacity="0.55"/>
            <circle cx="60" cy="74" r="28" fill="#FAF4E6" stroke="${c}" stroke-width="4.8"/>
            <polygon points="60,59 72,68 67,82 53,82 48,68" fill="${c}"/>
            <path d="M60 59 V46 M72 68 L85 62 M67 82 L76 95 M53 82 L44 95 M48 68 L35 62" stroke="${c}" stroke-width="3.2"/>
            <path d="M18 76 H26 M14 86 H25" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>
          </svg>
        `;
      case 'volleyball':
        return `
          <svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true">
            <path d="M14 96 H106 M22 76 V104 M98 76 V104 M22 80 H98 M22 90 H98" stroke="${c}" stroke-width="3.2" stroke-linecap="round" opacity="0.7"/>
            <circle cx="60" cy="52" r="30" fill="#FAF4E6" stroke="${c}" stroke-width="4.8"/>
            <path d="M35 36 Q60 52 85 36" fill="none" stroke="${c}" stroke-width="3.4"/>
            <path d="M31 56 Q60 44 74 78" fill="none" stroke="${c}" stroke-width="3.4"/>
            <path d="M89 56 Q60 44 46 78" fill="none" stroke="${c}" stroke-width="3.4"/>
            <path d="M60 22 Q54 44 60 54" fill="none" stroke="${c}" stroke-width="3.4"/>
            <path d="M22 30 L30 22 M98 30 L90 22" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>
          </svg>
        `;
      case 'badminton':
        return `
          <svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true">
            <!-- Raket Silang -->
            <g stroke="${c}" stroke-width="3.8" fill="none" stroke-linecap="round">
              <ellipse cx="42" cy="44" rx="18" ry="24" transform="rotate(-38 42 44)"/>
              <line x1="56" y1="62" x2="92" y2="100" stroke-width="5"/>
              <ellipse cx="78" cy="44" rx="18" ry="24" transform="rotate(38 78 44)"/>
              <line x1="64" y1="62" x2="28" y2="100" stroke-width="5"/>
            </g>
            <!-- Shuttlecock di Tengah Bawah -->
            <path d="M60 66 L48 92 L72 92 Z" fill="#FAF4E6" stroke="${c}" stroke-width="3.5" stroke-linejoin="round"/>
            <path d="M60 66 V92 M54 78 L66 78" stroke="${c}" stroke-width="2.2"/>
            <circle cx="60" cy="96" r="7" fill="${c}"/>
          </svg>
        `;
      case 'gamepad':
        return `
          <svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true">
            <path d="M28 48 C18 48 14 66 18 82 C21 94 31 96 38 86 L46 76 H74 L82 86 C89 96 99 94 102 82 C106 66 102 48 92 48 H28 Z" fill="#FAF4E6" stroke="${c}" stroke-width="4.5" stroke-linejoin="round"/>
            <path d="M36 58 V72 M29 65 H43" stroke="${c}" stroke-width="4.2" stroke-linecap="round"/>
            <circle cx="80" cy="59" r="3.6" fill="${c}"/>
            <circle cx="88" cy="66" r="3.6" fill="${c}"/>
            <circle cx="72" cy="66" r="3.6" fill="${c}"/>
            <circle cx="80" cy="73" r="3.6" fill="${c}"/>
            <circle cx="60" cy="30" r="12" fill="none" stroke="${c}" stroke-width="3.5"/>
            <polygon points="60,23 65,28 63,34 57,34 55,28" fill="${c}"/>
            <path d="M60 42 V48" stroke="${c}" stroke-width="3.5"/>
          </svg>
        `;
      case 'esports':
      default:
        return `
          <svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true">
            <!-- Pedang Silang + Perisai Kristal MLBB -->
            <path d="M24 26 L94 96 M24 96 L94 26" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/>
            <path d="M22 86 L34 98 M98 86 L86 98" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>
            <path d="M60 20 L88 34 V62 C88 82 74 96 60 104 C46 96 32 82 32 62 V34 Z" fill="#FAF4E6" stroke="${c}" stroke-width="4.8" stroke-linejoin="round"/>
            <polygon points="60,36 74,56 60,84 46,56" fill="${c}" opacity="0.22" stroke="${c}" stroke-width="3.5" stroke-linejoin="round"/>
            <circle cx="60" cy="57" r="6" fill="${c}"/>
          </svg>
        `;
    }
  }

  return {
    getLogoSVG,
    getScenicBackdropSVG,
    getMascotArunaSVG,
    getSportIconSVG,
  };
})();
