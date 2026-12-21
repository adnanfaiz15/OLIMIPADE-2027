# 🏆 Portal Resmi OLIMPIADE 2027 (V3: Live Sync + Medali Otomatis 5/3/2 Poin + Juara 3)

Website turnamen olahraga & e-sports antar-fakultas untuk **7 Cabang Lomba** (*Basket Putra, Basket Putri, Futsal, Voli, Badminton, PES/eFootball, dan Mobile Legends*) dengan pemisahan **2 Link (Publik & Panitia)**, tampilan **per halaman (single-view ala portofolio)**, animasi interaktif bergerak, dan **perhitungan medali otomatis**!

## 🔗 Dua Link Resmi
1. **Link PUBLIK (Hanya Lihat — Read-Only)**:
   `https://adnanfaiz15.github.io/OLIMIPADE-2027/` (`index.html`)
2. **Link PANITIA (Input Skor, Drawing TM 6 Tim, Medali, & Live Sync)**:
   `https://adnanfaiz15.github.io/OLIMIPADE-2027/panitia.html` (`panitia.html`)
   - **PIN Default**: `OLIMPIADE2027` *(ubah di `js/data.js` → `ADMIN_CONFIG.pin`)*

## 🥇 Otomatisasi Medali & Bobot Poin Baru
Saat panitia menginput skor pada **Bagan 6 Tim** di `panitia.html`:
- **Pemenang Grand Final** → otomatis +1 **🥇 Medali Emas = 5 Poin**
- **Kalah di Grand Final** → otomatis +1 **🥈 Medali Perak = 3 Poin**
- **Pemenang Perebutan Juara 3** → otomatis +1 **🥉 Medali Perunggu = 2 Poin**

## 🔄 Cara Kerja Sinkronisasi Otomatis (Panitia → Publik)
1. **Browser / Laptop yang Sama**: Sudah **OTOMATIS LANGSUNG BERUBAH** (*instant live sync*) begitu panitia menyimpan skor, undian, atau jadwal di `panitia.html`!
2. **Otomatis Real-Time ke Semua HP Penonton (Gratis via Firebase RTDB)**:
   - Buka [console.firebase.google.com](https://console.firebase.google.com) → **Create project** → menu kiri **Build → Realtime Database → Create Database** (pilih lokasi Singapore `asia-southeast1` → **Start in test mode**).
   - Salin URL database Anda lalu tambahkan `/liveState.json` di belakangnya, contoh:
     `https://olimpiade-2027-default-rtdb.asia-southeast1.firebasedatabase.app/liveState.json`
   - Tempelkan URL tersebut di `panitia.html` → tab **`☁️ Live Sync & Publish`** (dan/atau simpan ke `js/data.js` → `ADMIN_CONFIG.cloudSyncUrl` lalu Push ke GitHub sekali saja!).
   - Setelah itu, setiap skor yang diinput Panitia di laptop **otomatis muncul di HP seluruh penonton dalam 1–4 detik tanpa perlu Push GitHub lagi!**
