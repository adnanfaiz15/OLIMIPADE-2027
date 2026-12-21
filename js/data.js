/* ============================================================================
 * KONFIGURASI PUSAT PORTAL OLIMPIADE 2027 (PUBLIK & PANITIA)
 * ----------------------------------------------------------------------------
 * Panitia cukup mengedit file ini (atau klik "Unduh data.js" di panitia.html
 * lalu timpa file ini) untuk memperbarui:
 * - Nama Event, Tema, Tanggal Hitung Mundur, & PIN Login Panitia
 * - Maskot (bisa pakai SVG bawaan ATAU gambar PNG/JPG milik panitia sendiri!)
 * - Klasemen Perolehan Medali Fakultas
 * - 7 Cabang Lomba, Guidebook, Peraturan, Jadwal, Hasil, & Bagan 6 Tim
 * ============================================================================ */

window.OLIMPIADE_DATA = (function () {
  const ADMIN_CONFIG = {
    pin: 'OLIMPIADE2027',
    hint: 'Hubungi Koordinator IT / Acara untuk PIN Panitia',
  };

  const EVENT_INFO = {
    name: 'OLIMPIADE 2027',
    shortName: 'OLIMPIADE',
    edition: 'Edisi Ke-XVII',
    themeTitle: 'Menaklukkan Cakrawala Kemenangan',
    themeSubtitle:
      'Pesta kompetisi 7 cabang olahraga dan e-sports antar-fakultas yang menyatukan sportivitas, strategi, dan kebanggaan kontingen dalam format sistem gugur 6 tim.',

    eventStartDate: '2027-02-15T08:00:00+07:00',
    registrationCloseDate: '2027-02-05T23:59:59+07:00',
    technicalMeetingDate: '2027-02-08T13:00:00+07:00',

    location: 'GOR Nusantara & Auditorium Arena Digital',
    organizer: 'Panitia Pelaksana Olimpiade 2027',
    contactEmail: 'panitia@olimpiade2027.id',
    contactWhatsapp: '6281234567890',
    contactWhatsappDisplay: '+62 812-3456-7890',
    instagram: '@olimpiade.official',

    about: {
      heading: 'Apa Itu Olimpiade?',
      lead: 'Lebih dari sekadar turnamen — Olimpiade adalah panggung kehormatan antar-fakultas tempat kerja keras, strategi, dan solidaritas diuji.',
      paragraphs: [
        'Olimpiade merupakan ajang kompetisi olahraga dan e-sports tahunan yang mempertemukan kontingen fakultas terbaik dalam semangat sportivitas tinggi. Terinspirasi dari tradisi Olimpiade dunia, event ini menggabungkan panasnya arena fisik dan ketegangan panggung digital.',
        'Sebanyak 7 cabang lomba bergengsi — Basket Putra, Basket Putri, Futsal, Voli, Badminton, PES, dan Mobile Legends — dipertandingkan dalam sistem gugur 6 tim (Knock-Out). Setiap medali yang diraih akan diakumulasi ke dalam Klasemen Perolehan Medali Fakultas untuk memperebutkan gelar Juara Umum!',
      ],
      pillars: [
        {
          icon: 'flame',
          title: 'Excellence',
          subtitle: 'Mental Juara',
          desc: 'Menampilkan performa puncak, strategi matang, dan daya juang hingga detik terakhir di ketujuh arena.',
        },
        {
          icon: 'shield',
          title: 'Fair Play',
          subtitle: 'Sportivitas Mutlak',
          desc: 'Menghormati aturan, keputusan wasit, dan lawan bertanding — karena kemenangan bermartabat lahir dari kejujuran.',
        },
        {
          icon: 'sparkles',
          title: 'Pride & Unity',
          subtitle: 'Kebanggaan Fakultas',
          desc: 'Menyatukan seluruh kontingen fakultas, atlet, gamer, dan suporter dalam satu perayaan persaudaraan.',
        },
      ],
    },

    mascot: {
      name: 'ARUNA',
      epithet: 'Sang Rajawali Penjaga Obor & Waktu',
      customImage: '',
      originTitle: 'Asal-Usul Maskot ARUNA',
      originStory:
        'Dalam legenda arena Olimpiade, ARUNA lahir dari percikan api semangat para atlet yang tak pernah menyerah mengejar detik terakhir pertandingan. Berwujud rajawali muda gagah berbulu emas dan merah menyala, Aruna terbang mengawasi ketujuh arena sambil menggenggam Obor Abadi sebagai simbol keadilan dan keberanian bagi seluruh kontingen fakultas.',
      traits: [
        {
          color: '#E8A838',
          label: 'Obor Emas Menyala',
          desc: 'Melambangkan api semangat 7 cabang lomba yang tak pernah padam hingga peluit akhir.',
        },
        {
          color: '#184A38',
          label: 'Ikat Kepala Zamrud',
          desc: 'Simbol ketenangan berpikir, ketajaman strategi, dan kepatuhan penuh pada fair play.',
        },
        {
          color: '#FF7B93',
          label: 'Sayap Koral & Emas',
          desc: 'Energi muda, kelincahan, dan keberanian melesat menaklukkan babak sistem gugur.',
        },
      ],
    },

    themeOrigin: {
      title: 'Asal-Usul Tema: Cakrawala Kartu & Waktu',
      story:
        'Visual Olimpiade 2027 memadukan motif Kartu Permainan Klasik dan Jam Penentu Waktu. Kartu merepresentasikan nasib dan strategi saat Roda Undian 6 Tim berputar di Technical Meeting — menentukan siapa yang bertarung di penyisihan dan siapa yang meraih tiket emas BYE Semifinal. Jam Waktu mengingatkan bahwa hitung mundur terus berjalan menuju puncak kejayaan Juara Umum Fakultas.',
    },
  };

  const INITIAL_FACULTY_MEDALS = [
    {
      id: 'ft',
      code: 'FT',
      name: 'Fakultas Teknik',
      motto: 'Solid, Tangguh, Tak Terbendung',
      color: '#1E5B88',
      gold: 3,
      silver: 1,
      bronze: 2,
      highlights: ['Emas Basket Putra', 'Emas Futsal', 'Emas Mobile Legends'],
    },
    {
      id: 'feb',
      code: 'FEB',
      name: 'Fakultas Ekonomi & Bisnis',
      motto: 'Cerdas Strategi, Unggul Eksekusi',
      color: '#C03B3B',
      gold: 2,
      silver: 2,
      bronze: 1,
      highlights: ['Emas Basket Putri', 'Emas PES (eFootball)'],
    },
    {
      id: 'fk',
      code: 'FK',
      name: 'Fakultas Kedokteran',
      motto: 'Presisi, Fokus, Juara',
      color: '#1D6B4A',
      gold: 1,
      silver: 2,
      bronze: 2,
      highlights: ['Emas Badminton', 'Perak Basket Putri'],
    },
    {
      id: 'fmipa',
      code: 'FMIPA',
      name: 'Fakultas MIPA',
      motto: 'Akurasi Tanpa Batas',
      color: '#7B3FA0',
      gold: 1,
      silver: 1,
      bronze: 1,
      highlights: ['Emas Voli', 'Perak Mobile Legends'],
    },
    {
      id: 'fh',
      code: 'FH',
      name: 'Fakultas Hukum',
      motto: 'Tegas, Sportif, Bermartabat',
      color: '#B85D19',
      gold: 0,
      silver: 1,
      bronze: 2,
      highlights: ['Perak Futsal', 'Perunggu Voli'],
    },
    {
      id: 'fisip',
      code: 'FISIP',
      name: 'Fakultas Ilmu Sosial & Politik',
      motto: 'Kreatif, Kompak, Membara',
      color: '#237A75',
      gold: 0,
      silver: 0,
      bronze: 2,
      highlights: ['Perunggu Basket Putra', 'Perunggu PES'],
    },
  ];

  const COMPETITIONS = [
    {
      id: 'basket-putra',
      name: 'Basket Putra',
      shortCode: 'BSK-PA',
      category: 'Olahraga Lapangan',
      cardTheme: 'crimson',
      suit: '♥',
      iconType: 'basketball',
      format: '6 Tim • Sistem Gugur',
      rosterSize: '5 Inti + 7 Cadangan',
      venue: 'GOR Utama — Lapangan Basket A',
      registrationFee: 'Rp 250.000 / Tim',
      prizePool: 'Trofi + Medali + Sertifikat + Rp 2.500.000',
      cpName: 'Raka Pratama',
      cpPhone: '0812-1111-2201',
      tagline: 'Kecepatan transisi, tembakan tiga angka, dan dominasi papan pantul!',
      guidebook: {
        overview:
          'Kompetisi Bola Basket Putra 5-on-5 antar-fakultas mengacu pada regulasi resmi PERBASI/FIBA dengan penyesuaian durasi turnamen. Enam kontingen fakultas bertarung dalam format sistem gugur langsung.',
        requirements: [
          'Setiap tim terdiri dari minimal 8 dan maksimal 12 pemain putra aktif dari fakultas yang sama + 1 ofisial.',
          'Seluruh pemain wajib membawa KTM/Kartu Identitas asli saat verifikasi Technical Meeting.',
          'Wajib memakai jersey seragam bernomor dada & punggung jelas (disarankan terang & gelap).',
        ],
        system:
          'Format 6 Tim Knock-Out: 4 tim bermain pada Babak Penyisihan (2 laga), sementara 2 tim hasil undian lingkaran memperoleh BYE langsung ke Semifinal. Kalah = langsung gugur.',
        duration: '4 Quarter × 10 menit waktu kotor (2 menit akhir Quarter 4 waktu bersih).',
        equipment: 'Sepatu basket non-marking, jersey bernomor punggung, kaos kaki seragam.',
      },
      rules: [
        'Menggunakan peraturan resmi FIBA terbaru dengan durasi 4 × 10 menit.',
        'Batas team foul per quarter adalah 5 kali; pelanggaran ke-5 dan seterusnya berbuah 2 free throw.',
        'Personal foul maksimal 5 kali (foul out); pemain wajib segera digantikan cadangan.',
        'Shot clock 24 detik berlaku penuh dan reset ke 14 detik saat offensive rebound.',
        'Jika skor seri di akhir Quarter 4, dilanjutkan Overtime 5 menit hingga lahir pemenang.',
        'Keterlambatan melebihi 15 menit dari jadwal tanding dinyatakan kalah Walk-Out (20–0).',
      ],
      defaultTeams: ['FT Garuda', 'FEB Thunder', 'FK Medics', 'FMIPA Orbit', 'FH Justice', 'FISIP United'],
    },
    {
      id: 'basket-putri',
      name: 'Basket Putri',
      shortCode: 'BSK-PI',
      category: 'Olahraga Lapangan',
      cardTheme: 'crimson',
      suit: '♦',
      iconType: 'basketball-women',
      format: '6 Tim • Sistem Gugur',
      rosterSize: '5 Inti + 7 Cadangan',
      venue: 'GOR Utama — Lapangan Basket B',
      registrationFee: 'Rp 250.000 / Tim',
      prizePool: 'Trofi + Medali + Sertifikat + Rp 2.500.000',
      cpName: 'Nadia Kusuma',
      cpPhone: '0812-1111-2202',
      tagline: 'Strategi elegan, pertahanan rapat, dan determinasi tanpa henti!',
      guidebook: {
        overview:
          'Turnamen Bola Basket Putri 5-on-5 antar-fakultas menggunakan bola standar ukuran 6 FIBA. Menguji koordinasi tim, akurasi perimeter, dan ketenangan eksekusi di babak gugur.',
        requirements: [
          'Skuad berjumlah minimal 8 hingga maksimal 12 pemain putri resmi serta 1 ofisial.',
          'Wajib mengirimkan perwakilan saat Technical Meeting untuk pengundian lingkaran 6 tim.',
          'Pemain berhijab wajib mengenakan manset/legging warna seragam tanpa jarum pentul berbahaya.',
        ],
        system:
          'Format 6 Tim Knock-Out: 2 pertandingan penyisihan awal + 2 tiket BYE Semifinal dari hasil undian lingkaran, menuju Grand Final.',
        duration: '4 Quarter × 10 menit waktu kotor (2 menit akhir Quarter 4 waktu bersih).',
        equipment: 'Bola ukuran 6 disediakan panitia; pemain wajib memakai jersey bernomor & sepatu basket.',
      },
      rules: [
        'Menggunakan bola ukuran 6 standar FIBA dengan durasi 4 × 10 menit.',
        'Jeda antar quarter 2 menit dan waktu istirahat half-time 5 menit.',
        'Dilarang mengenakan perhiasan (cincin, gelang, anting, jam tangan) selama bertanding.',
        'Jatah time-out 2 kali di babak pertama (Q1–Q2) dan 3 kali di babak kedua (Q3–Q4).',
        'Apabila skor imbang hingga peluit akhir Q4, dilanjutkan Overtime 5 menit.',
        'Tim yang terlambat lebih dari 15 menit setelah panggilan panitia dinyatakan kalah WO (20–0).',
      ],
      defaultTeams: ['FEB Srikandi', 'FK Valkyrie', 'FT Phoenix', 'FMIPA Aurora', 'FH Kartini', 'FISIP Sparks'],
    },
    {
      id: 'futsal',
      name: 'Futsal',
      shortCode: 'FTSL',
      category: 'Olahraga Lapangan',
      cardTheme: 'crimson',
      suit: '♣',
      iconType: 'futsal',
      format: '6 Tim • Sistem Gugur',
      rosterSize: '5 Inti + 7 Cadangan',
      venue: 'Arena Indoor Futsal Center',
      registrationFee: 'Rp 250.000 / Tim',
      prizePool: 'Trofi + Medali + Sertifikat + Rp 2.500.000',
      cpName: 'Dimas Arya',
      cpPhone: '0812-1111-2203',
      tagline: 'Tempo kilat, operan satu-dua presisi, dan gol spektakuler!',
      guidebook: {
        overview:
          'Pertandingan Futsal 5 vs 5 di lapangan standar interlock/vinyl mengacu pada FIFA Futsal Laws of the Game. Enam kontingen fakultas beradu ketajaman dalam sistem gugur langsung.',
        requirements: [
          'Tim beranggotakan minimal 7 dan maksimal 12 pemain (5 pemain lapangan termasuk penjaga gawang).',
          'Seluruh pemain wajib memakai pelindung tulang kering (shin guard) dan kaos kaki panjang.',
          'Kiper wajib mengenakan jersey berwarna kontras dari pemain lapangan kedua tim.',
        ],
        system:
          'Format 6 Tim Knock-Out: 4 tim bertanding pada babak penyisihan, 2 tim hasil undian lingkaran mendapatkan BYE langsung ke Semifinal.',
        duration: '2 × 15 menit waktu kotor (istirahat 5 menit); Grand Final 2 × 15 menit semi-bersih.',
        equipment: 'Sepatu futsal sol datar (non-pul), shin guard wajib, jersey bernomor punggung.',
      },
      rules: [
        'Durasi permainan 2 × 15 menit waktu kotor dengan jatah 1 kali time-out (1 menit) per babak.',
        'Akumulasi pelanggaran ke-6 dalam satu babak menghasilkan tendangan penalti titik kedua (10 meter).',
        'Dilarang keras melakukan sliding tackle mengarah ke lawan.',
        'Kartu kuning dikenakan denda administrasi Rp 15.000; kartu merah Rp 30.000 & larangan bermain 1 laga.',
        'Jika skor imbang saat peluit akhir, langsung ditentukan melalui adu penalti (3 penendang + sudden death).',
        'Toleransi keterlambatan maksimal 15 menit; lebih dari itu dinyatakan kalah WO (3–0).',
      ],
      defaultTeams: ['FT Strikers', 'FH Ksatria FC', 'FEB Tornado', 'FMIPA Bima FC', 'FK Samudra', 'FISIP Kilat'],
    },
    {
      id: 'voli',
      name: 'Voli',
      shortCode: 'VOLI',
      category: 'Olahraga Lapangan',
      cardTheme: 'crimson',
      suit: '♠',
      iconType: 'volleyball',
      format: '6 Tim • Sistem Gugur',
      rosterSize: '6 Inti + 6 Cadangan',
      venue: 'GOR Utama — Lapangan Voli Indoor',
      registrationFee: 'Rp 225.000 / Tim',
      prizePool: 'Trofi + Medali + Sertifikat + Rp 2.000.000',
      cpName: 'Bagas Mahendra',
      cpPhone: '0812-1111-2204',
      tagline: 'Smash menggelegar, blok tak tertembus, dan kekompakan udara!',
      guidebook: {
        overview:
          'Turnamen Bola Voli Indoor 6 vs 6 berstandar PBVSI antar-fakultas. Menguji ketangguhan servis, receive rapi, dan ketajaman spike dalam format sistem gugur.',
        requirements: [
          'Setiap tim terdiri dari minimal 8 dan maksimal 12 pemain (6 inti + libero opsional + cadangan).',
          'Kapten tim wajib mengenakan tanda garis kapten di bawah nomor dada jersey.',
          'Daftar susunan pemain (line-up) diserahkan ke meja panitia 15 menit sebelum pertandingan.',
        ],
        system:
          'Format 6 Tim Knock-Out: Penyisihan & Semifinal memakai Best of 3 (2 set menang); Grand Final memakai Best of 5 (3 set menang).',
        duration: 'Rally point 25 angka per set (set penentuan berakhir di angka 15, selisih minimal 2 poin).',
        equipment: 'Jersey bernomor 1–20, sepatu indoor anti-slip, pelindung lutut (knee pad) disarankan.',
      },
      rules: [
        'Menggunakan sistem rally point hingga 25 poin per set (deuce pada 24–24, wajib selisih 2 angka).',
        'Babak Penyisihan & Semifinal menggunakan sistem Two Winning Sets (Best of 3).',
        'Babak Grand Final menggunakan sistem Three Winning Sets (Best of 5).',
        'Setiap tim berhak meminta maksimal 2 kali time-out (30 detik) dalam satu set.',
        'Menyentuh net saat aksi bola atau menginjak penuh area lawan di bawah net dinyatakan pelanggaran.',
        'Keterlambatan lebih dari 15 menit dari jadwal dinyatakan kalah WO (2–0).',
      ],
      defaultTeams: ['FMIPA Spikers', 'FT Halilintar', 'FH Merapi VC', 'FEB Samurai', 'FK Cakrawala', 'FISIP Net'],
    },
    {
      id: 'badminton',
      name: 'Badminton',
      shortCode: 'BDMN',
      category: 'Olahraga Lapangan',
      cardTheme: 'emerald',
      suit: '♣',
      iconType: 'badminton',
      format: '6 Tim • Sistem Gugur',
      rosterSize: 'Ganda (2 Inti + 1 Cadangan)',
      venue: 'Hall Bulutangkis Cendrawasih (Court 1–3)',
      registrationFee: 'Rp 150.000 / Tim',
      prizePool: 'Trofi + Medali + Sertifikat + Rp 1.750.000',
      cpName: 'Salsa Kirana',
      cpPhone: '0812-1111-2205',
      tagline: 'Refleks kilat, netting tipis, dan smash menyilang mematikan!',
      guidebook: {
        overview:
          'Kompetisi Bulutangkis nomor Ganda mengacu pada regulasi resmi BWF/PBSI menggunakan shuttlecock turnamen resmi. Enam kontingen fakultas saling menyingkirkan sejak babak awal.',
        requirements: [
          'Setiap tim terdiri dari 2 pemain inti (ganda) dan maksimal 1 cadangan terdaftar saat TM.',
          'Pemain wajib membawa raket pribadi; jatah shuttlecock resmi (maksimal 2 kok/laga) dari panitia.',
          'Wajib memakai sepatu badminton non-marking agar menjaga keamanan lapangan.',
        ],
        system:
          'Format 6 Tim Knock-Out: 4 tim bermain pada Penyisihan, 2 tim hasil undian lingkaran memperoleh BYE Semifinal. Semua babak Best of 3 Game.',
        duration: 'Rally point 21 poin per game (setting maksimal poin ke-30), Best of 3 Game.',
        equipment: 'Raket pribadi, grip cadangan, sepatu non-marking, pakaian olahraga rapi.',
      },
      rules: [
        'Menggunakan sistem skor BWF rally point 21 angka dengan format Best of 3 Game.',
        'Interval istirahat 60 detik saat skor menyentuh poin ke-11, serta jeda 2 menit antar game.',
        'Jika terjadi deuce 20–20 dibutuhkan selisih 2 angka; pada skor 29–29, poin ke-30 langsung menang.',
        'Posisi servis wajib berada di bawah ketinggian 1,15 meter dengan gerakan ayunan kontinu.',
        'Pindah sisi lapangan berlaku setiap pergantian game dan saat poin ke-11 di game penentuan.',
        'Peserta yang tidak hadir setelah 3 kali panggilan dalam 10 menit dinyatakan kalah WO.',
      ],
      defaultTeams: ['FK Shuttle', 'FT Garuda BC', 'FEB Kilat Duo', 'FMIPA Aces', 'FH Net Master', 'FISIP Smash'],
    },
    {
      id: 'pes',
      name: 'PES (eFootball)',
      shortCode: 'PES',
      category: 'E-Sports Arena',
      cardTheme: 'emerald',
      suit: '♠',
      iconType: 'gamepad',
      format: '6 Tim • Sistem Gugur',
      rosterSize: '1 Pemain Inti + 1 Ofisial (1v1)',
      venue: 'Auditorium Digital — Console Stage A',
      registrationFee: 'Rp 75.000 / Tim',
      prizePool: 'Trofi + Medali + Sertifikat + Rp 1.500.000',
      cpName: 'Fajar Ramadhan',
      cpPhone: '0812-1111-2206',
      tagline: 'Taktik cerdas, kontrol mulus, dan gol kelas dunia di layar lebar!',
      guidebook: {
        overview:
          'Duel sepak bola virtual PES / eFootball 1 vs 1 di panggung konsol PlayStation berlayar lebar. Enam perwakilan fakultas beradu kecerdasan formasi dan ketenangan eksekusi.',
        requirements: [
          'Setiap kontingen mengirimkan 1 pemain utama (boleh didampingi 1 ofisial/cadangan terdaftar).',
          'Pemain boleh menggunakan stik/controller pribadi yang telah diperiksa panitia sebelum laga.',
          'Pemilihan tim bebas dari klub/timnas reguler (dilarang menggunakan tim Classic/All-Star).',
        ],
        system:
          'Format 6 Tim Knock-Out: Penyisihan & Semifinal Single Match (10 menit); Grand Final Single Match (12 menit). Kalah langsung gugur.',
        duration: '10 menit in-game (Final 12 menit), Extra Time ON & Adu Penalti ON.',
        equipment: 'Konsol & monitor gaming disediakan panitia; diperbolehkan membawa stik & headset sendiri.',
      },
      rules: [
        'Pengaturan laga: Level Superstar, Condition Normal/Green, Injuries OFF, Camera Dynamic Wide.',
        'Batas waktu penyusunan formasi (Game Plan) maksimal 2 menit sebelum kick-off dimulai.',
        'Dilarang keras menekan pause saat bola aktif; pause hanya boleh ketika bola mati (pelanggaran 2× = diskualifikasi).',
        'Dilarang memanfaatkan bug/glitch permainan atau mengganggu konsentrasi lawan secara fisik.',
        'Jika seri hingga 90 menit, langsung dilanjutkan Extra Time dan Adu Penalti hingga ada pemenang.',
        'Keterlambatan hadir di meja konsol lebih dari 10 menit dari panggilan panitia dinyatakan kalah WO.',
      ],
      defaultTeams: ['FEB Vortex FC', 'FISIP TikiTaka', 'FT Phantom', 'FMIPA Nova', 'FH GoldenFoot', 'FK Laskar'],
    },
    {
      id: 'mobile-legends',
      name: 'Mobile Legends',
      shortCode: 'MLBB',
      category: 'E-Sports Arena',
      cardTheme: 'emerald',
      suit: '♥',
      iconType: 'esports',
      format: '6 Tim • Sistem Gugur',
      rosterSize: '5 Pemain Inti + 1 Cadangan',
      venue: 'Auditorium Digital — Main Stage MLBB',
      registrationFee: 'Rp 150.000 / Tim',
      prizePool: 'Trofi + Medali + Sertifikat + Rp 2.500.000',
      cpName: 'Kevin Wijaya',
      cpPhone: '0812-1111-2207',
      tagline: 'Draft pick jenius, koordinasi teamfight solid, raih Victory!',
      guidebook: {
        overview:
          'Turnamen Mobile Legends: Bang Bang (MLBB) 5 vs 5 antar-fakultas menggunakan mode Custom Draft Pick Tournament. Enam skuad terbaik beradu makro, mikro, dan mental di panggung utama.',
        requirements: [
          'Setiap skuad mendaftarkan 5 pemain inti dan maksimal 1 pemain cadangan (roster terkunci saat TM).',
          'Akun pribadi peserta wajib memiliki minimal 16 hero aktif untuk kebutuhan mode Draft Pick.',
          'Peserta membawa smartphone, earphone, dan charger pribadi; panitia menyediakan area panggung & listrik.',
        ],
        system:
          'Format 6 Tim Knock-Out: Penyisihan & Semifinal Best of 3 (BO3); Grand Final Best of 3 / Best of 5. Kalah = langsung tereliminasi.',
        duration: 'Mode Custom Draft Pick 10-Ban (Tournament Mode) di Land of Dawn.',
        equipment: 'Smartphone pribadi, headset/earphone, powerbank/charger, finger sleeve opsional.',
      },
      rules: [
        'Mode permainan: Custom Draft Pick (Tournament Mode) dengan sistem Ban 10 Hero.',
        'Skin: ON, Chat All: OFF (dilarang keras toxic/SARA di chat all; emote/recall sewajarnya diperbolehkan).',
        'Jatah pause teknis maksimal 2 kali per tim dengan total durasi 5 menit per game (hanya gangguan sinyal/perangkat).',
        'Penggunaan cheat, map hack, script ilegal, atau pemain joki berakibat diskualifikasi permanen.',
        'Sisi First Pick di Game 1 mengikuti tim posisi atas pada bagan undian; Game berikutnya bergantian.',
        'Keterlambatan masuk lobby lebih dari 10 menit dari jadwal berakibat kekalahan 1 game (20 menit = WO).',
      ],
      defaultTeams: ['FT Aether', 'FMIPA Eclipse', 'FEB Valor', 'FK Mythic', 'FH Titan', 'FISIP Naga'],
    },
  ];

  const GENERAL_RULES = [
    {
      num: '01',
      title: 'Format 6 Tim Sistem Gugur (Knock-Out)',
      desc: 'Seluruh 7 cabang lomba menerapkan sistem gugur langsung untuk 6 tim: 4 tim bertanding di babak penyisihan dan 2 tim hasil undian lingkaran memperoleh tiket BYE langsung ke Semifinal. Kalah berarti langsung gugur.',
    },
    {
      num: '02',
      title: 'Kehadiran Wajib Technical Meeting',
      desc: 'Setiap kontingen fakultas wajib mengutus minimal 1 perwakilan saat Technical Meeting untuk verifikasi roster dan menyaksikan langsung proses pengundian lingkaran.',
    },
    {
      num: '03',
      title: 'Verifikasi Identitas & Anti-Joki',
      desc: 'Seluruh peserta wajib melakukan registrasi ulang 30 menit sebelum laga dengan menunjukkan KTM/identitas sah. Pemakaian joki berujung diskualifikasi instan.',
    },
    {
      num: '04',
      title: 'Aturan Keterlambatan (Walk-Out)',
      desc: 'Toleransi keterlambatan maksimal 15 menit dari jadwal resmi (10 menit untuk cabang E-Sports). Tim yang belum lengkap di arena setelah batas waktu dinyatakan kalah WO.',
    },
    {
      num: '05',
      title: 'Sportivitas & Ketertiban Suporter',
      desc: 'Segala bentuk provokasi SARA, perkelahian, perusakan fasilitas, atau tindakan anarkis oleh pemain maupun suporter akan dikenai sanksi tegas hingga diskualifikasi fakultas.',
    },
    {
      num: '06',
      title: 'Keputusan Wasit & Panitia Mutlak',
      desc: 'Seluruh keputusan wasit pertandingan dan dewan juri bersifat final. Protes resmi hanya dilayani secara tertulis melalui manajer tim maksimal 15 menit pasca-laga.',
    },
  ];

  const INITIAL_SCHEDULES = [
    {
      id: 'sch-1', sportId: 'basket-putra', round: 'Penyisihan 1', day: 'Hari 1 • Senin, 15 Feb 2027',
      time: '08:30 WIB', venue: 'GOR Utama Lap. A', teamA: 'FT Garuda', teamB: 'FEB Thunder',
      status: 'Selesai', scoreA: '58', scoreB: '51',
    },
    {
      id: 'sch-2', sportId: 'basket-putri', round: 'Penyisihan 1', day: 'Hari 1 • Senin, 15 Feb 2027',
      time: '10:00 WIB', venue: 'GOR Utama Lap. B', teamA: 'FEB Srikandi', teamB: 'FK Valkyrie',
      status: 'Selesai', scoreA: '46', scoreB: '42',
    },
    {
      id: 'sch-3', sportId: 'futsal', round: 'Penyisihan 1', day: 'Hari 1 • Senin, 15 Feb 2027',
      time: '13:00 WIB', venue: 'Arena Indoor Futsal', teamA: 'FT Strikers', teamB: 'FH Ksatria FC',
      status: 'Selesai', scoreA: '4', scoreB: '2',
    },
    {
      id: 'sch-4', sportId: 'voli', round: 'Penyisihan 1', day: 'Hari 1 • Senin, 15 Feb 2027',
      time: '14:30 WIB', venue: 'GOR Utama Lap. Voli', teamA: 'FMIPA Spikers', teamB: 'FT Halilintar',
      status: 'Berlangsung', scoreA: '1', scoreB: '1',
    },
    {
      id: 'sch-5', sportId: 'badminton', round: 'Penyisihan 1', day: 'Hari 1 • Senin, 15 Feb 2027',
      time: '15:30 WIB', venue: 'Hall Cendrawasih Ct. 1', teamA: 'FK Shuttle', teamB: 'FT Garuda BC',
      status: 'Akan Datang', scoreA: '', scoreB: '',
    },
    {
      id: 'sch-6', sportId: 'pes', round: 'Penyisihan 1', day: 'Hari 2 • Selasa, 16 Feb 2027',
      time: '09:30 WIB', venue: 'Auditorium Console A', teamA: 'FEB Vortex FC', teamB: 'FISIP TikiTaka',
      status: 'Akan Datang', scoreA: '', scoreB: '',
    },
    {
      id: 'sch-7', sportId: 'mobile-legends', round: 'Penyisihan 1', day: 'Hari 2 • Selasa, 16 Feb 2027',
      time: '11:00 WIB', venue: 'Main Stage MLBB', teamA: 'FT Aether', teamB: 'FMIPA Eclipse',
      status: 'Akan Datang', scoreA: '', scoreB: '',
    },
    {
      id: 'sch-8', sportId: 'basket-putra', round: 'Semifinal 1', day: 'Hari 2 • Selasa, 16 Feb 2027',
      time: '14:00 WIB', venue: 'GOR Utama Lap. A', teamA: 'FT Garuda', teamB: 'FH Justice (BYE)',
      status: 'Akan Datang', scoreA: '', scoreB: '',
    },
    {
      id: 'sch-9', sportId: 'futsal', round: 'Grand Final', day: 'Hari 3 • Rabu, 17 Feb 2027',
      time: '15:00 WIB', venue: 'Arena Indoor Futsal', teamA: 'Pemenang Semifinal 1', teamB: 'Pemenang Semifinal 2',
      status: 'Akan Datang', scoreA: '', scoreB: '',
    },
    {
      id: 'sch-10', sportId: 'mobile-legends', round: 'Grand Final', day: 'Hari 3 • Rabu, 17 Feb 2027',
      time: '17:00 WIB', venue: 'Main Stage MLBB', teamA: 'Pemenang Semifinal 1', teamB: 'Pemenang Semifinal 2',
      status: 'Akan Datang', scoreA: '', scoreB: '',
    },
  ];

  const INITIAL_RESULTS = [
    {
      id: 'res-1', sportId: 'basket-putra', round: 'Penyisihan 1', date: '15 Feb 2027',
      teamA: 'FT Garuda', teamB: 'FEB Thunder', scoreA: '58', scoreB: '51', winner: 'A',
      mvp: 'Aldi Saputra — FT (22 PTS, 6 REB)', note: 'FT Garuda melaju ke Semifinal 1; FEB Thunder gugur.',
    },
    {
      id: 'res-2', sportId: 'basket-putri', round: 'Penyisihan 1', date: '15 Feb 2027',
      teamA: 'FEB Srikandi', teamB: 'FK Valkyrie', scoreA: '46', scoreB: '42', winner: 'A',
      mvp: 'Clarissa Putri — FEB (16 PTS, 5 AST)', note: 'Tembakan tiga angka menit akhir mengunci kemenangan FEB Srikandi.',
    },
    {
      id: 'res-3', sportId: 'futsal', round: 'Penyisihan 1', date: '15 Feb 2027',
      teamA: 'FT Strikers', teamB: 'FH Ksatria FC', scoreA: '4', scoreB: '2', winner: 'A',
      mvp: 'Reza Firmansyah — FT (Hattrick)', note: 'Skema serangan balik cepat memastikan tiket Semifinal untuk FT Strikers.',
    },
  ];

  const FAQS = [
    {
      q: 'Bagaimana format sistem gugur 6 tim bekerja di Olimpiade 2027?',
      a: 'Dari 6 kontingen fakultas yang diundi menggunakan Roda Lingkaran saat Technical Meeting, 4 tim bertanding di Babak Penyisihan (2 laga) dan 2 tim beruntung memperoleh tiket BYE langsung ke Semifinal. Setiap tim yang kalah otomatis gugur.',
    },
    {
      q: 'Bagaimana penghitungan Klasemen Medali Fakultas?',
      a: 'Peringkat Juara Umum Fakultas diurutkan berdasarkan jumlah medali Emas terbanyak, diikuti Perak lalu Perunggu. Poin tambahan dihitung dengan bobot Emas = 10 poin, Perak = 5 poin, dan Perunggu = 3 poin.',
    },
    {
      q: 'Siapa yang dapat mengubah skor, bagan, dan medali di website ini?',
      a: 'Halaman publik bersifat baca-saja (read-only) demi integritas data turnamen. Hanya panitia pelaksana yang dapat mengundi bagan, menginput skor, dan memperbarui klasemen melalui portal khusus Panitia.',
    },
    {
      q: 'Di mana saya bisa mengunduh Buku Panduan (Guidebook) tiap cabang lomba?',
      a: 'Buka menu "7 Lomba", lalu klik tombol "Buku Panduan" di bawah kartu cabang yang diinginkan. Anda dapat membaca seluruh ketentuan serta menekan tombol "Cetak / Simpan PDF".',
    },
  ];

  function createEmptyBracket(teams) {
    const clean = Array.isArray(teams) && teams.length === 6 ? [...teams] : ['', '', '', '', '', ''];
    return {
      poolTeams: clean,
      slots: ['', '', '', '', '', ''],
      matches: {
        p1: { scoreA: '', scoreB: '', winner: null },
        p2: { scoreA: '', scoreB: '', winner: null },
        sf1: { scoreA: '', scoreB: '', winner: null },
        sf2: { scoreA: '', scoreB: '', winner: null },
        final: { scoreA: '', scoreB: '', winner: null },
      },
    };
  }

  const INITIAL_BRACKETS = (function () {
    const map = {};
    COMPETITIONS.forEach((c) => {
      map[c.id] = createEmptyBracket(c.defaultTeams);
    });
    map['basket-putra'] = {
      poolTeams: [...COMPETITIONS[0].defaultTeams],
      slots: ['FT Garuda', 'FEB Thunder', 'FK Medics', 'FMIPA Orbit', 'FH Justice', 'FISIP United'],
      matches: {
        p1: { scoreA: '58', scoreB: '51', winner: 'A', mvp: 'Aldi Saputra (22 PTS)' },
        p2: { scoreA: '', scoreB: '', winner: null },
        sf1: { scoreA: '', scoreB: '', winner: null },
        sf2: { scoreA: '', scoreB: '', winner: null },
        final: { scoreA: '', scoreB: '', winner: null },
      },
    };
    map['futsal'] = {
      poolTeams: [...COMPETITIONS[2].defaultTeams],
      slots: ['FT Strikers', 'FH Ksatria FC', 'FEB Tornado', 'FMIPA Bima FC', 'FK Samudra', 'FISIP Kilat'],
      matches: {
        p1: { scoreA: '4', scoreB: '2', winner: 'A', mvp: 'Reza Firmansyah (3 Gol)' },
        p2: { scoreA: '', scoreB: '', winner: null },
        sf1: { scoreA: '', scoreB: '', winner: null },
        sf2: { scoreA: '', scoreB: '', winner: null },
        final: { scoreA: '', scoreB: '', winner: null },
      },
    };
    return map;
  })();

  function createInitialBrackets() {
    return JSON.parse(JSON.stringify(INITIAL_BRACKETS));
  }

  return {
    ADMIN_CONFIG,
    EVENT_INFO,
    INITIAL_FACULTY_MEDALS,
    COMPETITIONS,
    GENERAL_RULES,
    INITIAL_SCHEDULES,
    INITIAL_RESULTS,
    INITIAL_BRACKETS,
    FAQS,
    createEmptyBracket,
    createInitialBrackets,
  };
})();
