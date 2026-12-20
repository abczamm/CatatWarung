# Dokumentasi Penjelasan Aplikasi CatatWarung

**Dokumen Pengantar & Penjelasan Sistem — Tugas Akhir Mata Kuliah Kewirausahaan (KWU)**  
**Nama Aplikasi:** CatatWarung  
**Jenis Aplikasi:** Progressive Web App (PWA) Pencatatan Keuangan & Kasbon UMKM Berbasis Offline-First  

---

## 1. Deskripsi Singkat Aplikasi

**CatatWarung** adalah aplikasi pencatatan arus kas harian dan pembukuan utang pelanggan (*kasbon*) yang dirancang khusus untuk pelaku UMKM skala mikro di Indonesia (warung kelontong, kedai makan/kopi, pedagang pasar, dan usaha rumahan).

Aplikasi ini dibuat untuk menjembatani kesenjangan antara **buku tulis fisik** (yang rawan hilang, salah hitung, dan tidak memisahkan uang pribadi) dengan **aplikasi akuntansi umum** (yang terlalu rumit dengan istilah *debit/kredit/jurnal* serta bergantung penuh pada sinyal internet).

### Prinsip Utama Desain (*Artisanal Ledger*)
1. **Bahasa Sehari-hari**: Tidak memakai istilah akuntansi rumit; hanya menggunakan *"Uang Masuk"*, *"Uang Keluar"*, *"Ambil Pribadi (Prive)"*, *"Untung"*, dan *"Kasbon Pelanggan"*.
2. **Kecepatan Catat (< 15 Detik)**: Maksimal 3 langkah untuk mencatat satu transaksi dengan keypad angka besar yang ramah jempol satu tangan.
3. **Offline-First Mutlak**: Tetap bisa mencatat transaksi dan kasbon meski HP dalam kondisi tanpa sinyal (*offline*), lalu otomatis mengirim data ke cloud saat internet tersambung kembali.

---

## 2. Panduan Alur Penggunaan Aplikasi

### A. Masuk, Daftar, & Lupa Kata Sandi (`LoginPage` & `ResetPasswordPage`)
1. Pengguna dapat masuk menggunakan **Email & Kata Sandi** atau **Lanjutkan dengan Google (OAuth)**.
2. **Lupa Kata Sandi**: Jika pengguna lupa kata sandi, tersedia tombol **"Lupa kata sandi?"** di halaman masuk. Pengguna cukup memasukkan alamat email/Gmail yang terhubung, lalu sistem akan mengirimkan tautan konfirmasi ke kotak masuk Gmail tersebut. Setelah mengklik tautan di email, pengguna diarahkan ke halaman **Atur Ulang Kata Sandi** (`/atur-ulang-sandi`) untuk membuat sandi baru.

### B. Onboarding & Pembuatan Usaha (`OnboardingPage`)
- Pengguna baru yang belum memiliki usaha dapat memilih **Buat Usaha Baru** (mengisi nama warung dan jenis usaha) atau **Gabung lewat Undangan** jika diundang oleh pemilik warung sebagai kasir/manajer.
- Pemilik yang memiliki lebih dari satu cabang dapat berpindah usaha lewat pemilih usaha (*Business Switcher*) di bilah atas.

### C. Catat Cepat (`CatatCepatPage` — Halaman Utama)
1. Pilih jenis catatan: **+ Masuk** (penjualan), **- Keluar** (belanja stok/operasional), atau **Prive** (ambil uang pribadi pemilik agar tidak mengacaukan hitungan laba toko).
2. Masukkan nominal lewat **Keypad Angka Besar** (dilengkapi tombol cepat `.000`, `Reset`, dan `Hapus Satu`).
3. Pilih pos kategori (misalnya *Penjualan Harian*, *Belanja Stok*, *Listrik/Air*) dan catatan opsional, lalu tekan **Simpan Transaksi**.

### D. Riwayat Transaksi (`RiwayatPage`)
- Menampilkan catatan transaksi yang dikelompokkan per tanggal, dilengkapi filter jenis mutasi, kategori, dan rentang waktu (*Hari Ini, 7 Hari, Bulan Ini, Semua*).
- Pemilik (`owner`) dan manajer (`manager`) dapat mengedit atau menghapus (*soft delete*) transaksi, sedangkan kasir (`staff`) hanya dapat melihat riwayat catatannya sendiri.

### E. Buku Kasbon & Pengingat WhatsApp (`BukuKasbonPage`)
- Mencatat daftar pelanggan yang berutang lengkap dengan nama, nomor WhatsApp, nominal, tanggal jatuh tempo, dan rincian barang.
- Kasbon yang melewati jatuh tempo otomatis ditandai secara visual.
- Tombol **"Ingatkan WA"** otomatis membuka WhatsApp (`wa.me`) dengan pesan tagihan yang sopan dan sudah terisi nama pelanggan, nominal utang, serta nama warung.
- Tersedia tombol **Tandai Lunas** dan konfirmasi penghapusan yang aman.

### F. Laporan Untung-Rugi & Ekspor PDF (`LaporanPage`)
- Menyajikan ringkasan **Uang Masuk**, **Uang Keluar**, **Untung/Rugi Bersih**, serta catatan terpisah untuk **Ambil Pribadi (Prive)** per bulan atau per tahun.
- Dilengkapi grafik visual (**Chart.js**) dan rincian pos pengeluaran terbesar.
- Tombol **Unduh PDF** menghasilkan laporan keuangan resmi ber-kop nama usaha yang siap dicetak atau dibagikan.

### G. Anggota, Pengaturan, & Platform Admin
- **Kelola Anggota (`/anggota`)**: Mengundang kasir/manajer serta mengatur peran (`owner`, `manager`, `staff`).
- **Pengaturan (`/pengaturan`)**: Menambah atau menghapus pos kategori buku kas dan melihat profil akun.
- **Dashboard Admin (`/admin`)**: Halaman pengawasan statistik platform dan *Audit Log* khusus admin sistem (tetap terisolasi oleh keamanan RLS sehingga rincian transaksi warung tetap rahasia).

---

## 3. Arsitektur Teknis & Struktur Kode

### Tech Stack
- **Frontend**: React 19, TypeScript (Strict), Vite 8, Tailwind CSS v4, React Router v7, TanStack Query.
- **Penyimpanan Lokal (Offline-First)**: Dexie.js (IndexedDB) + `dexie-react-hooks` + pola antrean *Outbox*.
- **Backend & Cloud**: Supabase (PostgreSQL, Auth OAuth & Email Recovery, Row Level Security / RLS, Realtime Channel).
- **Visualisasi & Ekspor**: Chart.js (`react-chartjs-2`), `jsPDF`, `jspdf-autotable`.
- **PWA & Hosting**: `vite-plugin-pwa` (Workbox) & Vercel (`vercel.json`).

### Struktur Folder Utama
```text
CatatWarung/
├── docs/                       # Dokumentasi penjelasan & laporan Business Plan
├── public/icons/               # Logo SVG & ikon PWA PNG (192px, 512px, maskable, apple-touch)
├── supabase/                   # Migrasi SQL skema database & kebijakan keamanan RLS
├── tests/                      # Pengujian unit (Vitest) & E2E (Playwright)
├── src/
│   ├── components/
│   │   ├── layout/             # AppLayout, TopBar, BottomNav, BusinessSwitcher
│   │   └── ui/                 # BrandLogo, Button, Card, Input, Modal, NumberKeypad, SyncIndicator
│   ├── features/
│   │   ├── auth/               # LoginPage, ResetPasswordPage, OnboardingPage, useAuth
│   │   ├── transactions/       # CatatCepatPage, RiwayatPage
│   │   ├── debts/              # BukuKasbonPage (Kasbon & WA Reminder)
│   │   ├── reports/            # LaporanPage, ProfitLossChart, pdfExport
│   │   ├── members/            # AnggotaPage (Multi-user RBAC)
│   │   ├── settings/           # SettingsPage
│   │   └── admin/              # AdminDashboard, AuditLogPage
│   ├── lib/
│   │   ├── db/                 # Repositori IndexedDB (Dexie)
│   │   ├── sync/               # Antrean Outbox & sinkronisasi Pull/Realtime
│   │   └── supabase/           # Klien & tipe database Supabase
│   └── utils/                  # Format Rupiah (currency), tanggal, UUID, link WhatsApp
├── index.html
├── vite.config.ts
└── vercel.json                 # Konfigurasi SPA rewrite untuk deployment Vercel
```

---

## 4. Mekanisme Offline-First & Keamanan Data

1. **Alur Offline-First (Outbox Pattern)**:
   - Setiap transaksi atau kasbon baru langsung ditulis ke **IndexedDB (Dexie)** sehingga UI merespons instan tanpa menunggu internet.
   - Mutasi dicatat ke tabel antrean **Outbox** (`src/lib/sync/outbox.ts`).
   - Saat perangkat online, outbox mengirim data ke Supabase dan menyinkronkan perubahan antar perangkat melalui **Supabase Realtime**.
   - Status sinkronisasi ditampilkan jelas pada bilah atas (`SyncIndicator`).
2. **Keamanan Data**:
   - Seluruh tabel database mengaktifkan **Row Level Security (RLS)** agar data suatu warung hanya bisa diakses oleh anggotanya yang sah.
   - Penghapusan transaksi/kasbon memakai *soft delete* (`deleted_at`) untuk mencegah kehilangan data permanen secara tidak sengaja.
   - Validasi input menggunakan **Zod** dan penanganan error UI dibungkus oleh **ErrorBoundary**.

---

## 5. Verifikasi & Deployment

Sebelum melakukan *deploy* ke Vercel, proyek diverifikasi dengan perintah berikut:
```bash
npm run typecheck   # Memastikan tipe TypeScript strict tanpa error
npm run lint        # Memastikan standar kode ESLint bersih (0 warning)
npm run test        # Menjalankan unit test Vitest
npm run build       # Membangun bundle produksi + Service Worker PWA
```
Pastikan variabel lingkungan (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_SITE_URL`) sudah diatur di dashboard Vercel dan URL redirect reset kata sandi (`/atur-ulang-sandi`) serta callback Google OAuth (`/auth/callback`) telah didaftarkan pada pengaturan **Authentication > URL Configuration** di Supabase.
