/* ============================================================================
 * KONFIGURASI PUSAT OLIMIPADE 2027 — FMIPA (V4: FULL CMS PANITIA + AUTO SYNC)
 * ----------------------------------------------------------------------------
 * - 6 Prodi FMIPA: Biologi, Fisika, Ilmu Lingkungan, Kimia, Matematika, Statistika
 * - Bobot Poin: Juara 1 (Emas) = 5 poin • Juara 2 (Perak) = 3 poin • Juara 3 (Perunggu) = 2 poin
 * - Jika belum ada medali -> urut otomatis ABJAD (A-Z) dan tidak pernah kosong!
 * - Semua pengaturan (Opening, Closing, Buka/Tutup Daftar, Link Guidebook & Daftar,
 *   Peraturan, Jadwal, Hari, Bagan, Spin Time, & Berita) dikelola penuh di panitia.html
 *   dan otomatis live ke Web Publish melalui Firebase Realtime Database!
 * ============================================================================ */

window.OLIMPIADE_DATA = (function () {
  const ADMIN_CONFIG = {
    pin: 'OLIMPIADE2027',
    cloudSyncUrl: 'https://olimipade-2027-default-rtdb.asia-southeast1.firebasedatabase.app/liveState.json',
    hint: 'Hubungi Koordinator IT / Acara untuk PIN Panitia',
  };

  const MEDAL_POINTS = {
    gold: 5,
    silver: 3,
    bronze: 2,
  };

  const SHARED_STORAGE_KEY = 'olimpiade_2027_fmipa_cms_v4';

  // Pengaturan dinamis yang bisa diubah sewaktu-waktu dari Web Panitia (Tab Event & Link)
  const INITIAL_SETTINGS = {
    welcomeHeading: 'WELCOME OLIMIPADE 2027',
    facultySubtitle: 'Kompetisi Olahraga Fakultas Matematika dan Ilmu Pengetahuan Alam',
    eventName: 'OLIMIPADE 2027',
    shortName: 'OLIMIPADE',
    themeTitle: 'Menaklukkan Cakrawala Kemenangan',
    themeSubtitle:
      'Ajang olahraga dan e-sports bergengsi antar Program Studi FMIPA dalam 7 cabang lomba penuh sportivitas, solidaritas, dan kebanggaan prodi.',
    // Tanggal Opening & Closing Ceremony (mengatur 3 fase otomatis di Page 1!)
    openingDate: '2027-02-15T08:00:00+07:00',
    closingDate: '2027-02-22T17:00:00+07:00',
    // Interval Pendaftaran (tombol "Daftar" di atas hanya muncul saat waktu sekarang di antara 2 tanggal ini!)
    regOpenDate: '2026-12-20T00:00:00+07:00',
    regCloseDate: '2027-02-05T23:59:59+07:00',
    // Durasi putaran roda TM (dalam detik)
    spinTimeSec: 5,
    // Link global (opsional — jika per cabang kosong, memakai link utama ini; output Google Form -> Spreadsheet Panitia)
    globalRegisterUrl: '',
    globalGuidebookUrl: '',
    // Kontak, multi-lokasi, multi-CP, dan footer medsos
    location: 'GOR FMIPA Nusantara',
    venues: [
      { id: 'v-gor-a', name: 'GOR Utama — Lapangan Basket A', mapsUrl: '' },
      { id: 'v-gor-b', name: 'GOR Utama — Lapangan Basket B', mapsUrl: '' },
      { id: 'v-futsal', name: 'Arena Indoor Futsal Center', mapsUrl: '' },
      { id: 'v-voli', name: 'GOR Utama — Lapangan Voli Indoor', mapsUrl: '' },
      { id: 'v-bdmn', name: 'Hall Bulutangkis Cendrawasih', mapsUrl: '' },
      { id: 'v-audit-a', name: 'Auditorium Digital — Console Stage A', mapsUrl: '' },
      { id: 'v-audit-ml', name: 'Auditorium Digital — Main Stage MLBB', mapsUrl: '' },
    ],
    contacts: [
      { name: 'Sekretariat OLIMIPADE', role: 'Info Umum', phone: '0812-3456-7890' },
      { name: 'Koordinator Lomba', role: 'Teknis Pertandingan', phone: '0813-9876-5432' },
    ],
    contactEmail: 'panitia@olimipadefmipa.id',
    contactWhatsapp: '6281234567890',
    contactWhatsappDisplay: '+62 812-3456-7890',
    instagram: '@olimipade.fmipa',
    footerOrgName: 'OLIMIPADE FMIPA',
    footerAddress: 'Fakultas Matematika dan Ilmu Pengetahuan Alam\nGedung Sekretariat Bersama Mahasiswa FMIPA',
    footerCopyright: '© 2027 OLIMIPADE FMIPA. All rights reserved.',
    socials: {
      instagram: 'https://instagram.com/',
      youtube: '',
      twitter: '',
      tiktok: '',
      whatsapp: 'https://wa.me/6281234567890',
    },
    newsCategories: ['Pengumuman', 'Match Report', 'Technical Meeting', 'Highlight'],
  };

  // Sponsor Awal (bisa upload/hapus di Web Panitia Tab Event & Link / Sponsor)
  const INITIAL_SPONSORS = [];

  const EVENT_STATIC = {
    about: {
      heading: 'Apa Itu OLIMIPADE FMIPA?',
      lead: 'Kompetisi olahraga dan e-sports antar Program Studi Fakultas Matematika dan Ilmu Pengetahuan Alam.',
      paragraphs: [
        'OLIMIPADE 2027 adalah ajang kompetisi tahunan yang mempertemukan seluruh Program Studi di lingkungan Fakultas Matematika dan Ilmu Pengetahuan Alam (Biologi, Fisika, Ilmu Lingkungan, Kimia, Matematika, dan Statistika).',
        'Sebanyak 7 cabang lomba — Basket Putra, Basket Putri, Futsal, Voli, Badminton, PES, dan Mobile Legends — dipertandingkan dalam format sistem gugur 6 tim ditambah Perebutan Juara 3. Perolehan Emas (5 poin), Perak (3 poin), dan Perunggu (2 poin) diakumulasi untuk menentukan Juara Umum Prodi FMIPA.',
      ],
      pillars: [
        {
          icon: 'flame',
          title: 'Excellence',
          subtitle: 'Mental Juara',
          desc: 'Menampilkan performa terbaik, strategi cerdas, dan daya juang hingga detik terakhir di 7 arena.',
        },
        {
          icon: 'shield',
          title: 'Fair Play',
          subtitle: 'Sportivitas Mutlak',
          desc: 'Menghormati aturan, keputusan wasit, dan lawan bertanding demi kemenangan yang bermartabat.',
        },
        {
          icon: 'sparkles',
          title: 'Solidarity FMIPA',
          subtitle: 'Satu Keluarga Besar',
          desc: 'Mempererat kebersamaan seluruh prodi, atlet, gamer, dan suporter FMIPA dalam atmosfer meriah.',
        },
      ],
    },

    mascot: {
      name: 'RICCO',
      epithet: 'Burung Macaw Penuh Warna — Simbol Kekayaan Talenta FMIPA',
      customImage: '',
      originTitle: 'Filosofi Maskot RICCO',
      originStory:
        'Nama "Ricco" berasal dari bahasa Italia yang memiliki arti "kaya". Nama Ricco merepresentasikan "kekayaan" talenta, kreativitas, dan potensi besar yang dimiliki oleh setiap mahasiswa FMIPA. Seperti burung Macaw yang cerdas dan penuh warna, ia menyatukan berbagai talenta dalam OLIMIPADE untuk menunjukkan bahwa kekayaan sesungguhnya adalah sinergi antara kecerdasan dan tekad yang kuat.\n\nJersey OLIMIPADE yang dikenakannya merupakan lambang sportivitas dan perjuangan atlet, mendorong setiap tim di OLIMIPADE untuk memaksimalkan "kekayaan" potensi diri. Kemenangan dan kejayaan akan selalu menjadi milik mereka yang berani berkompetisi.',
      traits: [
        {
          color: '#E53935',
          label: 'Bulu Macaw Penuh Warna',
          desc: 'Merah, kuning emas, dan biru cerah melambangkan keberagaman 6 prodi dan kekayaan talenta mahasiswa FMIPA.',
        },
        {
          color: '#2B1F59',
          label: 'Jersey Garis OLIMIPADE',
          desc: 'Lambang sportivitas, ketangguhan, dan semangat perjuangan atlet yang menjunjung tinggi fair play.',
        },
        {
          color: '#1DB8A8',
          label: 'Sayap & Semangat Juara',
          desc: 'Keberanian berkompetisi, kecerdasan strategi, dan tekad kuat melesat menuju puncak kejayaan.',
        },
      ],
    },

    themeOrigin: {
      title: 'Asal-Usul Tema: Harmoni Bunga & Karnaval Talenta',
      story:
        'Visual OLIMIPADE 2027 memadukan kemegahan karnaval penuh warna dengan mekarnya kelopak bunga yang harmonis. Setiap kelopak bunga melambangkan pertumbuhan potensi atlet dari 6 Program Studi FMIPA, sementara logo burung pelangi tak terhingga menyatukan energi olahraga dan e-sports dalam satu panggung kebanggaan.',
    },

    faqs: [
      {
        id: 'faq-1',
        category: 'Pendaftaran',
        color: 'violet',
        question: 'Bagaimana cara mendaftarkan tim Program Studi di OLIMIPADE 2027?',
        answer: 'Pendaftaran dilakukan oleh perwakilan atau kapten tim setiap Program Studi FMIPA melalui tombol "Daftar" saat masa pendaftaran dibuka. Pastikan seluruh pemain sudah menyiapkan KTM aktif dan memahami syarat skuad di Buku Panduan cabang masing-masing.',
        ctaLabel: 'Lihat Daftar Lomba',
        ctaView: 'lomba',
      },
      {
        id: 'faq-2',
        category: 'Pendaftaran',
        color: 'rose',
        question: 'Kapan pendaftaran dibuka dan apakah ada syarat khusus untuk peserta?',
        answer: 'Rentang tanggal buka dan tutup pendaftaran diatur resmi oleh panitia dan otomatis menampilkan tombol pendaftaran di bagian atas web saat periode aktif. Seluruh peserta wajib merupakan mahasiswa aktif FMIPA dari program studi yang diwakilinya.',
        ctaLabel: 'Buka Guidebook',
        ctaView: 'lomba',
      },
      {
        id: 'faq-3',
        category: 'Pertandingan',
        color: 'gold',
        question: 'Bagaimana sistem pertandingan 6 tim di setiap cabang lomba?',
        answer: 'Ketujuh cabang lomba menggunakan sistem gugur 6 tim: hasil undian Technical Meeting menempatkan 4 tim pada babak Penyisihan 1 & 2 (langsung gugur bila kalah) dan 2 tim mendapat tiket BYE langsung ke Semifinal. Tim yang kalah di Semifinal bertanding memperebutkan Medali Perunggu (Juara 3), sedangkan pemenang Semifinal melaju ke Grand Final.',
        ctaLabel: 'Lihat Bagan 6 Tim',
        ctaView: 'bagan',
      },
      {
        id: 'faq-4',
        category: 'Pertandingan',
        color: 'teal',
        question: 'Apakah skor dan waktu pertandingan bisa dipantau secara langsung (Live)?',
        answer: 'Ya! Saat pertandingan sedang berlangsung, panel Live Skor di halaman Jadwal & Hasil akan menampilkan skor secara real-time, babak/quarter yang berjalan, hitung mundur waktu, hingga pencetak gol Futsal dan MVP pertandingan secara otomatis.',
        ctaLabel: 'Pantau Jadwal & Live',
        ctaView: 'jadwal',
      },
      {
        id: 'faq-5',
        category: 'Aturan & Medali',
        color: 'coral',
        question: 'Bagaimana sistem perhitungan poin Juara Umum Program Studi?',
        answer: 'Setiap cabang lomba menyumbangkan poin ke klasemen Prodi: Juara 1 (Medali Emas) bernilai 5 poin, Juara 2 (Medali Perak) bernilai 3 poin, dan Juara 3 (Medali Perunggu) bernilai 2 poin. Prodi dengan total poin tertinggi saat Closing Ceremony dinobatkan sebagai Juara Umum OLIMIPADE 2027.',
        ctaLabel: 'Lihat Klasemen Medali',
        ctaView: 'medali',
      },
      {
        id: 'faq-6',
        category: 'Aturan & Medali',
        color: 'lavender',
        question: 'Bagaimana jika tim datang terlambat dari jadwal pertandingan?',
        answer: 'Batas toleransi keterlambatan mengikuti peraturan khusus masing-masing cabang lomba (umumnya maksimal 15 menit dari jadwal resmi). Tim yang melewati batas waktu dapat dinyatakan kalah WO sesuai keputusan wasit dan panitia.',
        ctaLabel: 'Baca Peraturan Lomba',
        ctaView: 'lomba',
      },
      {
        id: 'faq-7',
        category: 'Teknis',
        color: 'gold',
        question: 'Di mana lokasi pertandingan berlangsung dan bagaimana cara menuju venue?',
        answer: 'Setiap jadwal pertandingan dan halaman Peraturan Khusus dilengkapi tombol Google Maps langsung menuju lokasi arena atau GOR yang digunakan. Cukup klik tombol lokasi untuk membuka petunjuk arah di ponsel Anda.',
        ctaLabel: 'Cek Lokasi di Jadwal',
        ctaView: 'jadwal',
      },
      {
        id: 'faq-8',
        category: 'Teknis',
        color: 'teal',
        question: 'Siapa yang harus dihubungi jika ada kendala teknis atau pertanyaan lanjutan?',
        answer: 'Anda dapat langsung menghubungi Contact Person masing-masing cabang lomba pada halaman Lomba & Peraturan, atau menghubungi Contact Person utama panitia serta kanal media sosial resmi di bagian footer bawah halaman.',
        ctaLabel: 'Lihat Kabar & Berita',
        ctaView: 'berita',
      },
    ],
  };

  // Logo resmi & nuansa warna tipis khas masing-masing 6 Prodi FMIPA UNS
  const DEFAULT_PRODI_LOGOS = {
    bio: 'assets/logos/biologi.png',
    fis: 'assets/logos/fisika.png',
    iling: 'assets/logos/ilmu-lingkungan.png',
    kim: 'assets/logos/kimia.png',
    math: 'assets/logos/matematika.png',
    stat: 'assets/logos/statistika.png',
  };

  const DEFAULT_PRODI_ACCENTS = {
    bio: '#9E2A2B',
    fis: '#372990',
    iling: '#4EA816',
    kim: '#17804A',
    math: '#0E6BA8',
    stat: '#1248A0',
  };

  // 6 Program Studi FMIPA (terurut abjad A-Z sebagai default)
  const INITIAL_PRODIS = [
    { id: 'bio', code: 'BIO', name: 'Biologi', motto: 'Adaptif, Tangguh, Berjaya', color: '#9E2A2B', logo: 'assets/logos/biologi.png', manualGold: 0, manualSilver: 0, manualBronze: 0 },
    { id: 'fis', code: 'FIS', name: 'Fisika', motto: 'Energi Tanpa Batas', color: '#372990', logo: 'assets/logos/fisika.png', manualGold: 0, manualSilver: 0, manualBronze: 0 },
    { id: 'iling', code: 'ILING', name: 'Ilmu Lingkungan', motto: 'Harmoni & Daya Juang', color: '#4EA816', logo: 'assets/logos/ilmu-lingkungan.png', manualGold: 0, manualSilver: 0, manualBronze: 0 },
    { id: 'kim', code: 'KIM', name: 'Kimia', motto: 'Reaksi Cepat Menuju Puncak', color: '#17804A', logo: 'assets/logos/kimia.png', manualGold: 0, manualSilver: 0, manualBronze: 0 },
    { id: 'math', code: 'MATH', name: 'Matematika', motto: 'Presisi, Logis, Juara', color: '#0E6BA8', logo: 'assets/logos/matematika.png', manualGold: 0, manualSilver: 0, manualBronze: 0 },
    { id: 'stat', code: 'STAT', name: 'Statistika', motto: 'Peluang Menang Maksimal', color: '#1248A0', logo: 'assets/logos/statistika.png', manualGold: 0, manualSilver: 0, manualBronze: 0 },
  ];

  // Konfigurasi Aturan Live Skor per Cabang Lomba (7 Cabor)
  const SPORT_LIVE_RULES = {
    'basket-putra': {
      mode: 'points-quarters',
      periodWord: 'Quarter',
      periodShort: 'Q',
      defaultPeriods: 4,
      minPeriods: 1,
      allowOvertime: true,
      otLabel: 'Overtime',
      otShort: 'OT',
      pointButtons: [3, 2, 1],
      hasTimer: true,
      defaultDurationSec: 600,
      hasScorers: false,
      hasPenalties: false,
      hasMvp: true,
    },
    'basket-putri': {
      mode: 'points-quarters',
      periodWord: 'Quarter',
      periodShort: 'Q',
      defaultPeriods: 4,
      minPeriods: 1,
      allowOvertime: true,
      otLabel: 'Overtime',
      otShort: 'OT',
      pointButtons: [2, 1],
      hasTimer: true,
      defaultDurationSec: 600,
      hasScorers: false,
      hasPenalties: false,
      hasMvp: true,
    },
    futsal: {
      mode: 'futsal',
      periodWord: 'Babak',
      periodShort: 'Babak ',
      defaultPeriods: 2,
      minPeriods: 1,
      allowOvertime: true,
      otLabel: 'Perpanjangan',
      otShort: 'ET ',
      pointButtons: [1],
      hasTimer: true,
      defaultDurationSec: 900,
      hasScorers: true,
      hasPenalties: true,
      hasMvp: true,
    },
    voli: {
      mode: 'sets',
      periodWord: 'Set',
      periodShort: 'Set ',
      defaultPeriods: 3,
      minPeriods: 1,
      allowOvertime: false,
      pointButtons: [1],
      hasTimer: false,
      defaultDurationSec: 0,
      hasScorers: false,
      hasPenalties: false,
      hasMvp: true,
    },
    badminton: {
      mode: 'dual-team-game',
      periodWord: 'Partai',
      periodShort: 'Partai ',
      defaultPeriods: 3,
      minPeriods: 1,
      allowOvertime: false,
      pointButtons: [1],
      hasTimer: false,
      defaultDurationSec: 0,
      hasScorers: false,
      hasPenalties: false,
      hasMvp: false,
    },
    pes: {
      mode: 'legs',
      periodWord: 'Leg',
      periodShort: 'Leg ',
      defaultPeriods: 1,
      minPeriods: 1,
      allowOvertime: false,
      subStages: ['Babak 1', 'Babak 2', 'Extra Time', 'Adu Penalti'],
      pointButtons: [1],
      hasTimer: true,
      defaultDurationSec: 600,
      hasScorers: false,
      hasPenalties: false,
      hasMvp: false,
    },
    'mobile-legends': {
      mode: 'best-of',
      periodWord: 'Game',
      periodShort: 'Game ',
      defaultPeriods: 3,
      minPeriods: 1,
      allowOvertime: false,
      pointButtons: [1],
      hasTimer: false,
      defaultDurationSec: 0,
      hasScorers: false,
      hasPenalties: false,
      hasMvp: false,
    },
  };

  function getSportLiveRule(sportId) {
    return SPORT_LIVE_RULES[sportId] || {
      mode: 'basic',
      periodWord: 'Babak',
      periodShort: 'Babak ',
      defaultPeriods: 2,
      minPeriods: 1,
      allowOvertime: false,
      pointButtons: [1],
      hasTimer: false,
      defaultDurationSec: 0,
      hasScorers: false,
      hasPenalties: false,
      hasMvp: false,
    };
  }

  function createDefaultLiveState(sportId) {
    const rule = getSportLiveRule(sportId);
    const periods = [];
    for (let i = 1; i <= rule.defaultPeriods; i++) {
      periods.push({
        label: `${rule.periodShort}${i}`,
        isOt: false,
        a: 0,
        b: 0,
      });
    }
    return {
      mode: rule.mode,
      periods,
      currentPeriodIdx: 0,
      subStage: Array.isArray(rule.subStages) ? rule.subStages[0] : (rule.mode === 'dual-team-game' ? 'Set 1' : ''),
      // Khusus Badminton (poin game yang sedang main)
      gameScoreA: 0,
      gameScoreB: 0,
      // Khusus Futsal (adu penalti & pencetak gol)
      penaltiesActive: false,
      penA: 0,
      penB: 0,
      scorers: [],
      // Timer sinkron berbasis timestamp (detik)
      timer: {
        durationSec: rule.defaultDurationSec || 0,
        remainingSec: rule.defaultDurationSec || 0,
        running: false,
        startedAt: 0,
        endedSignalAt: 0,
      },
    };
  }

  function ensureLiveState(sch) {
    const base = createDefaultLiveState(sch && sch.sportId);
    const raw = sch && sch.live && typeof sch.live === 'object' ? sch.live : {};
    const periods = Array.isArray(raw.periods) && raw.periods.length > 0
      ? raw.periods.map((p, idx) => ({
          label: String((p && p.label) || `Babak ${idx + 1}`),
          isOt: Boolean(p && p.isOt),
          a: Math.max(0, Number((p && p.a) || 0)),
          b: Math.max(0, Number((p && p.b) || 0)),
        }))
      : base.periods;
    const maxIdx = Math.max(0, periods.length - 1);
    const curIdx = Math.min(maxIdx, Math.max(0, Number(raw.currentPeriodIdx || 0)));
    const rawTimer = raw.timer && typeof raw.timer === 'object' ? raw.timer : {};
    return {
      mode: base.mode,
      periods,
      currentPeriodIdx: curIdx,
      subStage: raw.subStage !== undefined && raw.subStage !== '' ? String(raw.subStage) : base.subStage,
      gameScoreA: Math.max(0, Number(raw.gameScoreA || 0)),
      gameScoreB: Math.max(0, Number(raw.gameScoreB || 0)),
      penaltiesActive: Boolean(raw.penaltiesActive),
      penA: Math.max(0, Number(raw.penA || 0)),
      penB: Math.max(0, Number(raw.penB || 0)),
      scorers: Array.isArray(raw.scorers) ? raw.scorers : [],
      timer: {
        durationSec: rawTimer.durationSec !== undefined ? Math.max(0, Number(rawTimer.durationSec)) : base.timer.durationSec,
        remainingSec: rawTimer.remainingSec !== undefined ? Math.max(0, Number(rawTimer.remainingSec)) : base.timer.remainingSec,
        running: Boolean(rawTimer.running),
        startedAt: Number(rawTimer.startedAt || 0),
        endedSignalAt: Number(rawTimer.endedSignalAt || 0),
      },
    };
  }

  function computeTimerRemaining(timer) {
    if (!timer) return 0;
    const rem = Math.max(0, Number(timer.remainingSec || 0));
    if (!timer.running || !timer.startedAt) return Math.round(rem);
    const elapsed = (Date.now() - Number(timer.startedAt)) / 1000;
    return Math.max(0, Math.ceil(rem - elapsed));
  }

  function formatTimerClock(totalSec) {
    const s = Math.max(0, Math.floor(Number(totalSec || 0)));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function getMatchStageTier(linkedMatchId, roundText) {
    if (linkedMatchId === 'final') return 'grand-final';
    if (linkedMatchId === 'thirdPlace') return 'third-place';
    const r = String(roundText || '').toLowerCase();
    if (/juara\s*3|peringkat\s*3|bronze/.test(r)) return 'third-place';
    if (/grand\s*final/.test(r) || (/\bfinal\b/.test(r) && !/semi/.test(r))) return 'grand-final';
    return 'regular';
  }

  function getProdiLogo(prodi) {
    if (!prodi) return '';
    if (prodi.logo && String(prodi.logo).trim()) return String(prodi.logo).trim();
    if (prodi.id && DEFAULT_PRODI_LOGOS[prodi.id]) return DEFAULT_PRODI_LOGOS[prodi.id];
    const low = String(prodi.name || '').toLowerCase();
    if (low.includes('biologi')) return DEFAULT_PRODI_LOGOS.bio;
    if (low.includes('fisika')) return DEFAULT_PRODI_LOGOS.fis;
    if (low.includes('lingkungan')) return DEFAULT_PRODI_LOGOS.iling;
    if (low.includes('kimia')) return DEFAULT_PRODI_LOGOS.kim;
    if (low.includes('matematika')) return DEFAULT_PRODI_LOGOS.math;
    if (low.includes('statistika')) return DEFAULT_PRODI_LOGOS.stat;
    return '';
  }

  function normalizeProdiList(list) {
    const src = Array.isArray(list) && list.length > 0 ? list : INITIAL_PRODIS;
    return src.map((p) => {
      const def = INITIAL_PRODIS.find((d) => d.id === p.id);
      const logo = getProdiLogo(p);
      const accent = (def && DEFAULT_PRODI_ACCENTS[def.id]) || p.color || '#184A38';
      return {
        ...p,
        logo,
        color: p.customColor ? p.color : accent,
      };
    });
  }

  function findProdiByTeamName(teamName, bracketState, prodis) {
    const pid = resolveTeamProdiId(teamName, bracketState, prodis);
    if (!pid) return null;
    const list = prodis || INITIAL_PRODIS;
    return list.find((p) => p.id === pid) || null;
  }

  const INITIAL_COMPETITIONS = [
    {
      id: 'basket-putra',
      name: 'Basket Putra',
      shortCode: 'BSK-PA',
      category: 'Olahraga Lapangan',
      cardTheme: 'crimson',
      suit: '♥',
      iconType: 'basketball',
      format: '6 Tim • Gugur + Juara 3',
      rosterSize: '5 Inti + 7 Cadangan',
      venue: 'GOR Utama — Lapangan Basket A',
      registrationFee: 'Rp 250.000 / Tim',
      prizePool: 'Trofi + Medali Emas/Perak/Perunggu',
      cpName: 'Raka Pratama',
      cpPhone: '0812-1111-2201',
      tagline: 'Kecepatan transisi, tembakan tiga angka, dan dominasi papan pantul!',
      guidebookUrl: '',
      registerUrl: '',
      guidebook: {
        overview: 'Kompetisi Bola Basket Putra 5-on-5 antar-Prodi FMIPA mengacu pada regulasi resmi PERBASI/FIBA dalam format 6 tim sistem gugur + Perebutan Juara 3.',
        requirements: [
          'Setiap tim terdiri dari 8–12 pemain putra aktif dari prodi yang sama + 1 ofisial.',
          'Wajib menunjukkan KTM asli saat verifikasi Technical Meeting.',
          'Memakai jersey seragam bernomor dada & punggung jelas.',
        ],
        system: '6 Tim Sistem Gugur: 4 tim di Penyisihan (kalah gugur) + 2 tim BYE Semifinal → Grand Final (Emas 5pt & Perak 3pt) & Perebutan Juara 3 (Perunggu 2pt).',
        duration: '4 Quarter × 10 menit waktu kotor (2 menit akhir Q4 waktu bersih).',
        equipment: 'Sepatu basket non-marking, jersey bernomor punggung, kaos kaki seragam.',
      },
      rules: [
        'Menggunakan peraturan resmi FIBA terbaru dengan durasi 4 × 10 menit.',
        'Batas team foul per quarter adalah 5 kali; foul ke-5 dst berbuah 2 free throw.',
        'Personal foul maksimal 5 kali (foul out).',
        'Shot clock 24 detik berlaku penuh dan reset 14 detik saat offensive rebound.',
        'Skor seri di akhir Q4 dilanjutkan Overtime 5 menit hingga lahir pemenang.',
        'Keterlambatan > 15 menit dari jadwal dinyatakan kalah WO (20–0).',
      ],
    },
    {
      id: 'basket-putri',
      name: 'Basket Putri',
      shortCode: 'BSK-PI',
      category: 'Olahraga Lapangan',
      cardTheme: 'crimson',
      suit: '♦',
      iconType: 'basketball-women',
      format: '6 Tim • Gugur + Juara 3',
      rosterSize: '5 Inti + 7 Cadangan',
      venue: 'GOR Utama — Lapangan Basket B',
      registrationFee: 'Rp 250.000 / Tim',
      prizePool: 'Trofi + Medali Emas/Perak/Perunggu',
      cpName: 'Nadia Kusuma',
      cpPhone: '0812-1111-2202',
      tagline: 'Strategi elegan, pertahanan rapat, dan determinasi tanpa henti!',
      guidebookUrl: '',
      registerUrl: '',
      guidebook: {
        overview: 'Turnamen Bola Basket Putri 5-on-5 antar-Prodi FMIPA menggunakan bola standar ukuran 6 FIBA.',
        requirements: [
          'Skuad berjumlah 8–12 pemain putri aktif dari prodi yang sama + 1 ofisial.',
          'Wajib mengirimkan perwakilan saat Technical Meeting untuk pengundian lingkaran 6 tim.',
          'Pemain berhijab memakai manset/legging seragam tanpa jarum pentul berbahaya.',
        ],
        system: '6 Tim Sistem Gugur + Perebutan Juara 3 (Emas 5pt, Perak 3pt, Perunggu 2pt).',
        duration: '4 Quarter × 10 menit waktu kotor (2 menit akhir Q4 waktu bersih).',
        equipment: 'Bola ukuran 6 dari panitia; pemain wajib memakai jersey bernomor & sepatu basket.',
      },
      rules: [
        'Menggunakan bola ukuran 6 standar FIBA dengan durasi 4 × 10 menit.',
        'Jeda antar quarter 2 menit dan half-time 5 menit.',
        'Dilarang mengenakan perhiasan (cincin, gelang, anting, jam tangan) selama bertanding.',
        'Jatah time-out 2 kali di babak pertama dan 3 kali di babak kedua.',
        'Skor imbang di akhir Q4 dilanjutkan Overtime 5 menit.',
        'Keterlambatan > 15 menit dinyatakan kalah WO (20–0).',
      ],
    },
    {
      id: 'futsal',
      name: 'Futsal',
      shortCode: 'FTSL',
      category: 'Olahraga Lapangan',
      cardTheme: 'crimson',
      suit: '♣',
      iconType: 'futsal',
      format: '6 Tim • Gugur + Juara 3',
      rosterSize: '5 Inti + 7 Cadangan',
      venue: 'Arena Indoor Futsal Center',
      registrationFee: 'Rp 250.000 / Tim',
      prizePool: 'Trofi + Medali Emas/Perak/Perunggu',
      cpName: 'Dimas Arya',
      cpPhone: '0812-1111-2203',
      tagline: 'Tempo kilat, operan satu-dua presisi, dan gol spektakuler!',
      guidebookUrl: '',
      registerUrl: '',
      guidebook: {
        overview: 'Pertandingan Futsal 5 vs 5 antar-Prodi FMIPA mengacu pada FIFA Futsal Laws of the Game.',
        requirements: [
          'Tim terdiri dari 7–12 pemain (5 di lapangan termasuk kiper).',
          'Seluruh pemain wajib memakai pelindung tulang kering (shin guard) & kaos kaki panjang.',
          'Kiper wajib memakai warna jersey kontras dari pemain lapangan kedua tim.',
        ],
        system: '6 Tim Sistem Gugur + Perebutan Juara 3.',
        duration: '2 × 15 menit waktu kotor (istirahat 5 menit); Grand Final semi-bersih.',
        equipment: 'Sepatu futsal sol datar (non-pul), shin guard wajib, jersey bernomor punggung.',
      },
      rules: [
        'Durasi 2 × 15 menit waktu kotor dengan jatah 1 time-out (1 menit) per babak.',
        'Akumulasi pelanggaran ke-6 dalam satu babak menghasilkan penalti titik kedua (10m).',
        'Dilarang keras melakukan sliding tackle mengarah ke lawan.',
        'Kartu kuning denda Rp 15.000; kartu merah Rp 30.000 & larangan 1 laga.',
        'Skor seri di waktu normal langsung ditentukan lewat adu penalti (3 penendang + sudden death).',
        'Toleransi keterlambatan maksimal 15 menit; lewat dari itu dinyatakan kalah WO (3–0).',
      ],
    },
    {
      id: 'voli',
      name: 'Voli',
      shortCode: 'VOLI',
      category: 'Olahraga Lapangan',
      cardTheme: 'crimson',
      suit: '♠',
      iconType: 'volleyball',
      format: '6 Tim • Gugur + Juara 3',
      rosterSize: '6 Inti + 6 Cadangan',
      venue: 'GOR Utama — Lapangan Voli Indoor',
      registrationFee: 'Rp 225.000 / Tim',
      prizePool: 'Trofi + Medali Emas/Perak/Perunggu',
      cpName: 'Bagas Mahendra',
      cpPhone: '0812-1111-2204',
      tagline: 'Smash menggelegar, blok tak tertembus, dan kekompakan udara!',
      guidebookUrl: '',
      registerUrl: '',
      guidebook: {
        overview: 'Turnamen Bola Voli Indoor 6 vs 6 berstandar PBVSI antar-Prodi FMIPA.',
        requirements: [
          'Setiap tim terdiri dari 8–12 pemain (6 inti + libero opsional + cadangan).',
          'Kapten tim mengenakan garis kapten di bawah nomor dada jersey.',
          'Line-up diserahkan ke meja panitia 15 menit sebelum laga.',
        ],
        system: 'Penyisihan, Semifinal, & Juara 3 Best of 3; Grand Final Best of 5.',
        duration: 'Rally point 25 angka per set (set penentuan 15 angka, selisih 2 poin).',
        equipment: 'Jersey bernomor 1–20, sepatu indoor anti-slip, knee pad disarankan.',
      },
      rules: [
        'Sistem rally point hingga 25 poin per set (deuce pada 24–24, selisih 2 angka).',
        'Penyisihan, Semifinal & Juara 3 memakai Two Winning Sets (Best of 3).',
        'Grand Final memakai Three Winning Sets (Best of 5).',
        'Jatah maksimal 2 time-out (30 detik) per set.',
        'Menyentuh net saat aksi bola atau menginjak penuh area lawan dianggap pelanggaran.',
        'Keterlambatan > 15 menit dinyatakan kalah WO (2–0).',
      ],
    },
    {
      id: 'badminton',
      name: 'Badminton',
      shortCode: 'BDMN',
      category: 'Olahraga Lapangan',
      cardTheme: 'emerald',
      suit: '♣',
      iconType: 'badminton',
      format: '6 Tim • Gugur + Juara 3',
      rosterSize: 'Ganda (2 Inti + 1 Cadangan)',
      venue: 'Hall Bulutangkis Cendrawasih',
      registrationFee: 'Rp 150.000 / Tim',
      prizePool: 'Trofi + Medali Emas/Perak/Perunggu',
      cpName: 'Salsa Kirana',
      cpPhone: '0812-1111-2205',
      tagline: 'Refleks kilat, netting tipis, dan smash menyilang mematikan!',
      guidebookUrl: '',
      registerUrl: '',
      guidebook: {
        overview: 'Kompetisi Bulutangkis nomor Ganda antar-Prodi FMIPA mengacu pada regulasi resmi BWF/PBSI.',
        requirements: [
          'Setiap tim terdiri dari 2 pemain inti (ganda) + maksimal 1 cadangan terdaftar saat TM.',
          'Membawa raket pribadi; shuttlecock resmi dari panitia (maksimal 2 kok/laga).',
          'Wajib memakai sepatu badminton non-marking.',
        ],
        system: '6 Tim Sistem Gugur + Juara 3; semua babak Best of 3 Game.',
        duration: 'Rally point 21 poin per game (setting maks 30), Best of 3 Game.',
        equipment: 'Raket pribadi, grip cadangan, sepatu non-marking, pakaian olahraga rapi.',
      },
      rules: [
        'Sistem skor BWF rally point 21 angka format Best of 3 Game.',
        'Interval 60 detik pada poin ke-11 dan jeda 2 menit antar game.',
        'Deuce 20–20 butuh selisih 2 poin; pada 29–29 poin ke-30 langsung menang.',
        'Servis dilakukan di bawah ketinggian 1,15 meter dengan gerakan kontinu.',
        'Pindah sisi lapangan setiap pergantian game dan poin ke-11 di game penentuan.',
        'Tidak hadir setelah 3 kali panggilan dalam 10 menit dinyatakan kalah WO.',
      ],
    },
    {
      id: 'pes',
      name: 'PES (eFootball)',
      shortCode: 'PES',
      category: 'E-Sports Arena',
      cardTheme: 'emerald',
      suit: '♠',
      iconType: 'gamepad',
      format: '6 Tim • Gugur + Juara 3',
      rosterSize: '1 Pemain Inti + 1 Ofisial (1v1)',
      venue: 'Auditorium Digital — Console Stage A',
      registrationFee: 'Rp 75.000 / Tim',
      prizePool: 'Trofi + Medali Emas/Perak/Perunggu',
      cpName: 'Fajar Ramadhan',
      cpPhone: '0812-1111-2206',
      tagline: 'Taktik cerdas, kontrol mulus, dan gol kelas dunia di layar lebar!',
      guidebookUrl: '',
      registerUrl: '',
      guidebook: {
        overview: 'Duel sepak bola virtual PES / eFootball 1 vs 1 antar-Prodi FMIPA di konsol PlayStation.',
        requirements: [
          'Setiap prodi mengirim 1 pemain utama (boleh didampingi 1 ofisial).',
          'Boleh memakai stik/controller pribadi yang dicek panitia sebelum laga.',
          'Pilihan tim bebas dari klub/timnas reguler (dilarang tim Classic/All-Star).',
        ],
        system: '6 Tim Sistem Gugur + Juara 3 (10 menit; Grand Final 12 menit).',
        duration: '10 menit in-game (Final 12 menit), Extra Time ON & Penalty ON.',
        equipment: 'Konsol & monitor disediakan panitia; boleh bawa stik & headset sendiri.',
      },
      rules: [
        'Pengaturan: Level Superstar, Condition Normal/Green, Injuries OFF, Camera Dynamic Wide.',
        'Game Plan maksimal 2 menit sebelum kick-off.',
        'Dilarang pause saat bola aktif; hanya boleh saat bola mati (pelanggaran 2× = diskualifikasi).',
        'Dilarang memanfaatkan bug/glitch permainan.',
        'Seri 90 menit langsung dilanjutkan Extra Time & Adu Penalti.',
        'Keterlambatan > 10 menit dinyatakan kalah WO.',
      ],
    },
    {
      id: 'mobile-legends',
      name: 'Mobile Legends',
      shortCode: 'MLBB',
      category: 'E-Sports Arena',
      cardTheme: 'emerald',
      suit: '♥',
      iconType: 'esports',
      format: '6 Tim • Gugur + Juara 3',
      rosterSize: '5 Pemain Inti + 1 Cadangan',
      venue: 'Auditorium Digital — Main Stage MLBB',
      registrationFee: 'Rp 150.000 / Tim',
      prizePool: 'Trofi + Medali Emas/Perak/Perunggu',
      cpName: 'Kevin Wijaya',
      cpPhone: '0812-1111-2207',
      tagline: 'Draft pick jenius, koordinasi teamfight solid, raih Victory!',
      guidebookUrl: '',
      registerUrl: '',
      guidebook: {
        overview: 'Turnamen Mobile Legends: Bang Bang (MLBB) 5 vs 5 antar-Prodi FMIPA mode Custom Draft Pick Tournament.',
        requirements: [
          'Setiap prodi mendaftarkan 5 pemain inti + maksimal 1 cadangan (roster lock saat TM).',
          'Akun pribadi wajib memiliki minimal 16 hero aktif.',
          'Membawa smartphone, earphone, dan charger pribadi.',
        ],
        system: '6 Tim Sistem Gugur + Juara 3 (BO3; Final BO3/BO5).',
        duration: 'Custom Draft Pick 10-Ban (Tournament Mode).',
        equipment: 'Smartphone pribadi, headset/earphone, powerbank/charger.',
      },
      rules: [
        'Mode Custom Draft Pick (Tournament Mode) Ban 10 Hero.',
        'Skin ON, Chat All OFF (dilarang keras toxic/SARA).',
        'Pause teknis maksimal 2 kali/tim dengan total 5 menit/game.',
        'Cheat, map hack, script ilegal, atau joki = diskualifikasi permanen.',
        'First Pick Game 1 mengikuti tim atas pada bagan undian; Game berikutnya bergantian.',
        'Keterlambatan lobby > 10 menit kalah 1 game (20 menit = WO).',
      ],
    },
  ];

  const INITIAL_GENERAL_RULES = [
    {
      num: '01',
      title: 'Format 6 Tim Sistem Gugur + Perebutan Juara 3',
      desc: '4 tim bertanding di Penyisihan (kalah gugur) dan 2 tim undian lingkaran mendapat BYE Semifinal. Pemenang Semifinal menuju Grand Final (Emas & Perak); tim kalah Semifinal bertanding di Perebutan Juara 3 (Perunggu).',
    },
    {
      num: '02',
      title: 'Bobot Poin Perolehan Medali Prodi (5 / 3 / 2)',
      desc: 'Juara 1 (Emas) bernilai 5 poin, Juara 2 (Perak) bernilai 3 poin, dan Juara 3 (Perunggu) bernilai 2 poin. Prodi dengan poin terbanyak setelah Closing Ceremony dinobatkan sebagai Juara Umum FMIPA.',
    },
    {
      num: '03',
      title: 'Kehadiran Wajib Technical Meeting',
      desc: 'Setiap prodi wajib mengutus perwakilan saat Technical Meeting untuk verifikasi roster dan menyaksikan langsung pengundian Roda Lingkaran.',
    },
    {
      num: '04',
      title: 'Verifikasi KTM & Anti-Joki',
      desc: 'Seluruh pemain wajib berstatus mahasiswa aktif prodi terkait dan menunjukkan KTM saat daftar ulang 30 menit sebelum laga.',
    },
    {
      num: '05',
      title: 'Toleransi Keterlambatan (Walk-Out)',
      desc: 'Batas keterlambatan maksimal 15 menit (10 menit untuk E-Sports). Tim yang belum siap setelah batas waktu dinyatakan kalah WO.',
    },
    {
      num: '06',
      title: 'Keputusan Wasit & Panitia Mutlak',
      desc: 'Seluruh keputusan wasit dan dewan juri bersifat final. Protes resmi diajukan tertulis oleh manajer tim maksimal 15 menit pasca-laga.',
    },
  ];

  // Hari Turnamen & Jadwal Awal (kosong dulu sebelum pendaftaran/TM — panitia input di Web Panitia!)
  const INITIAL_DAYS = [];
  const INITIAL_SCHEDULES = [];

  // Berita Awal (bisa ditambah/edit/hapus sepenuhnya di Web Panitia!)
  const INITIAL_NEWS = [
    {
      id: 'news-welcome-2027',
      title: 'Portal Resmi OLIMIPADE 2027 FMIPA Dibuka',
      category: 'Pengumuman',
      date: '2026-12-21',
      author: 'Panitia OLIMIPADE 2027',
      imageUrl: '',
      summary:
        'Informasi 7 cabang lomba, buku panduan, jadwal pertandingan, bagan 6 tim, dan perolehan medali antar prodi FMIPA kini tersedia.',
      content:
        'Panitia Pelaksana OLIMIPADE 2027 merilis portal informasi resmi bagi seluruh civitas akademika Fakultas Matematika dan Ilmu Pengetahuan Alam (Biologi, Fisika, Ilmu Lingkungan, Kimia, Matematika, dan Statistika).\n\nPeserta dapat mengakses Buku Panduan dan peraturan masing-masing dari 7 cabang lomba (Basket Putra, Basket Putri, Futsal, Voli, Badminton, PES, dan Mobile Legends), serta memantau jadwal menuju Opening Ceremony.\n\nJadwal pertandingan dan bagan 6 tim sistem gugur akan diumumkan setelah pelaksanaan Technical Meeting.',
    },
  ];

  function createEmptyBracket(prodis) {
    const list = Array.isArray(prodis) && prodis.length >= 6 ? prodis.slice(0, 6) : INITIAL_PRODIS;
    return {
      poolTeams: list.map((p) => p.name),
      poolFaculties: list.map((p) => p.id),
      slots: ['', '', '', '', '', ''],
      matches: {
        p1: { scoreA: '', scoreB: '', winner: null, mvp: '', scorers: [], penaltyText: '', setsText: '' },
        p2: { scoreA: '', scoreB: '', winner: null, mvp: '', scorers: [], penaltyText: '', setsText: '' },
        sf1: { scoreA: '', scoreB: '', winner: null, mvp: '', scorers: [], penaltyText: '', setsText: '' },
        sf2: { scoreA: '', scoreB: '', winner: null, mvp: '', scorers: [], penaltyText: '', setsText: '' },
        final: { scoreA: '', scoreB: '', winner: null, mvp: '', scorers: [], penaltyText: '', setsText: '' },
        thirdPlace: { scoreA: '', scoreB: '', winner: null, mvp: '', scorers: [], penaltyText: '', setsText: '' },
      },
    };
  }

  function createInitialBrackets(comps, prodis) {
    const map = {};
    (comps || INITIAL_COMPETITIONS).forEach((c) => {
      map[c.id] = createEmptyBracket(prodis || INITIAL_PRODIS);
    });
    return map;
  }

  function resolveTeamProdiId(teamName, bracketState, prodis) {
    if (!teamName || !teamName.trim()) return null;
    const lower = teamName.trim().toLowerCase();
    if (bracketState && Array.isArray(bracketState.poolTeams) && Array.isArray(bracketState.poolFaculties)) {
      const idx = bracketState.poolTeams.findIndex((t) => (t || '').trim().toLowerCase() === lower);
      if (idx !== -1 && bracketState.poolFaculties[idx]) return bracketState.poolFaculties[idx];
    }
    const list = [...(prodis || INITIAL_PRODIS)].sort((a, b) => b.name.length - a.name.length);
    for (const p of list) {
      const code = (p.code || '').toLowerCase();
      const name = (p.name || '').toLowerCase();
      if ((name && (lower === name || lower.includes(name))) || (code && (lower === code || lower.startsWith(code + ' ') || lower.startsWith(code + '-')))) {
        return p.id;
      }
    }
    return null;
  }

  // Menghitung Perolehan Medali Prodi OTOMATIS (5 / 3 / 2 poin)
  // Jika semua medali masih 0 -> urut otomatis sesuai ABJAD (A-Z) dan tidak pernah kosong!
  function computeProdiStandings(brackets, prodis, competitions) {
    const comps = competitions || INITIAL_COMPETITIONS;
    const baseList = (prodis || INITIAL_PRODIS).map((p) => ({
      ...p,
      autoGold: 0,
      autoSilver: 0,
      autoBronze: 0,
      autoHighlights: [],
      manualGold: Number(p.manualGold || 0),
      manualSilver: Number(p.manualSilver || 0),
      manualBronze: Number(p.manualBronze || 0),
    }));

    const byId = {};
    baseList.forEach((p) => { byId[p.id] = p; });

    comps.forEach((comp) => {
      const b = brackets && brackets[comp.id];
      if (!b || !window.OLIMPIADE_BRACKET) return;
      const view = window.OLIMPIADE_BRACKET.computeBracketView(b);

      if (view.champion) {
        const pid = resolveTeamProdiId(view.champion, b, baseList);
        if (pid && byId[pid]) {
          byId[pid].autoGold += 1;
          byId[pid].autoHighlights.push(`Emas ${comp.name}`);
        }
      }
      if (view.runnerUp) {
        const pid = resolveTeamProdiId(view.runnerUp, b, baseList);
        if (pid && byId[pid]) {
          byId[pid].autoSilver += 1;
          byId[pid].autoHighlights.push(`Perak ${comp.name}`);
        }
      }
      if (view.thirdWinner) {
        const pid = resolveTeamProdiId(view.thirdWinner, b, baseList);
        if (pid && byId[pid]) {
          byId[pid].autoBronze += 1;
          byId[pid].autoHighlights.push(`Perunggu ${comp.name}`);
        }
      }
    });

    const computed = baseList.map((p) => {
      const gold = p.autoGold + p.manualGold;
      const silver = p.autoSilver + p.manualSilver;
      const bronze = p.autoBronze + p.manualBronze;
      const total = gold + silver + bronze;
      const points = gold * MEDAL_POINTS.gold + silver * MEDAL_POINTS.silver + bronze * MEDAL_POINTS.bronze;
      return { ...p, gold, silver, bronze, total, points, highlights: p.autoHighlights };
    });

    const anyMedal = computed.some((p) => p.total > 0);
    if (!anyMedal) {
      // Belum ada pemenang -> urut ABJAD (A-Z)
      return computed.sort((a, b) => a.name.localeCompare(b.name, 'id'));
    }

    return computed.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.gold !== a.gold) return b.gold - a.gold;
      if (b.silver !== a.silver) return b.silver - a.silver;
      if (b.bronze !== a.bronze) return b.bronze - a.bronze;
      return a.name.localeCompare(b.name, 'id');
    });
  }

  // ==================== GOOGLE DRIVE & MEDIA LINK HELPERS ====================
  function extractGoogleDriveId(rawUrl) {
    const s = String(rawUrl || '').trim();
    if (!s) return '';
    const m1 = s.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]{10,})/i);
    if (m1) return m1[1];
    const m2 = s.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*\bid=([A-Za-z0-9_-]{10,})/i);
    if (m2) return m2[1];
    const m3 = s.match(/lh3\.googleusercontent\.com\/d\/([A-Za-z0-9_-]{10,})/i);
    if (m3) return m3[1];
    return '';
  }

  function resolveImageUrl(rawUrl, width = 1200) {
    const s = String(rawUrl || '').trim();
    if (!s) return '';
    if (s.startsWith('data:image/')) return s;
    const gdId = extractGoogleDriveId(s);
    if (gdId) return `https://drive.google.com/thumbnail?id=${gdId}&sz=w${width}`;
    return s;
  }

  function resolveImageFallbackUrl(rawUrl, width = 1200) {
    const gdId = extractGoogleDriveId(rawUrl);
    if (!gdId) return '';
    return `https://lh3.googleusercontent.com/d/${gdId}=w${width}`;
  }

  function resolvePdfPreviewUrl(rawUrl) {
    const s = String(rawUrl || '').trim();
    if (!s) return '';
    if (s.startsWith('data:application/pdf')) return s;
    const gdId = extractGoogleDriveId(s);
    if (gdId) return `https://drive.google.com/file/d/${gdId}/preview`;
    return '';
  }

  return {
    ADMIN_CONFIG,
    MEDAL_POINTS,
    SHARED_STORAGE_KEY,
    DEFAULT_PRODI_LOGOS,
    DEFAULT_PRODI_ACCENTS,
    SPORT_LIVE_RULES,
    INITIAL_SETTINGS,
    INITIAL_SPONSORS,
    EVENT_STATIC,
    INITIAL_PRODIS,
    INITIAL_COMPETITIONS,
    INITIAL_GENERAL_RULES,
    INITIAL_DAYS,
    INITIAL_SCHEDULES,
    INITIAL_NEWS,
    getSportLiveRule,
    createDefaultLiveState,
    ensureLiveState,
    computeTimerRemaining,
    formatTimerClock,
    getMatchStageTier,
    getProdiLogo,
    normalizeProdiList,
    findProdiByTeamName,
    createEmptyBracket,
    createInitialBrackets,
    resolveTeamProdiId,
    computeProdiStandings,
    extractGoogleDriveId,
    resolveImageUrl,
    resolveImageFallbackUrl,
    resolvePdfPreviewUrl,
  };
})();
