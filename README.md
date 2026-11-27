# AruSaku — Catatan Keuangan Harian (Web App / PWA)

**AruSaku** adalah aplikasi Progressive Web App (PWA) pencatatan arus kas harian bergaya iOS yang dirancang fleksibel untuk **kalangan umum, freelancer, driver ojek online (ojol), maupun pelaku UMKM**.

Aplikasi ini dapat langsung digunakan tanpa registrasi melalui **Mode Tamu** (tersimpan lokal di browser) maupun menggunakan **Login Google** untuk menyimpan data secara aman di **Cloud Firestore** dengan fitur migrasi otomatis saat pengguna beralih dari Mode Tamu ke akun Google.

---

## Fitur Utama

- **Mulai Bersih (Zero Dummy Data)**: Saldo awal dimulai dari `Rp0` tanpa data contoh yang mengganggu.
- **Kategori Fleksibel & Preset Profesi**: Tambah, edit, dan hapus jenis pemasukan maupun pengeluaran di menu **Data**, termasuk opsi kolom **Tip/Bonus** serta pilihan preset cepat (*Umum*, *Ojol / Kurir*, *Freelancer*, dan *Dagang / UMKM*).
- **Mode Tamu + Sinkronisasi Cloud Google**:
  - Mode Tamu menyimpan transaksi di `localStorage` perangkat secara offline.
  - Saat login dengan akun Google, aplikasi menawarkan **migrasi otomatis** seluruh transaksi dan kategori lokal ke akun Cloud pribadi Anda.
- **Ringkasan & Riwayat Tanggal**: Pantau total pemasukan, pengeluaran, serta saldo bersih per hari melalui strip tanggal cepat atau kalender riwayat.
- **Tampilan Terang & Gelap (Light / Dark Mode)**: Desain adaptif ala iOS yang tersimpan per perangkat maupun ke profil akun Cloud.
- **Ekspor & Cadangan Data**: Unduh laporan dalam format **CSV** (siap dibuka di Excel/Google Sheets) maupun cadangan penuh **JSON**.
- **Tutorial Bawaan**: Panduan langkah demi langkah di dalam menu **Data** untuk pengguna baru.
- **Dukungan PWA & Offline**: Dapat di-install ke layar utama Android/iPhone dan tetap bisa dipakai saat koneksi tidak stabil.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4, Lucide React
- **Backend / Cloud**: Firebase Authentication (Google Sign-In) & Cloud Firestore
- **PWA**: `vite-plugin-pwa` (Workbox offline caching & Web App Manifest)

---

## Struktur Proyek

```text
├── public/                     # Aset statis, ikon PWA, apple-touch-icon, dan favicon
├── src/
│   ├── components/             # Komponen UI (Ringkasan, Form Transaksi, Riwayat, Menu Data, Modal Migrasi)
│   ├── hooks/                  # Custom hooks (PWA install, status online, tema light/dark)
│   ├── services/               # Integrasi & sinkronisasi Cloud Firestore
│   ├── types/                  # Definisi tipe TypeScript
│   ├── utils/                  # Logika perhitungan saldo, validasi, format CSV/JSON & unit test
│   ├── App.tsx                 # Root komponen aplikasi
│   ├── firebase.ts             # Inisialisasi Firebase Auth & Firestore
│   └── main.tsx                # Entry point React
├── firebase-applet-config.json # Konfigurasi client Firebase project
├── firestore.rules             # Aturan keamanan database Firestore
├── firebase-blueprint.json     # Skema blueprint koleksi Firestore
├── index.html                  # Template HTML & metadata SEO/PWA
├── vite.config.ts              # Konfigurasi Vite & manifest PWA
└── package.json                # Daftar dependensi & skrip npm
```

---

## Menjalankan di Komputer Lokal

Pastikan **Node.js** (disarankan versi 20+) sudah terpasang.

```bash
# 1. Install dependensi
npm install

# 2. Jalankan server development (port 3000)
npm run dev

# 3. Cek tipe TypeScript
npm run lint

# 4. Jalankan unit test logika catatan keuangan
npx tsx --test src/utils/ledger.test.ts

# 5. Build untuk produksi (output di folder dist/)
npm run build
```

---

## Panduan Deploy (Vercel / Hosting Pribadi)

1. Hubungkan repository GitHub ini ke **Vercel** (atau platform hosting statis pilihan Anda).
2. Gunakan pengaturan build standar Vite:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. **Penting untuk Login Google (Firebase Auth)**:
   - Buka **Firebase Console → Authentication → Settings → Authorized domains**.
   - Tambahkan domain hasil deploy Anda (contoh: `arusaku-webapp.vercel.app`) agar tombol **Masuk dengan Google** diizinkan oleh Firebase.
4. Sebelum membagikan aplikasi secara luas, tinjau kembali `firestore.rules` di repository ini untuk memastikan aturan akses data sesuai kebutuhan Anda.

---

## Roadmap Berikutnya

- Versi aplikasi Android (`.apk`) menggunakan **React Native / Expo** (disiapkan di repository terpisah).
