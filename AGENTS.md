# CatatWarung: Aturan Project

## Ringkasan
CatatWarung adalah PWA pencatatan keuangan untuk UMKM yang beralih dari buku
tulis. Pengguna utama berliterasi digital rendah (persona: Bu Sari, 45 th,
pemilik warung, hanya akrab dengan WhatsApp). Prioritas: sederhana, cepat,
bisa offline, aman, terlihat profesional.

## Tech Stack (jangan diganti tanpa persetujuan)
- React + Vite + TypeScript (strict) + Tailwind CSS
- React Router, TanStack Query, react-hook-form + Zod
- Supabase: Auth (Google OAuth), Postgres, Row Level Security, Realtime,
  Edge Functions. Skema dikelola lewat migrasi SQL (Supabase CLI), bukan lewat
  klik di dashboard
- Offline-first: Dexie (IndexedDB) + antrean mutasi (outbox) + sinkronisasi
- PWA: vite-plugin-pwa
- Chart.js (react-chartjs-2), jsPDF + jspdf-autotable
- Pengingat kasbon: tautan wa.me dengan pesan terisi
- Test: Vitest (unit), Playwright (alur utama), tes RLS berbasis SQL
- Lint/format: ESLint + Prettier. Hosting: Vercel

## Bahasa dan Istilah
- Seluruh teks UI berbahasa Indonesia sehari-hari.
- DILARANG istilah akuntansi (debit, kredit, jurnal, neraca). Pakai: "Uang
  Masuk", "Uang Keluar", "Untung", "Modal", "Utang Pelanggan".
- Kode, nama variabel, dan komentar berbahasa Inggris.

## Standar Kode
- TypeScript strict, tanpa `any`. Tipe database digenerate dengan
  `supabase gen types typescript`.
- Struktur berbasis fitur:
  src/features/{auth,transactions,debts,reports,members,admin,settings}
  src/lib/{supabase,db(dexie),sync}  src/components/ui  src/utils
- Pisahkan logika bisnis dari komponen UI (hooks/services). Komponen kecil dan
  bisa dipakai ulang.
- Uang disimpan sebagai integer rupiah (bigint). Tidak boleh float.
- Validasi semua input dengan Zod, baik di form maupun sebelum dikirim ke server.
- Tangani error secara eksplisit: pesan ramah berbahasa Indonesia, tidak
  menampilkan error teknis ke pengguna. Pasang Error Boundary.
- Commit memakai conventional commits. Satu milestone = satu cabang/commit
  bersih.

## Keamanan (wajib)
- Aktifkan RLS di SEMUA tabel. Tidak ada tabel tanpa policy.
- `service_role` key TIDAK PERNAH ada di kode frontend atau repo. Aksi
  privileged (admin) hanya lewat Edge Function yang memverifikasi pemanggil.
- Fungsi helper RLS memakai `security definer` dengan `set search_path = ''`.
- Secret hanya di .env (sediakan .env.example). Jangan commit secret.
- Penghapusan data transaksi/kasbon memakai soft delete (`deleted_at`).
- Aksi admin dicatat di tabel `audit_logs`.

## UX
- Mobile-first (360px), tombol minimal 48px, kontras tinggi, font besar.
- Maksimal 3 langkah untuk mencatat satu transaksi (target < 15 detik).
- Selalu ada empty state, skeleton loading, dan konfirmasi untuk aksi
  menghapus.
- Tampilkan status sinkronisasi yang jelas ("Tersimpan di HP, akan dikirim
  saat ada sinyal").
- Aksesibilitas dasar: label form, fokus terlihat, aria untuk ikon.
- Ringan untuk HP spesifikasi rendah: lazy-load rute berat (Laporan, Admin).

## Cara Kerja Agent
- Plan dulu, baru build. Untuk keputusan penting yang ambigu, tanyakan dulu.
- Setelah tiap perubahan besar jalankan: typecheck, lint, test, build. Perbaiki
  sampai hijau sebelum lanjut.
- Jangan menambah fitur di luar cakupan. Ide tambahan dicatat di README bagian
  "Saran Lanjutan".
- Jangan menjalankan perintah destruktif (reset DB produksi, force push)
  tanpa konfirmasi.