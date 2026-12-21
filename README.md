# 🏆 Portal Resmi OLIMIPADE 2027 FMIPA (V4 — Full CMS Panitia & Otomatisasi Penuh)

Website turnamen olahraga & e-sports **Fakultas Matematika dan Ilmu Pengetahuan Alam (FMIPA)** untuk **7 Cabang Lomba** (*Basket Putra, Basket Putri, Futsal, Voli, Badminton, PES/eFootball, dan Mobile Legends*) antar **6 Program Studi FMIPA** (*Biologi, Fisika, Ilmu Lingkungan, Kimia, Matematika, dan Statistika*).

Dirancang dengan konsep **2 Web Terpisah (Web Publish Read-Only ↔ Web Panitia Full CMS)** dan **otomatisasi penuh** layaknya portal Olimpiade dunia — input 1 kali di Web Panitia, seluruh halaman Web Publish langsung ter-update otomatis secara real-time via **Firebase Cloud**!

---

## 🔗 Dua Link Resmi

1. **Web Publish (Publik — 100% Read-Only, Tanpa Tombol Edit)**:
   `https://adnanfaiz15.github.io/OLIMIPADE-2027/` (`index.html`)
2. **Web Panitia (Full CMS — Rahasia Panitia, Kunci PIN)**:
   `https://adnanfaiz15.github.io/OLIMIPADE-2027/panitia.html` (`panitia.html`)
   - **PIN Default**: `OLIMPIADE2027` *(ubah di `js/data.js` → `ADMIN_CONFIG.pin`)*

---

## ✨ Struktur Halaman Web Publish (`index.html`)

- **Tombol Daftar Kondisional di Navbar**: Tombol **✨ Daftar** otomatis **MUNCUL hanya saat tanggal sekarang berada dalam interval Buka–Tutup Pendaftaran** yang diatur panitia, dan otomatis hilang di luar interval.
- **Page 1 — Beranda**:
  - Kotak visual **`WELCOME OLIMIPADE 2027`** + subjudul **`Kompetisi Olahraga Fakultas Matematika dan Ilmu Pengetahuan Alam`**.
  - **Kartu Fase 3-Status Otomatis** mengikuti tanggal Opening & Closing dari Web Panitia:
    1. *Sebelum Opening* → **Countdown H-** animasi menuju Opening Ceremony.
    2. *Opening s/d Closing* → **`🔥 SEDANG BERLANGSUNG [Tanggal Opening — Closing]`**.
    3. *Setelah Closing* → **`🏆 KOMPETISI SELESAI • JUARA UMUM: PRODI [Poin Tertinggi]`**.
  - Pertandingan terdekat (atau keterangan *"Jadwal belum tersedia"* jika belum ada), tombol cepat ke **Tentang & Maskot**, **Guidebook**, dan **Perolehan Medali**.
- **Page 2 — Tentang & Maskot**: Definisi OLIMIPADE FMIPA, asal-usul tema, dan profil maskot **ARUNA**.
- **Page 3 — 7 Lomba, Guidebook, Daftar & Peraturan**:
  - 7 Kartu Lomba bergaya *Playing Card* dengan tombol **Buku Panduan** dan **Daftar** (mengarah ke Google Form → Spreadsheet khusus panitia).
  - **Peraturan Lomba** tepat di bawah kartu: bisa memilih masing-masing dari 7 cabang lomba + Peraturan Umum.
- **Page 4 — Jadwal & Hasil**:
  - **Jadwal Per Hari**: pertandingan terbaru & akan datang dipisah per Hari Turnamen. Jika hari sudah diinput panitia namun belum ada laga, otomatis tampil **`Jadwal belum tersedia`**.
  - **Full Jadwal**: gabungan seluruh jadwal (sudah selesai, berlangsung, maupun akan mulai), bisa difilter berdasarkan Cabang Lomba & Status.
  - **Hasil Laga**: terisi **otomatis** setiap kali skor diinput di Bagan.
- **Bagan 6 Tim**: Sistem Gugur (4 tim Penyisihan + 2 tim ★ BYE Semifinal → Grand Final & Perebutan Juara 3).
- **Page 5 — Perolehan Medali Prodi FMIPA**:
  - **Tidak pernah kosong**: saat belum ada pemenang (0 medali), seluruh 6 Prodi tampil rapi dengan `0` medali terurut sesuai **Abjad (A–Z)**.
  - Otomatis menghitung **🥇 Juara 1 = 5 poin**, **🥈 Juara 2 = 3 poin**, **🥉 Juara 3 = 2 poin** lengkap dengan efek visual **Emas (Klasemen 1)**, **Perak (Klasemen 2)**, dan **Perunggu (Klasemen 3)**.
- **Page 6 — Berita OLIMIPADE**: Berita & pengumuman resmi yang ditulis dari Web Panitia, lengkap dengan filter kategori dan pop-up baca artikel penuh.

---

## 🛠️ Fitur Web Panitia (`panitia.html`)

| Tab Panitia | Fungsi Utama |
| :--- | :--- |
| **⚙️ Event & Link** | Atur tanggal Opening & Closing, Interval Buka/Tutup Pendaftaran, Spin Time TM, link Google Form pendaftaran & link Guidebook (utama + per 7 lomba), **Salin & Ekspor CSV (Excel)** daftar link. |
| **🎡 Drawing TM** | Pengundian **Roda Lingkaran 6 Tim** dengan slider **Spin Time (2–12 detik)**, pilih asal Prodi tiap tim, mode Otomatis atau Manual, Layar Penuh proyektor & Cetak Bagan. |
| **📝 Bagan & Skor** | **Otomatisasi 1 Pintu**: input skor 1× di bagan → otomatis memperbarui **Jadwal yang terhubung**, **Hasil Laga**, **Medali Prodi (5/3/2 pt)**, **Podium**, dan **Juara Umum**! |
| **📅 Hari & Jadwal** | Tambah Hari Turnamen & Jadwal Pertandingan. Hubungkan jadwal ke **Slot Bagan** agar nama tim & skor sinkron otomatis tanpa input ulang. |
| **📋 Peraturan** | Edit, tambah, atau hapus **Peraturan Khusus (7 cabang)** dan **Peraturan Umum** langsung live ke Page 3 & Guidebook. |
| **🥇 Medali** | Pantau medali otomatis dari 7 bagan, edit/tambah Prodi FMIPA, atau atur penyesuaian manual. |
| **📰 Berita & ☁️ Sync** | Tulis/edit/hapus berita Page 6, push/pull **Firebase Cloud Real-Time Sync**, unduh `data.js` permanen, atau backup/restore JSON. |

---

## 📊 Cara Output Pendaftaran ke Spreadsheet (Hanya Dilihat Panitia)

1. Buat formulir pendaftaran di **Google Forms** (bisa 1 form utama atau 7 form terpisah per cabang).
2. Di Google Forms, buka tab **Responses (Jawaban)** → klik **Link to Sheets** untuk membuat Google Spreadsheet rekap pendaftar.
3. Pastikan akses Google Spreadsheet tersebut disetel **Restricted (Hanya Panitia)** agar peserta tidak bisa melihatnya.
4. Salin link Google Forms (tombol *Send / Bagikan*), lalu tempel di Web Panitia → Tab **⚙️ Event & Link** → klik **Simpan**.

---

## 🚀 Cara Publish Update di GitHub Desktop

1. Buka **GitHub Desktop** (pastikan repository aktif: `OLIMIPADE-2027`).
2. Ketik judul pembaruan di kotak kecil **`Summary (required)`** (di sebelah foto profil kiri bawah).
3. Klik **Commit to main** → klik **Push origin**.
4. Buka **`panitia.html`**, masuk dengan PIN `OLIMPIADE2027`, lalu klik tab **📰 Berita & ☁️ Sync** → klik **☁️ Simpan & Push Live ke Cloud Sekarang** agar Firebase Cloud ter-upgrade ke format V4!
