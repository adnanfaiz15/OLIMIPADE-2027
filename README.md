# 🏆 Portal Resmi OLIMPIADE 2026

Website turnamen interaktif untuk **7 Cabang Lomba** (*Basket Putra, Basket Putri, Futsal, Voli, Badminton, PES/eFootball, dan Mobile Legends*) yang menggabungkan estetika **Storybook Playing-Card & Jam Fantasi** (terinspirasi `jamborestatistikaxvi.vercel.app`) dengan struktur portal kejuaraan olahraga lengkap (terinspirasi **Porsenigama UGM**).

## ✨ Fitur Utama
1. **Beranda, Hitung Mundur & Sorotan Terdekat** — Countdown real-time menuju kick-off pertandingan, statistik turnamen, dan sorotan laga aktif/terdekat.
2. **Tentang Olimpiade, Maskot ARUNA & Asal-Usul Tema** — Penjelasan makna Olimpiade, 3 pilar nilai, ilustrasi maskot SVG animasi (**ARUNA**), dan filosofi tema.
3. **7 Cabang Lomba ala Kartu Permainan + Buku Panduan (Guidebook)** — Filter kategori (*Olahraga Lapangan* & *E-Sports Arena*), modal **Buku Panduan** lengkap + tombol **Cetak/Simpan PDF**, dan modal **Pendaftaran Tim** lengkap dengan **Hitung Mundur** & konfirmasi WhatsApp.
4. **Peraturan Umum & Peraturan Khusus Cabor** — Regulasi 6 tim sistem gugur (*kalah = gugur*) dan aturan teknis tiap cabang.
5. **Jadwal & Hasil Pertandingan Live** — Filter per cabang & per hari, strip progres 7 cabang ala Porsenigama, tombol **Tambah Jadwal Panitia**, dan sinkronisasi otomatis dari skor Bagan.
6. **Bagan Pertandingan 6 Tim (Sistem Gugur / Knock-Out)** — 4 tim di Babak Penyisihan + 2 tim tiket **★ BYE Semifinal** → Grand Final → Podium Juara 1, lengkap dengan penanda **LOLOS** / **GUGUR** dan input skor langsung.
7. **Studio Technical Meeting (`#drawing-tm`)**:
   - **Roda Undian Lingkaran 6 Tim (Spinning Wheel)** dengan lampu panggung, efek suara offline (Web Audio API), dan ledakan confetti.
   - **2 Mode Fleksibel**: **Otomatis** (putar roda langsung masuk ke bagan) atau **Manual** (pilih dropdown / ketik langsung nama tim di slot bagan).
   - **Mode Layar Penuh Proyektor TM**, **Cetak Bagan**, dan **Backup/Muat JSON**.

## 🚀 Cara Menjalankan (Tanpa Install Apa Pun!)
1. Buka folder `olimpiade-web`.
2. Klik dua kali file **`index.html`** — website langsung terbuka di Google Chrome / Microsoft Edge dan berfungsi 100% bahkan tanpa koneksi internet saat Technical Meeting!

## 🛠️ Cara Kustomisasi oleh Panitia
Semua data utama cukup diubah di **satu file**: `js/data.js`:
- **Nama Event, Tanggal Hitung Mundur, WhatsApp & Lokasi**: ubah objek `EVENT_INFO`.
- **7 Cabang Lomba, Biaya, Hadiah, Guidebook, Peraturan, & 6 Tim Default**: ubah array `COMPETITIONS`.
- **Jadwal & Hasil Awal**: ubah `INITIAL_SCHEDULES` dan `INITIAL_RESULTS`.

## 🌐 Cara Upload Online ke Vercel (Gratis, seperti `*.vercel.app`)
1. Buat akun gratis di [vercel.com](https://vercel.com) (bisa login pakai GitHub).
2. Upload folder `olimpiade-web` ke repository GitHub baru (atau gunakan Vercel CLI / Netlify Drop).
3. Di Vercel, klik **Add New Project** → pilih repository → **Framework Preset: Other** → klik **Deploy**.
4. Dalam ±30 detik website panitia langsung aktif di alamat `https://olimpiade-kamu.vercel.app`!
