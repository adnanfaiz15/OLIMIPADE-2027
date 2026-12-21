# 🏆 Portal Resmi OLIMPIADE 2027 (2 Link: Publik & Panitia)

Website turnamen olahraga & e-sports antar-fakultas untuk **7 Cabang Lomba** (*Basket Putra, Basket Putri, Futsal, Voli, Badminton, PES/eFootball, dan Mobile Legends*) dengan konsep **tampil per halaman (single-view ala portofolio)**, **Klasemen Perolehan Medali Fakultas**, dan pemisahan tegas antara **Halaman Publik (Read-Only)** dan **Panel Panitia (PIN)**.

## 🔗 Dua Link Resmi (Setelah Publish di GitHub Pages)
1. **Link PUBLIK (Hanya Lihat — untuk Peserta & Penonton)**:
   `https://adnanfaiz15.github.io/OLIMIPADE-2027/` (`index.html`)
2. **Link PANITIA (Input Skor, Drawing TM, Medali, & Jadwal — Rahasia Panitia)**:
   `https://adnanfaiz15.github.io/OLIMIPADE-2027/panitia.html` (`panitia.html`)
   - **PIN Default Panitia**: `OLIMPIADE2027` *(bisa diubah di `js/data.js` bagian `ADMIN_CONFIG.pin`)*

## ✨ Fitur Utama
- **Navigasi Per Tampilan (Single-View Portfolio Style)** — Setiap menu tampil fokus satu layar penuh dengan transisi halus & tombol *Lanjut / Kembali*.
- **Klasemen Perolehan Medali Fakultas** — Podium Top 3 Fakultas, tabel interaktif (🥇 Emas, 🥈 Perak, 🥉 Perunggu, Total Medali, Poin), pencarian fakultas, dan status juara 7 cabor.
- **7 Kartu Lomba ala Playing Card + Guidebook + Daftar (+ Countdown)** — Buku Panduan bisa dicetak PDF langsung, pendaftaran tersambung ke WhatsApp panitia.
- **Bagan 6 Tim Sistem Gugur (Knock-Out: Kalah = Gugur)** — Publik hanya bisa melihat, Panitia mengundi lewat **Roda Lingkaran 6 Tim** atau **Mode Manual** dan menginput skor.
- **Publish 1 Klik ke Publik** — Di `panitia.html` tab **Publish ke Publik**, klik **Unduh `data.js` Terbaru**, timpa ke `js/data.js`, lalu **Commit & Push** di GitHub Desktop!

## 🛠️ Panduan Cepat Edit Sewaktu-Waktu
- **Update Jadwal / Skor / Medali / Bagan**: Edit visual lewat `panitia.html` → klik **Unduh `data.js` Terbaru** → timpa `js/data.js` → Commit & Push di GitHub Desktop.
- **Ganti Maskot**: Simpan gambar maskot PNG/JPG di folder `images/` (misal `images/maskot.png`), lalu ubah `customImage: 'images/maskot.png'` serta nama & cerita maskot di `js/data.js`.
- **Ganti Tema & Warna**: Ubah judul/cerita tema & tanggal hitung mundur di `js/data.js`; ubah palet warna utama di bagian `:root { ... }` pada awal file `css/style.css`.
