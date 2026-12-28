/* ============================================================================
 * ILUSTRASI SVG KUSTOM BERANIMASI — OLIMIPADE 2027 (CARNIVAL FLORAL & RICCO)
 * Logo Resmi, Maskot RICCO (Burung Macaw dengan Sayap Bergerak & Bola),
 * Bunga Karnaval Berlapis, Kelopak Melayang, & Ikon 2D Minimalis (Tanpa Emoji)
 * ============================================================================ */

window.OLIMPIADE_ART = (function () {
  function getLogoSVG(size = 42) {
    const px = Number(size) || 42;
    return `
      <span class="official-logo-wrap" style="width:${px}px;height:${px}px" aria-hidden="true">
        <img src="assets/logo-olimipade.png" alt="Logo OLIMIPADE 2027" class="official-logo-img" width="${px}" height="${px}" />
      </span>
    `;
  }

  // Bunga Lotus / Dahlia Karnaval Berlapis (dapat dipakai di tirai, latar belakang, dan sudut kartu)
  function buildLotusFlower(cx, cy, scale, palette) {
    const p = palette || { outer: '#E54B86', mid: '#FFB74D', inner: '#FFF176', core: '#5E35B1', leaf: '#26B8A8' };
    return `
      <g transform="translate(${cx}, ${cy}) scale(${scale})">
        <!-- Daun Tropis -->
        <g fill="${p.leaf}" opacity="0.72">
          <path d="M0 0 C-26 -14 -58 -10 -78 14 C-50 22 -22 14 0 0 Z" transform="rotate(-18)"/>
          <path d="M0 0 C26 -14 58 -10 78 14 C50 22 22 14 0 0 Z" transform="rotate(18)"/>
          <path d="M0 0 C-18 -28 -14 -60 12 -82 C20 -52 14 -22 0 0 Z" transform="rotate(140)"/>
          <path d="M0 0 C18 -28 14 -60 -12 -82 C-20 -52 -14 -22 0 0 Z" transform="rotate(-140)"/>
        </g>
        <!-- Kelopak Luar (8 kelopak runcing khas karnaval) -->
        <g fill="${p.outer}">
          <path d="M0 -8 C14 -28 16 -56 0 -74 C-16 -56 -14 -28 0 -8 Z" transform="rotate(0)"/>
          <path d="M0 -8 C14 -28 16 -56 0 -74 C-16 -56 -14 -28 0 -8 Z" transform="rotate(45)"/>
          <path d="M0 -8 C14 -28 16 -56 0 -74 C-16 -56 -14 -28 0 -8 Z" transform="rotate(90)"/>
          <path d="M0 -8 C14 -28 16 -56 0 -74 C-16 -56 -14 -28 0 -8 Z" transform="rotate(135)"/>
          <path d="M0 -8 C14 -28 16 -56 0 -74 C-16 -56 -14 -28 0 -8 Z" transform="rotate(180)"/>
          <path d="M0 -8 C14 -28 16 -56 0 -74 C-16 -56 -14 -28 0 -8 Z" transform="rotate(225)"/>
          <path d="M0 -8 C14 -28 16 -56 0 -74 C-16 -56 -14 -28 0 -8 Z" transform="rotate(270)"/>
          <path d="M0 -8 C14 -28 16 -56 0 -74 C-16 -56 -14 -28 0 -8 Z" transform="rotate(315)"/>
        </g>
        <!-- Kelopak Tengah (offset 22.5 deg) -->
        <g fill="${p.mid}">
          <path d="M0 -6 C11 -22 12 -42 0 -55 C-12 -42 -11 -22 0 -6 Z" transform="rotate(22.5)"/>
          <path d="M0 -6 C11 -22 12 -42 0 -55 C-12 -42 -11 -22 0 -6 Z" transform="rotate(67.5)"/>
          <path d="M0 -6 C11 -22 12 -42 0 -55 C-12 -42 -11 -22 0 -6 Z" transform="rotate(112.5)"/>
          <path d="M0 -6 C11 -22 12 -42 0 -55 C-12 -42 -11 -22 0 -6 Z" transform="rotate(157.5)"/>
          <path d="M0 -6 C11 -22 12 -42 0 -55 C-12 -42 -11 -22 0 -6 Z" transform="rotate(202.5)"/>
          <path d="M0 -6 C11 -22 12 -42 0 -55 C-12 -42 -11 -22 0 -6 Z" transform="rotate(247.5)"/>
          <path d="M0 -6 C11 -22 12 -42 0 -55 C-12 -42 -11 -22 0 -6 Z" transform="rotate(292.5)"/>
          <path d="M0 -6 C11 -22 12 -42 0 -55 C-12 -42 -11 -22 0 -6 Z" transform="rotate(337.5)"/>
        </g>
        <!-- Kelopak Dalam Cerah -->
        <g fill="${p.inner}">
          <path d="M0 -4 C8 -15 9 -28 0 -37 C-9 -28 -8 -15 0 -4 Z" transform="rotate(0)"/>
          <path d="M0 -4 C8 -15 9 -28 0 -37 C-9 -28 -8 -15 0 -4 Z" transform="rotate(45)"/>
          <path d="M0 -4 C8 -15 9 -28 0 -37 C-9 -28 -8 -15 0 -4 Z" transform="rotate(90)"/>
          <path d="M0 -4 C8 -15 9 -28 0 -37 C-9 -28 -8 -15 0 -4 Z" transform="rotate(135)"/>
          <path d="M0 -4 C8 -15 9 -28 0 -37 C-9 -28 -8 -15 0 -4 Z" transform="rotate(180)"/>
          <path d="M0 -4 C8 -15 9 -28 0 -37 C-9 -28 -8 -15 0 -4 Z" transform="rotate(225)"/>
          <path d="M0 -4 C8 -15 9 -28 0 -37 C-9 -28 -8 -15 0 -4 Z" transform="rotate(270)"/>
          <path d="M0 -4 C8 -15 9 -28 0 -37 C-9 -28 -8 -15 0 -4 Z" transform="rotate(315)"/>
        </g>
        <!-- Inti Bunga -->
        <circle r="16" fill="${p.core}" stroke="#FFF9E6" stroke-width="3"/>
        <circle r="7.5" fill="#FFE082"/>
      </g>
    `;
  }

  // Latar Belakang Bunga Botanis Calm & Seamless (Fixed di seluruh halaman agar tidak terpotong saat scroll!)
  function getFloralAmbientSVG() {
    return `
      <svg class="floral-ambient-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id="calmSunGlow" cx="18%" cy="14%" r="55%">
            <stop offset="0%" stop-color="#FFE7AE" stop-opacity="0.65"/>
            <stop offset="55%" stop-color="#FFDCC4" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#FFF9F0" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="calmVioletGlow" cx="86%" cy="22%" r="52%">
            <stop offset="0%" stop-color="#D9C6FF" stop-opacity="0.52"/>
            <stop offset="55%" stop-color="#F6C7DF" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#FFF9F0" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="calmTealGlow" cx="50%" cy="88%" r="54%">
            <stop offset="0%" stop-color="#BEEFE8" stop-opacity="0.42"/>
            <stop offset="60%" stop-color="#FBE2C4" stop-opacity="0.18"/>
            <stop offset="100%" stop-color="#FFF9F0" stop-opacity="0"/>
          </radialGradient>
        </defs>

        <!-- Aura Lembut Menenangkan -->
        <rect width="1440" height="900" fill="url(#calmSunGlow)"/>
        <rect width="1440" height="900" fill="url(#calmVioletGlow)"/>
        <rect width="1440" height="900" fill="url(#calmTealGlow)"/>

        <!-- Pita Gelombang Halus Melintang (Non-Rigid Flow) -->
        <path d="M-40 245 Q320 175 720 250 T1480 215" fill="none" stroke="#E5B769" stroke-width="2" opacity="0.24"/>
        <path d="M-40 675 Q380 735 760 660 T1480 705" fill="none" stroke="#9C7AE0" stroke-width="2" opacity="0.2"/>

        <!-- Gugusan Bunga Sudut Kiri Atas -->
        <g class="floral-bloom-1" opacity="0.44">
          ${buildLotusFlower(78, 92, 1.38, { outer: '#EC6A99', mid: '#FFC36B', inner: '#FFF3B0', core: '#6A44B8', leaf: '#4CC6B8' })}
          ${buildLotusFlower(195, 42, 0.68, { outer: '#F79D65', mid: '#FFE082', inner: '#FFF9D6', core: '#D84B82', leaf: '#5CC9BC' })}
          ${buildLotusFlower(32, 232, 0.72, { outer: '#8E67D6', mid: '#F48FB1', inner: '#FFE5EC', core: '#FFB74D', leaf: '#4CC6B8' })}
        </g>

        <!-- Gugusan Bunga Sudut Kanan Atas -->
        <g class="floral-bloom-2" opacity="0.42">
          ${buildLotusFlower(1366, 118, 1.44, { outer: '#F49D4E', mid: '#F26B9A', inner: '#FFF1A8', core: '#5C38A8', leaf: '#38BFA8' })}
          ${buildLotusFlower(1245, 58, 0.66, { outer: '#8A63D2', mid: '#FFD166', inner: '#FFF8D6', core: '#E54B86', leaf: '#4CC6B8' })}
          ${buildLotusFlower(1412, 275, 0.74, { outer: '#E85A8E', mid: '#FFB870', inner: '#FFF3C4', core: '#4E2C96', leaf: '#4CC6B8' })}
        </g>

        <!-- Gugusan Bunga Sisi Kiri Bawah -->
        <g class="floral-bloom-3" opacity="0.38">
          ${buildLotusFlower(62, 795, 1.48, { outer: '#9269DA', mid: '#F59A5C', inner: '#FFE8A3', core: '#D94B82', leaf: '#39BCA8' })}
          ${buildLotusFlower(198, 862, 0.76, { outer: '#EC6A99', mid: '#FFE082', inner: '#FFF8D6', core: '#5A34A8', leaf: '#4CC6B8' })}
        </g>

        <!-- Gugusan Bunga Sisi Kanan Bawah -->
        <g class="floral-bloom-4" opacity="0.4">
          ${buildLotusFlower(1372, 782, 1.42, { outer: '#E85A8E', mid: '#FFBE64', inner: '#FFF2A6', core: '#5B34A8', leaf: '#3CC0AC' })}
          ${buildLotusFlower(1235, 855, 0.72, { outer: '#47C2B4', mid: '#FFD166', inner: '#FFF9D6', core: '#7E57C2', leaf: '#80CBC4' })}
        </g>

        <!-- Bunga Mini Halus Melayang di Tengah Pinggir -->
        <g class="floral-bloom-2" opacity="0.28">
          ${buildLotusFlower(112, 485, 0.52, { outer: '#F28AB2', mid: '#FFD67B', inner: '#FFF8D6', core: '#7E57C2', leaf: '#64CFC2' })}
          ${buildLotusFlower(1334, 495, 0.56, { outer: '#9E7BE0', mid: '#FFBE6B', inner: '#FFF8D6', core: '#E55A8E', leaf: '#64CFC2' })}
        </g>

        <!-- 8 Kelopak Bunga & Kilau Lembut Melayang (GPU-Composited) -->
        <g class="ambient-petals">
          <ellipse cx="260" cy="180" rx="11" ry="6" fill="#F27DA8" opacity="0.55" class="petal-drift petal-1"/>
          <ellipse cx="520" cy="110" rx="10" ry="5.5" fill="#FFBE64" opacity="0.58" class="petal-drift petal-2"/>
          <ellipse cx="940" cy="160" rx="11" ry="6" fill="#A485E6" opacity="0.5" class="petal-drift petal-3"/>
          <ellipse cx="1160" cy="310" rx="10" ry="5.5" fill="#50C8BA" opacity="0.48" class="petal-drift petal-4"/>
          <ellipse cx="340" cy="610" rx="12" ry="6" fill="#FFB067" opacity="0.52" class="petal-drift petal-5"/>
          <ellipse cx="780" cy="740" rx="10" ry="5.5" fill="#F27DA8" opacity="0.48" class="petal-drift petal-6"/>
          <ellipse cx="1090" cy="620" rx="11" ry="6" fill="#FFE082" opacity="0.6" class="petal-drift petal-7"/>
          <ellipse cx="190" cy="390" rx="9" ry="5" fill="#B195EB" opacity="0.5" class="petal-drift petal-8"/>
        </g>
      </svg>
    `;
  }

  // Bunga Hiasan Sudut Tirai Intro
  function getCurtainFlowerSVG(side = 'left') {
    const cx = side === 'left' ? 86 : 194;
    const cx2 = side === 'left' ? 196 : 84;
    return `
      <svg viewBox="0 0 280 260" class="curtain-flower-svg" aria-hidden="true">
        <g class="curtain-flower-spin">
          ${buildLotusFlower(cx, 172, 1.25, { outer: '#E91E63', mid: '#FFB300', inner: '#FFF176', core: '#4A148C', leaf: '#26C6DA' })}
        </g>
        <g class="curtain-flower-sway">
          ${buildLotusFlower(cx2, 218, 0.72, { outer: '#FF7043', mid: '#FFE082', inner: '#FFFDE7', core: '#8E24AA', leaf: '#4DD0E1' })}
        </g>
      </svg>
    `;
  }

  // Ikon Bunga Mekar untuk Setiap Baris FAQ
  function getFaqFlowerSVG(color = '#E54B86') {
    return `
      <svg viewBox="0 0 40 40" width="28" height="28" class="faq-flower-ico" aria-hidden="true">
        <g transform="translate(20,20)" fill="${color}">
          <ellipse cx="0" cy="-10" rx="4.2" ry="7.6" transform="rotate(0)"/>
          <ellipse cx="0" cy="-10" rx="4.2" ry="7.6" transform="rotate(45)"/>
          <ellipse cx="0" cy="-10" rx="4.2" ry="7.6" transform="rotate(90)"/>
          <ellipse cx="0" cy="-10" rx="4.2" ry="7.6" transform="rotate(135)"/>
          <ellipse cx="0" cy="-10" rx="4.2" ry="7.6" transform="rotate(180)"/>
          <ellipse cx="0" cy="-10" rx="4.2" ry="7.6" transform="rotate(225)"/>
          <ellipse cx="0" cy="-10" rx="4.2" ry="7.6" transform="rotate(270)"/>
          <ellipse cx="0" cy="-10" rx="4.2" ry="7.6" transform="rotate(315)"/>
          <circle r="6" fill="#FFE082" stroke="#FFFFFF" stroke-width="1.8"/>
          <circle r="2.6" fill="#4E2C96"/>
        </g>
      </svg>
    `;
  }

  // Bola Sepak Detail untuk Tendangan ke Depan (Kamera)
  function getSoccerBallSVG(size = 96) {
    return `
      <svg viewBox="0 0 100 100" width="${size}" height="${size}" class="soccer-ball-svg" aria-hidden="true">
        <defs>
          <radialGradient id="sbSphere" cx="34%" cy="30%" r="68%">
            <stop offset="0%" stop-color="#FFFFFF"/>
            <stop offset="68%" stop-color="#ECEFF6"/>
            <stop offset="100%" stop-color="#B9C3D8"/>
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="46" fill="url(#sbSphere)" stroke="#23194A" stroke-width="4.2"/>
        <!-- Pentagon Tengah -->
        <polygon points="50,33 65,44 59,62 41,62 35,44" fill="#23194A"/>
        <!-- Garis Jahitan & Panel Sisi -->
        <g stroke="#23194A" stroke-width="2.8" fill="none">
          <line x1="50" y1="33" x2="50" y2="14"/>
          <line x1="65" y1="44" x2="83" y2="38"/>
          <line x1="59" y1="62" x2="72" y2="80"/>
          <line x1="41" y1="62" x2="28" y2="80"/>
          <line x1="35" y1="44" x2="17" y2="38"/>
        </g>
        <polygon points="50,4 61,15 50,18 39,15" fill="#23194A"/>
        <polygon points="94,35 83,38 80,50 92,55" fill="#23194A"/>
        <polygon points="6,35 17,38 20,50 8,55" fill="#23194A"/>
        <polygon points="78,86 72,80 61,85 65,93" fill="#23194A"/>
        <polygon points="22,86 28,80 39,85 35,93" fill="#23194A"/>
        <!-- Kilau 3D -->
        <ellipse cx="36" cy="28" rx="12" ry="7" transform="rotate(-25 36 28)" fill="#FFFFFF" opacity="0.68"/>
      </svg>
    `;
  }

  // Latar Belakang Panggung Transparan & Menyatu Halus (Tanpa Garis Potong Kaku!)
  function getScenicBackdropSVG() {
    return `
      <svg class="scenic-svg" viewBox="0 0 1440 760" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <radialGradient id="heroWarmSun" cx="50%" cy="18%" r="60%">
            <stop offset="0%" stop-color="#FFE49E" stop-opacity="0.58"/>
            <stop offset="55%" stop-color="#FFD1DC" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#FFFDF8" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="softRibbonGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#E54B86" stop-opacity="0.16"/>
            <stop offset="50%" stop-color="#FFB74D" stop-opacity="0.24"/>
            <stop offset="100%" stop-color="#7E57C2" stop-opacity="0.16"/>
          </linearGradient>
        </defs>

        <rect width="1440" height="760" fill="url(#heroWarmSun)"/>

        <!-- Awan Sutra Lembut -->
        <g fill="#FFFFFF" opacity="0.72" class="cloud-drift-1">
          <path d="M-40 160 Q45 96 135 126 Q195 72 285 112 Q348 98 395 160 Z"/>
          <path d="M920 138 Q985 78 1075 106 Q1135 55 1230 96 Q1300 84 1355 142 Z"/>
        </g>
        <g fill="#FFF7FB" opacity="0.65" class="cloud-drift-2">
          <path d="M430 112 Q480 68 552 90 Q602 58 668 92 Q718 84 748 118 Z"/>
        </g>

        <!-- Gelombang Pita Karnaval Halus Melayang -->
        <path d="M-30 565 Q360 485 720 555 T1470 515 L1470 590 Q1080 645 720 585 T-30 620 Z" fill="url(#softRibbonGrad)"/>

        <!-- Gugusan Bunga Dekoratif Kiri & Kanan Panggung -->
        <g class="floral-bloom-1" opacity="0.55">
          ${buildLotusFlower(95, 560, 1.05, { outer: '#E85A8E', mid: '#FFBE5C', inner: '#FFF3B0', core: '#5B35A6', leaf: '#2EC4B6' })}
          ${buildLotusFlower(210, 625, 0.62, { outer: '#F79256', mid: '#FFE082', inner: '#FFF9D6', core: '#7E57C2', leaf: '#4DD0C3' })}
        </g>
        <g class="floral-bloom-2" opacity="0.55">
          ${buildLotusFlower(1345, 550, 1.08, { outer: '#8E63D4', mid: '#F26B9A', inner: '#FFF2A8', core: '#F59E0B', leaf: '#2EC4B6' })}
          ${buildLotusFlower(1230, 622, 0.64, { outer: '#E85A8E', mid: '#FFD166', inner: '#FFF9D6', core: '#4E2C96', leaf: '#4DD0C3' })}
        </g>

        <!-- Sparkles Lembut -->
        <g class="fireflies-group">
          <circle cx="290" cy="240" r="5" fill="#F26B9A" class="firefly ff-1"/>
          <circle cx="620" cy="180" r="4.5" fill="#FFB74D" class="firefly ff-2"/>
          <circle cx="1120" cy="230" r="5" fill="#7E57C2" class="firefly ff-3"/>
          <circle cx="1265" cy="390" r="5.5" fill="#2EC4B6" class="firefly ff-1"/>
          <circle cx="185" cy="410" r="5" fill="#FFB74D" class="firefly ff-2"/>
        </g>
      </svg>
    `;
  }

  // MASKOT RESMI RICCO — Burung Macaw Penuh Warna dengan Sayap Bergerak Atas-Bawah, Jersey OLIMIPADE, & Bola Interaktif!
  function getMascotRiccoSVG(options = {}) {
    const withBall = Boolean(options.withBall);
    const withHalo = Boolean(options.withHalo);
    const uid = options.uid || 'r1';

    return `
      <svg viewBox="0 0 420 410" class="mascot-svg ricco-svg${withBall ? ' has-ball' : ''}" role="img" aria-label="Maskot RICCO Burung Macaw OLIMIPADE 2027">
        <defs>
          <radialGradient id="riccoHalo_${uid}" cx="50%" cy="46%" r="50%">
            <stop offset="0%" stop-color="#FFFDF8"/>
            <stop offset="62%" stop-color="#F6E9FF"/>
            <stop offset="100%" stop-color="#FFE7C7"/>
          </radialGradient>
          <linearGradient id="riccoRed_${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FF5252"/>
            <stop offset="60%" stop-color="#E53935"/>
            <stop offset="100%" stop-color="#C62828"/>
          </linearGradient>
          <linearGradient id="riccoGold_${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FFE066"/>
            <stop offset="100%" stop-color="#F5A623"/>
          </linearGradient>
          <linearGradient id="riccoBlue_${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#29B6F6"/>
            <stop offset="55%" stop-color="#1976D2"/>
            <stop offset="100%" stop-color="#0D47A1"/>
          </linearGradient>
          <linearGradient id="riccoRainbow_${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#FF3D5A"/>
            <stop offset="30%" stop-color="#FFC400"/>
            <stop offset="58%" stop-color="#00E676"/>
            <stop offset="80%" stop-color="#2979FF"/>
            <stop offset="100%" stop-color="#9C27B0"/>
          </linearGradient>
          <clipPath id="riccoJerseyClip_${uid}">
            <path d="M162 200 Q210 184 258 200 L268 300 Q210 322 152 300 Z"/>
          </clipPath>
        </defs>

        ${withHalo ? `
          <circle cx="210" cy="198" r="176" fill="url(#riccoHalo_${uid})" stroke="#5E35B1" stroke-width="5"/>
          <circle cx="210" cy="198" r="163" fill="none" stroke="#F5A623" stroke-width="2.5" stroke-dasharray="9 7" class="mascot-orbit-ring"/>
        ` : `
          <ellipse cx="210" cy="368" rx="92" ry="15" fill="#4E2C96" opacity="0.18" class="ricco-ground-shadow"/>
        `}

        <!-- Grup Badan Utama Ricco (Memantul saat Dribble & Menendang!) -->
        <g class="ricco-body-group">
          <!-- Ekor Bulu Macaw Warna-Warni (Kiri Bawah) -->
          <g class="ricco-tail-group">
            <path d="M158 286 C118 296 86 284 62 268 C88 262 120 264 156 272 Z" fill="url(#riccoBlue_${uid})" stroke="#1E1838" stroke-width="3.2" stroke-linejoin="round"/>
            <path d="M160 295 C120 314 92 314 70 302 C96 292 126 286 160 284 Z" fill="url(#riccoRed_${uid})" stroke="#1E1838" stroke-width="3.2" stroke-linejoin="round"/>
            <path d="M164 302 C132 326 106 332 88 324 C112 312 136 302 164 294 Z" fill="url(#riccoGold_${uid})" stroke="#1E1838" stroke-width="3" stroke-linejoin="round"/>
          </g>

          <!-- SAYAP KIRI RICCO (Merah -> Kuning Emas -> Biru Kobalt, Bergerak Atas-Bawah!) -->
          <g class="ricco-wing-left">
            <!-- Lapisan Bulu Biru Luar -->
            <path d="M158 214 C118 192 78 158 34 114 C44 140 56 154 74 166 C52 160 40 156 28 148 C44 176 64 188 86 196 C62 194 46 192 36 188 C58 212 82 222 106 226 C82 228 66 228 54 226 C78 246 108 250 148 242 Z" fill="url(#riccoBlue_${uid})" stroke="#1E1838" stroke-width="3.6" stroke-linejoin="round"/>
            <!-- Lapisan Bulu Kuning Emas Tengah -->
            <path d="M162 214 C132 198 104 178 78 152 C84 172 96 184 112 194 C94 190 82 188 74 184 C88 204 106 214 126 220 C108 222 96 222 88 220 C106 236 130 238 156 234 Z" fill="url(#riccoGold_${uid})" stroke="#1E1838" stroke-width="3.2" stroke-linejoin="round"/>
            <!-- Lapisan Bulu Merah Dalam -->
            <path d="M166 210 C146 198 126 188 108 176 C114 192 124 202 136 208 C120 208 112 208 106 206 C118 222 136 228 160 228 Z" fill="url(#riccoRed_${uid})" stroke="#1E1838" stroke-width="3" stroke-linejoin="round"/>
          </g>

          <!-- SAYAP KANAN RICCO (Merah -> Kuning Emas -> Biru Kobalt, Bergerak Atas-Bawah!) -->
          <g class="ricco-wing-right">
            <!-- Lapisan Bulu Biru Luar -->
            <path d="M262 214 C302 192 342 158 386 114 C376 140 364 154 346 166 C368 160 380 156 392 148 C376 176 356 188 334 196 C358 194 374 192 384 188 C362 212 338 222 314 226 C338 228 354 228 366 226 C342 246 312 250 272 242 Z" fill="url(#riccoBlue_${uid})" stroke="#1E1838" stroke-width="3.6" stroke-linejoin="round"/>
            <!-- Lapisan Bulu Kuning Emas Tengah -->
            <path d="M258 214 C288 198 316 178 342 152 C336 172 324 184 308 194 C326 190 338 188 346 184 C332 204 314 214 294 220 C312 222 324 222 332 220 C314 236 290 238 264 234 Z" fill="url(#riccoGold_${uid})" stroke="#1E1838" stroke-width="3.2" stroke-linejoin="round"/>
            <!-- Lapisan Bulu Merah Dalam -->
            <path d="M254 210 C274 198 294 188 312 176 C306 192 296 202 284 208 C300 208 308 208 314 206 C302 222 284 228 260 228 Z" fill="url(#riccoRed_${uid})" stroke="#1E1838" stroke-width="3" stroke-linejoin="round"/>
          </g>

          <!-- Bulu Paha Merah + Kaki Kuning Ricco (Kiri & Kanan Terpisah untuk Dribble & Tendangan!) -->
          <g class="ricco-leg-left">
            <path d="M168 298 Q178 320 192 316 Q188 302 184 296 Z" fill="url(#riccoRed_${uid})" stroke="#1E1838" stroke-width="3"/>
            <path d="M180 314 L176 342 L156 348 L174 352 L166 360 L182 354 L196 358 L188 346 L188 316 Z" fill="url(#riccoGold_${uid})" stroke="#1E1838" stroke-width="3.2" stroke-linejoin="round"/>
          </g>
          <g class="ricco-leg-right">
            <path d="M252 298 Q242 320 228 316 Q232 302 236 296 Z" fill="url(#riccoRed_${uid})" stroke="#1E1838" stroke-width="3"/>
            <path d="M238 314 L242 342 L262 348 L244 352 L252 360 L236 354 L222 358 L230 346 L230 316 Z" fill="url(#riccoGold_${uid})" stroke="#1E1838" stroke-width="3.2" stroke-linejoin="round"/>
          </g>

          <!-- Jersey Bergaris Hitam-Putih OLIMIPADE (Sesuai Maskot Asli!) -->
          <g clip-path="url(#riccoJerseyClip_${uid})">
            <rect x="148" y="184" width="124" height="140" fill="#FFFFFF"/>
            <rect x="163" y="184" width="16" height="140" fill="#1D2233"/>
            <rect x="193" y="184" width="16" height="140" fill="#1D2233"/>
            <rect x="223" y="184" width="16" height="140" fill="#1D2233"/>
            <rect x="253" y="184" width="16" height="140" fill="#1D2233"/>
            <!-- Pita Putih Bertuliskan OLIMIPADE -->
            <rect x="148" y="246" width="124" height="24" fill="#FFFFFF" stroke="#1D2233" stroke-width="1.8"/>
            <text x="210" y="263" text-anchor="middle" font-family="'Plus Jakarta Sans', sans-serif" font-weight="900" font-size="14.5" letter-spacing="0.8" fill="#1D2233">OLIMIPADE</text>
          </g>
          <!-- Garis Luar & Kerah Jersey -->
          <path d="M162 200 Q210 184 258 200 L268 300 Q210 322 152 300 Z" fill="none" stroke="#1E1838" stroke-width="4.2" stroke-linejoin="round"/>
          <!-- Mini Logo Burung Pelangi di Dada Jersey -->
          <g transform="translate(226, 224) scale(0.24)">
            <path d="M-40 -10 C-15 -35 15 -5 40 20 C15 35 -15 15 -40 -10 Z" fill="url(#riccoRainbow_${uid})"/>
            <path d="M40 -10 C15 -35 -15 -5 -40 20 C-15 35 15 15 40 -10 Z" fill="url(#riccoRainbow_${uid})" opacity="0.88"/>
            <circle cx="0" cy="-22" r="12" fill="#FFE066"/>
          </g>

          <!-- KEPALA MACAW MERAH CERAH + JAMBUL MELENGKUNG KHAS RICCO -->
          <g class="ricco-head-group">
            <!-- Jambul Melengkung Atas -->
            <path d="M196 86 C174 56 196 34 214 58 C222 30 250 38 238 72 C252 60 264 74 246 92 Z" fill="url(#riccoRed_${uid})" stroke="#1E1838" stroke-width="4" stroke-linejoin="round"/>
            <!-- Bentuk Kepala Merah -->
            <ellipse cx="210" cy="140" rx="56" ry="54" fill="url(#riccoRed_${uid})" stroke="#1E1838" stroke-width="4.2"/>
            <!-- Bulu Leher Samping Merah -->
            <path d="M156 146 Q142 158 156 168 Q146 178 164 184" fill="url(#riccoRed_${uid})" stroke="#1E1838" stroke-width="3.6" stroke-linecap="round"/>
            <path d="M264 146 Q278 158 264 168 Q274 178 256 184" fill="url(#riccoRed_${uid})" stroke="#1E1838" stroke-width="3.6" stroke-linecap="round"/>

            <!-- Area Wajah & Pipi Putih Khas Burung Macaw -->
            <path d="M164 134 C164 106 192 98 210 112 C228 98 256 106 256 134 C258 166 238 190 210 198 C182 190 162 166 164 134 Z" fill="#FFFFFF" stroke="#1E1838" stroke-width="3.6" stroke-linejoin="round"/>
            <!-- Bulu Pipi Bawah Putih -->
            <path d="M172 172 L166 184 L182 182 L184 194 L198 188 M248 172 L254 184 L238 182 L236 194 L222 188" fill="#FFFFFF" stroke="#1E1838" stroke-width="2.8" stroke-linejoin="round"/>

            <!-- Mata Besar Ceria & Berbinar -->
            <ellipse cx="188" cy="136" rx="13" ry="17" fill="#FFFFFF" stroke="#1E1838" stroke-width="3.2"/>
            <ellipse cx="192" cy="138" rx="7.5" ry="10.5" fill="#1B2138"/>
            <circle cx="189" cy="133" r="3.4" fill="#FFFFFF"/>
            <circle cx="195" cy="143" r="1.6" fill="#64FFDA"/>

            <ellipse cx="232" cy="136" rx="13" ry="17" fill="#FFFFFF" stroke="#1E1838" stroke-width="3.2"/>
            <ellipse cx="228" cy="138" rx="7.5" ry="10.5" fill="#1B2138"/>
            <circle cx="225" cy="133" r="3.4" fill="#FFFFFF"/>
            <circle cx="231" cy="143" r="1.6" fill="#64FFDA"/>

            <!-- Paruh Macaw Tersenyum Lebar -->
            <path d="M196 154 C204 142 224 142 232 156 C236 168 228 184 218 192 C214 180 206 176 196 174 C192 168 192 160 196 154 Z" fill="#374357" stroke="#1E1838" stroke-width="3.6" stroke-linejoin="round"/>
            <!-- Bagian Mulut Terbuka Bahagia -->
            <path d="M198 168 Q210 186 222 174 Q212 194 198 184 Z" fill="#1A2233" stroke="#1E1838" stroke-width="2.6"/>
            <path d="M203 180 Q210 185 217 180" fill="none" stroke="#FF7B93" stroke-width="3" stroke-linecap="round"/>
            <path d="M204 152 Q216 148 224 158" fill="none" stroke="#6B7C96" stroke-width="2.2" stroke-linecap="round"/>
          </g>
        </g>

        ${withBall ? `
          <!-- Bola Sepak di Kaki Ricco (Siap Dribble 5 Detik & Ditendang ke Depan!) -->
          <g class="ricco-ball-wrap" id="ricco-hero-ball-wrap">
            <ellipse cx="272" cy="378" rx="28" ry="7" fill="#2B1F59" opacity="0.24" class="ricco-ball-shadow"/>
            <g class="ricco-ball-spinner" transform="translate(272, 344)">
              <circle r="30" fill="#FFFFFF" stroke="#1E1838" stroke-width="3.6"/>
              <polygon points="0,-11 10,-3 6,9 -6,9 -10,-3" fill="#1E1838"/>
              <g stroke="#1E1838" stroke-width="2.2" fill="none">
                <line x1="0" y1="-11" x2="0" y2="-23"/>
                <line x1="10" y1="-3" x2="22" y2="-7"/>
                <line x1="6" y1="9" x2="14" y2="21"/>
                <line x1="-6" y1="9" x2="-14" y2="21"/>
                <line x1="-10" y1="-3" x2="-22" y2="-7"/>
              </g>
              <polygon points="0,-30 7,-23 -7,-23" fill="#1E1838"/>
              <polygon points="29,-6 22,-7 20,3 28,6" fill="#1E1838"/>
              <polygon points="-29,-6 -22,-7 -20,3 -28,6" fill="#1E1838"/>
              <ellipse cx="-10" cy="-14" rx="7" ry="4" transform="rotate(-24 -10 -14)" fill="#FFFFFF" opacity="0.72"/>
            </g>
          </g>
        ` : ''}

        <!-- Sparkles Ceria -->
        <g fill="#FFD166" stroke="#5E35B1" stroke-width="1" class="sparkle-twinkle">
          <path d="M56 76 L60 86 L70 90 L60 94 L56 104 L52 94 L42 90 L52 86 Z"/>
          <path d="M366 72 L369 79 L376 82 L369 85 L366 92 L363 85 L356 82 L363 79 Z"/>
        </g>
      </svg>
    `;
  }

  // Alias kompatibilitas
  function getMascotArunaSVG() {
    return getMascotRiccoSVG({ withBall: false, withHalo: true, uid: 'about' });
  }

  function getSportIconSVG(type, color) {
    const c = color || '#D83B74';
    switch (type) {
      case 'basketball':
        return `<svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true"><rect x="20" y="14" width="80" height="44" rx="6" fill="none" stroke="${c}" stroke-width="4.5"/><rect x="42" y="32" width="36" height="22" rx="3" fill="none" stroke="${c}" stroke-width="3.5"/><path d="M40 58 L46 86 L74 86 L80 58" fill="none" stroke="${c}" stroke-width="3.2" stroke-dasharray="5 3"/><line x1="36" y1="58" x2="84" y2="58" stroke="${c}" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="84" r="24" fill="#FFF9F0" stroke="${c}" stroke-width="4.5"/><path d="M36 84 H84 M60 60 V108 M43 67 Q58 84 43 101 M77 67 Q62 84 77 101" fill="none" stroke="${c}" stroke-width="3"/></svg>`;
      case 'basketball-women':
        return `<svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true"><path d="M36 38 L44 20 L60 32 L76 20 L84 38 Z" fill="${c}" opacity="0.2" stroke="${c}" stroke-width="4" stroke-linejoin="round"/><circle cx="44" cy="18" r="3.5" fill="${c}"/><circle cx="60" cy="14" r="4" fill="${c}"/><circle cx="76" cy="18" r="3.5" fill="${c}"/><circle cx="60" cy="76" r="28" fill="#FFF9F0" stroke="${c}" stroke-width="4.8"/><path d="M32 76 H88 M60 48 V104 M40 57 Q58 76 40 95 M80 57 Q62 76 80 95" fill="none" stroke="${c}" stroke-width="3.2"/><path d="M22 64 Q14 76 22 88 M98 64 Q106 76 98 88" fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"/></svg>`;
      case 'futsal':
        return `<svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true"><path d="M18 48 L28 24 H92 L102 48" fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round"/><path d="M32 24 L36 48 M50 24 V48 M70 24 V48 M88 24 L84 48 M24 36 H96" stroke="${c}" stroke-width="2.2" opacity="0.55"/><circle cx="60" cy="74" r="28" fill="#FFF9F0" stroke="${c}" stroke-width="4.8"/><polygon points="60,59 72,68 67,82 53,82 48,68" fill="${c}"/><path d="M60 59 V46 M72 68 L85 62 M67 82 L76 95 M53 82 L44 95 M48 68 L35 62" stroke="${c}" stroke-width="3.2"/><path d="M18 76 H26 M14 86 H25" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/></svg>`;
      case 'volleyball':
        return `<svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true"><path d="M14 96 H106 M22 76 V104 M98 76 V104 M22 80 H98 M22 90 H98" stroke="${c}" stroke-width="3.2" stroke-linecap="round" opacity="0.7"/><circle cx="60" cy="52" r="30" fill="#FFF9F0" stroke="${c}" stroke-width="4.8"/><path d="M35 36 Q60 52 85 36" fill="none" stroke="${c}" stroke-width="3.4"/><path d="M31 56 Q60 44 74 78" fill="none" stroke="${c}" stroke-width="3.4"/><path d="M89 56 Q60 44 46 78" fill="none" stroke="${c}" stroke-width="3.4"/><path d="M60 22 Q54 44 60 54" fill="none" stroke="${c}" stroke-width="3.4"/><path d="M22 30 L30 22 M98 30 L90 22" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/></svg>`;
      case 'badminton':
        return `<svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true"><g stroke="${c}" stroke-width="3.8" fill="none" stroke-linecap="round"><ellipse cx="42" cy="44" rx="18" ry="24" transform="rotate(-38 42 44)"/><line x1="56" y1="62" x2="92" y2="100" stroke-width="5"/><ellipse cx="78" cy="44" rx="18" ry="24" transform="rotate(38 78 44)"/><line x1="64" y1="62" x2="28" y2="100" stroke-width="5"/></g><path d="M60 66 L48 92 L72 92 Z" fill="#FFF9F0" stroke="${c}" stroke-width="3.5" stroke-linejoin="round"/><path d="M60 66 V92 M54 78 L66 78" stroke="${c}" stroke-width="2.2"/><circle cx="60" cy="96" r="7" fill="${c}"/></svg>`;
      case 'gamepad':
        return `<svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true"><path d="M28 48 C18 48 14 66 18 82 C21 94 31 96 38 86 L46 76 H74 L82 86 C89 96 99 94 102 82 C106 66 102 48 92 48 H28 Z" fill="#FFF9F0" stroke="${c}" stroke-width="4.5" stroke-linejoin="round"/><path d="M36 58 V72 M29 65 H43" stroke="${c}" stroke-width="4.2" stroke-linecap="round"/><circle cx="80" cy="59" r="3.6" fill="${c}"/><circle cx="88" cy="66" r="3.6" fill="${c}"/><circle cx="72" cy="66" r="3.6" fill="${c}"/><circle cx="80" cy="73" r="3.6" fill="${c}"/><circle cx="60" cy="30" r="12" fill="none" stroke="${c}" stroke-width="3.5"/><polygon points="60,23 65,28 63,34 57,34 55,28" fill="${c}"/><path d="M60 42 V48" stroke="${c}" stroke-width="3.5"/></svg>`;
      case 'esports':
      default:
        return `<svg viewBox="0 0 120 120" class="card-emblem-svg" aria-hidden="true"><path d="M24 26 L94 96 M24 96 L94 26" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/><path d="M22 86 L34 98 M98 86 L86 98" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/><path d="M60 20 L88 34 V62 C88 82 74 96 60 104 C46 96 32 82 32 62 V34 Z" fill="#FFF9F0" stroke="${c}" stroke-width="4.8" stroke-linejoin="round"/><polygon points="60,36 74,56 60,84 46,56" fill="${c}" opacity="0.22" stroke="${c}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="60" cy="57" r="6" fill="${c}"/></svg>`;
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
      sparkles: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="M19 3v4M21 5h-4"/>',
      help: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9.4a2.9 2.9 0 0 1 5.6 1c0 2-2.8 2.4-2.8 4"/><path d="M12 17.5h.01"/>',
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
    const accent = (prodi && prodi.color) || '#5B37B7';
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

  // Ilustrasi Siluet Stadion Karnaval Bunga di Footer (Menyatu Tanpa Garis Potong!)
  function getFooterStadiumSVG() {
    return `
      <svg class="footer-stadium-svg" viewBox="0 0 1440 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id="ftBgGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFF8F0" stop-opacity="0"/>
            <stop offset="100%" stop-color="#EAD8FF" stop-opacity="0.45"/>
          </linearGradient>
        </defs>
        <rect width="1440" height="190" fill="url(#ftBgGrad)"/>

        <!-- Bunga Karnaval Kiri & Kanan Stadion -->
        <g class="floral-bloom-3" opacity="0.88">
          ${buildLotusFlower(115, 165, 1.0, { outer: '#E54B86', mid: '#FFB74D', inner: '#FFF176', core: '#4E2C96', leaf: '#26B8A8' })}
          ${buildLotusFlower(230, 182, 0.56, { outer: '#F79256', mid: '#FFE082', inner: '#FFF9D6', core: '#7E57C2', leaf: '#4CC6B8' })}
        </g>
        <g class="floral-bloom-4" opacity="0.88">
          ${buildLotusFlower(1325, 165, 1.0, { outer: '#8E63D4', mid: '#F26B9A', inner: '#FFF2A8', core: '#F59E0B', leaf: '#26B8A8' })}
          ${buildLotusFlower(1210, 182, 0.56, { outer: '#E85A8E', mid: '#FFD166', inner: '#FFF9D6', core: '#4E2C96', leaf: '#4CC6B8' })}
        </g>

        <!-- Gawang Olahraga Kiri & Kanan -->
        <g stroke="#5B37B7" stroke-width="3.2" fill="none" opacity="0.65">
          <path d="M312 190 L328 128 L368 136 L362 190"/>
          <path d="M322 148 L366 154 M318 168 L364 172 M340 132 L334 190 M354 134 L348 190" stroke-width="1.3" opacity="0.55"/>
          <path d="M1128 190 L1112 128 L1072 136 L1078 190"/>
          <path d="M1118 148 L1074 154 M1122 168 L1076 172 M1100 132 L1106 190 M1086 134 L1092 190" stroke-width="1.3" opacity="0.55"/>
        </g>

        <!-- Siluet Paviliun Stadion Utama FMIPA -->
        <g>
          <g class="footer-flag-sway">
            <line x1="572" y1="68" x2="572" y2="116" stroke="#361C73" stroke-width="2.6"/>
            <polygon points="572,70 600,78 572,86" fill="#E54B86"/>
            <line x1="868" y1="68" x2="868" y2="116" stroke="#361C73" stroke-width="2.6"/>
            <polygon points="868,70 896,78 868,86" fill="#FFB74D"/>
          </g>
          <polygon points="615,80 825,80 805,62 635,62" fill="#5B37B7"/>
          <polygon points="585,104 855,104 838,84 602,84" fill="#774FD4"/>
          <rect x="612" y="104" width="216" height="18" fill="#412485"/>
          <g fill="#FFE082" opacity="0.92">
            <rect x="630" y="108" width="24" height="9" rx="1.5"/>
            <rect x="664" y="108" width="24" height="9" rx="1.5"/>
            <rect x="698" y="108" width="44" height="9" rx="1.5" fill="#4DD0C3"/>
            <rect x="752" y="108" width="24" height="9" rx="1.5"/>
            <rect x="786" y="108" width="24" height="9" rx="1.5"/>
          </g>
          <rect x="466" y="122" width="508" height="24" fill="#5F3AB8"/>
          <rect x="406" y="146" width="628" height="44" fill="#3C1F7E"/>
          <rect x="680" y="140" width="80" height="50" fill="#2A145D"/>
          <g fill="#B388FF" opacity="0.58">
            <rect x="688" y="150" width="64" height="5" rx="1"/>
            <rect x="684" y="160" width="72" height="5" rx="1"/>
            <rect x="680" y="170" width="80" height="5" rx="1"/>
          </g>
          <circle cx="720" cy="179" r="6" fill="#FFFDF8" stroke="#2A145D" stroke-width="1.6"/>
          <circle cx="720" cy="179" r="2.4" fill="#E54B86"/>
        </g>

        <rect x="0" y="185" width="1440" height="7" fill="#32186A"/>
      </svg>
    `;
  }

  return {
    getLogoSVG,
    getFloralAmbientSVG,
    getCurtainFlowerSVG,
    getFaqFlowerSVG,
    getSoccerBallSVG,
    getScenicBackdropSVG,
    getMascotRiccoSVG,
    getMascotArunaSVG,
    getSportIconSVG,
    getFooterStadiumSVG,
    icon,
    suitIcon,
    medalBadge,
    prodiLogoBadge,
  };
})();
