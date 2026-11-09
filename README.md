# CatatWarung 🏪

> Aplikasi pencatatan keuangan dan kasbon offline-first untuk UMKM (warung kelontong, kuliner, pedagang pasar, usaha rumahan). Dilengkapi kolaborasi multi-pengguna berbasis peran dan dashboard platform admin.

Dirancang untuk dipamerkan di pameran Kewirausahaan (KWU) dan siap pakai layaknya produk sungguhan.

---

## Daftar Isi
1. [Fitur Utama](#fitur-utama)
2. [Tech Stack](#tech-stack)
3. [Panduan Menjalankan di Lokal](#panduan-menjalankan-di-lokal)
4. [Setup Supabase & Migrasi Cloud](#setup-supabase--migrasi-cloud)
5. [Setup Google OAuth Step-by-Step](#setup-google-oauth-step-by-step)
6. [Membuat Akun Platform Admin Pertama](#membuat-akun-platform-admin-pertama)
7. [Panduan Skenario Demo Pameran KWU](#panduan-skenario-demo-pameran-kwu)
8. [Matriks Peran & Hak Akses](#matriks-peran--hak-akses)
9. [Batasan Sistem & Catatan Desain](#batasan-sistem--catatan-desain)

---

## Fitur Utama

- **Offline-First Mutlak**: Semua pembacaan UI bersumber dari IndexedDB lokal (Dexie). Saat offline (mode pesawat), transaksi & kasbon tetap bisa dicatat. Mutasi masuk ke antrean *Outbox* dan dikirim otomatis saat tersambung internet.
- **Catat Cepat Ramah Warung**: Keypad angka besar format rupiah dinamis (0-9, .000, C, Hapus). Mencatat kas masuk/keluar dalam waktu kurang dari 15 detik.
- **Pos Khusus Ambil Pribadi (Prive)**: Memisahkan uang yang diambil pemilik untuk kebutuhan keluarga tanpa mengurangi laba operasional usaha.
- **Buku Kasbon & Pengingat WhatsApp**: Catat utang pelanggan, jatuh tempo, dan tombol **"Ingatkan WA"** yang otomatis merangkai pesan sopan siap kirim via tautan `wa.me`.
- **Laporan Untung-Rugi & Ekspor PDF**: Kalimat untung/rugi jelas, grafik visual batang Chart.js, analisis pos pengeluaran terbesar, dan unduh laporan resmi ber-kop usaha via `jspdf-autotable`.
- **Kolaborasi Multi-Pengguna**: Mendukung banyak anggota per usaha dengan peran `owner`, `manager`, dan `staff`.
- **Sinkronisasi Antar Anggota Realtime**: Menggunakan Supabase Realtime Channel — saat kasir mencatat transaksi di HP A, layar HP pemilik langsung terupdate seketika.
- **Dashboard Platform Admin (`/admin`)**: Memantau statistik platform (jumlah user, usaha, transaksi, sebaran paket), menangguhkan akun pelanggar (Suspend), serta rekam jejak *Audit Log*.
- **Jaminan Privasi Tingkat Basis Data**: Admin platform diblokir oleh Row Level Security (RLS) Postgres dari membaca isi rincian transaksi atau kasbon UMKM.

---

## Tech Stack

- **Frontend**: React 19, TypeScript (Strict), Vite 8, Tailwind CSS v4
- **State & Database Lokal**: Dexie.js (IndexedDB) + `dexie-react-hooks`
- **Backend & Cloud**: Supabase (PostgreSQL 15, Row Level Security, Auth OAuth, Realtime Channel)
- **Visualisasi & Laporan**: Chart.js, react-chartjs-2, jsPDF, jspdf-autotable
- **PWA**: `vite-plugin-pwa` (Workbox precaching, installable di Android/Desktop)
- **Pengujian**: Vitest (Unit & Repositories), Playwright (E2E), SQL Assertions (RLS)

---

## Panduan Menjalankan di Lokal

### 1. Kloning & Instal Dependensi
```bash
git clone <url-repository>
cd CatatWarung
npm install
```

### 2. Konfigurasi Environment
Salin file `.env.example` ke `.env.local`:
```bash
cp .env.example .env.local
```

Isi variabel di `.env.local`:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_SITE_URL=http://localhost:5173
VITE_ENABLE_DEMO=true
```

> **Tips Pameran:** Tetapkan `VITE_ENABLE_DEMO=true` untuk memunculkan tombol **"Isi Data Contoh"** di menu Pengaturan.

### 3. Jalankan Server Dev
```bash
npm run dev
```
Buka browser di `http://localhost:5173`.

---

## Setup Supabase & Migrasi Cloud

Proyek ini menggunakan Supabase CLI untuk mengelola seluruh skema, trigger, dan kebijakan keamanan RLS.

1. Login ke Supabase CLI:
   ```bash
   supabase login
   ```
2. Hubungkan ke proyek Supabase cloud Anda:
   ```bash
   supabase link --project-ref <reference-id-proyek>
   ```
   *(Reference ID dapat dilihat di Dashboard Supabase > Project Settings > General)*

3. Terapkan seluruh migrasi basis data ke cloud:
   ```bash
   supabase db push --remote
   ```

---

## Setup Google OAuth Step-by-Step

Untuk mengaktifkan tombol **"Masuk dengan Google"**:

1. Buka [Google Cloud Console](https://console.cloud.google.com).
2. Buat proyek baru (misal: `CatatWarung-Auth`).
3. Masuk ke menu **APIs & Services > OAuth consent screen**:
   - Pilih User Type: **External**.
   - Isi Nama Aplikasi: `CatatWarung`, User Support Email, dan Developer Contact.
   - Pada bagian Scopes, cukup pilih scope dasar: `.../auth/userinfo.email`, `.../auth/userinfo.profile`, `openid`.
4. Masuk ke menu **Credentials > Create Credentials > OAuth client ID**:
   - Application type: **Web application**.
   - Nama: `CatatWarung Web Client`.
   - Pada bagian **Authorized redirect URIs**, tambahkan Callback URL dari Supabase Anda:
     ```
     https://<project-ref>.supabase.co/auth/v1/callback
     ```
   - Klik **Create** dan salin **Client ID** serta **Client Secret**.
5. Buka **Dashboard Supabase > Authentication > Providers > Google**:
   - Aktifkan toggle **Enable Google**.
   - Masukkan **Client ID** dan **Client Secret** dari Google Cloud.
   - Klik **Save**.
6. Buka **Dashboard Supabase > Authentication > URL Configuration > Redirect URLs**:
   - Daftarkan URL berikut agar pengguna dapat diarahkan kembali setelah login:
     ```
     http://localhost:5173/auth/callback
     https://*.vercel.app/auth/callback
     https://domain-produksi-anda.com/auth/callback
     ```

---

## Membuat Akun Platform Admin Pertama

Secara default, seluruh pendaftar akun Google berstatus sebagai pengguna umum. Untuk menjadikan akun Anda sebagai **Platform Admin** (agar bisa membuka rute `/admin`):

1. Masuk ke aplikasi CatatWarung sekali menggunakan akun Google Anda.
2. Buka **Dashboard Supabase > SQL Editor**, lalu jalankan kueri berikut:
   ```sql
   INSERT INTO public.platform_admins (user_id)
   SELECT id FROM public.profiles WHERE email = 'email-google-anda@gmail.com';
   ```
3. Refresh aplikasi. Di menu **Pengaturan**, akan muncul kartu hitam **"Platform Admin"** dengan tautan langsung ke `/admin`.

---

## Panduan Skenario Demo Pameran KWU

Ikuti skenario berikut di hadapan juri atau pengunjung pameran untuk mendemonstrasikan keunggulan CatatWarung:

### Skenario 1: Kemudahan Onboarding & Kategori Otomatis
1. Masuk ke aplikasi menggunakan akun Google.
2. Buat usaha baru: Masukkan nama **"Warung Bu Sari"**, pilih jenis usaha **"Warung Kelontong"**.
3. Tunjukkan bahwa sistem secara otomatis membuat kategori relevan (Penjualan, Belanja Stok Barang, Operasional & Listrik, Ambil Pribadi).

### Skenario 2: Simulasi Data Seketika (Mode Demo)
1. Buka tab **Pengaturan (Lainnya)**.
2. Pada bagian *Mode Pameran*, klik tombol **"Isi Data Contoh"**.
3. Dalam 2 detik, sistem akan menyuntikkan 30 transaksi belanja/penjualan serta 3 catatan kasbon contoh.

### Skenario 3: Uji Coba Offline-First Mutlak (Fitur Unggulan)
1. Nyalakan **Mode Pesawat (Airplane Mode)** pada laptop atau smartphone.
2. Perhatikan indikator di pojok kanan atas berubah menjadi warna abu-abu bertuliskan **"Mode Offline"**.
3. Buka tab **Catat**, tekan **+ Uang Masuk**, masukkan nominal **Rp 75.000** menggunakan keypad besar, pilih kategori **Penjualan**, klik **Simpan Transaksi**.
4. Buka tab **Riwayat**, tunjukkan bahwa transaksi Rp 75.000 langsung tercatat di HP tanpa error. Indikator berubah menjadi oranye **"1 item menunggu sinyal"**.
5. Matikan Mode Pesawat (sambungkan kembali internet).
6. Tunjukkan bahwa sistem secara otomatis mengirimkan antrean mutasi dan indikator berubah hijau bertuliskan **"Tersimpan"** tanpa ada duplikasi data.

### Skenario 4: Buku Kasbon & WhatsApp Reminder
1. Buka tab **Kasbon**.
2. Tunjukkan daftar utang pelanggan (contoh: Pak Joko - Rp 35.000).
3. Klik tombol **"Ingatkan WA"**.
4. Aplikasi akan membuka tautan `wa.me` dengan draf pesan penagihan yang sangat sopan dan ramah khas UMKM.

### Skenario 5: Laporan Keuangan & Unduh PDF
1. Buka tab **Laporan**.
2. Tunjukkan ringkasan laba rugi bulanan ("Untung Bulan Ini: Rp ...").
3. Tunjukkan grafik visual perbandingan Masuk vs Keluar vs Ambil Pribadi.
4. Klik tombol **"Unduh PDF"**. Tunjukkan dokumen PDF resmi ber-kop usaha yang rapi dan siap dicetak untuk evaluasi usaha.

---

## Matriks Peran & Hak Akses

| Kemampuan Fitur | Pemilik (Owner) | Pengelola (Manager) | Pegawai (Staff) |
|---|:---:|:---:|:---:|
| Catat Uang Masuk & Keluar | ✔ | ✔ | ✔ |
| Lihat Riwayat Transaksi | Semua riwayat | Semua riwayat | Hanya catatannya sendiri |
| Edit & Hapus Transaksi | ✔ | ✔ | ✘ |
| Kelola Kategori Transaksi | ✔ | ✔ | ✘ |
| Laporan Untung Rugi & Unduh PDF | ✔ | ✔ | ✘ (Diblokir) |
| Buku Kasbon | Kelola & Tandai Lunas | Kelola & Tandai Lunas | Hanya mencatat kasbon |
| Undang Anggota Baru | Owner & Manager | Hanya Pegawai (Staff) | ✘ |
| Batalkan Undangan / Hapus Anggota | ✔ | ✘ | ✘ |
| Hapus Usaha | ✔ | ✘ | ✘ |

---

## Batasan Sistem & Catatan Desain

1. **Resolusi Konflik Multi-Perangkat (Last-Write-Wins)**:
   Jika dua pegawai mengedit transaksi yang sama persis dalam waktu bersamaan saat offline, transaksi dengan `updated_at` server terbaru yang akan dipertahankan. Untuk skala warung kelontong dan kedai kopi, pendekatan ini terbukti efisien dan andal.
2. **Penyimpanan Nilai Uang (Integer Rupiah)**:
   Seluruh nilai mata uang disimpan dalam basis data sebagai bilangan bulat (`bigint`) untuk menghindari galat pembulatan floating-point matematika perbankan.
3. **Soft Deletes**:
   Penghapusan transaksi dan kasbon tidak menghapus baris Postgres secara fisik, melainkan mengisi stempel waktu `deleted_at`. Hal ini menjamin integritas riwayat dan memungkinkan sinkronisasi offline dua arah berjalan mulus.

---

## Lisensi
Dibuat untuk pameran Kewirausahaan (KWU) UMKM Indonesia.
