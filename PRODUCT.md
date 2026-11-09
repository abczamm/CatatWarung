# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Pedagang warung kelontong, kedai makan/kopi, pedagang pasar, dan pelaku UMKM ritel di Indonesia. Pengguna mencatat kas di tengah kesibukan melayani pembeli fisik dengan satu tangan lewat ponsel pintar atau tablet mini.

## Product Purpose

Aplikasi pencatatan keuangan arus kas (masuk/keluar/prive) dan pembukuan kasbon utang pelanggan offline-first yang cepat, tanpa jeda loading, tangguh tanpa sinyal, dan bebas kompleksitas akuntansi korporat yang membingungkan.

## Positioning

CatatWarung adalah buku kas fisik toko kelontong yang didigitalkan dengan kecepatan catat di bawah 10 detik, pemisahan uang pribadi (prive) yang jujur, pengingat kasbon ramah WhatsApp, dan sinkronisasi otomatis antar HP pegawai/pemilik. Bukan software ERP atau akuntansi ribet.

## Operating Context

- Digunakan di lingkungan counter/etalase warung yang bising dan bergerak cepat.
- Sering mengalami koneksi putus-nyambung atau mati lampu (offline-first Dexie DB).
- Input satu tangan (jempol) dengan tombol keypad angka besar, taktik, dan responsif.
- Dicoba dan didemonstrasikan di hadapan juri dan pengunjung pameran Kewirausahaan (KWU).

## Capabilities and Constraints

- Keypad angka cepat dengan format Rupiah otomatis dan tombol `.000`.
- Tiga pos mutasi: Uang Masuk (Penjualan), Uang Keluar (Operasional/Stok), dan Ambil Pribadi (Prive).
- Buku Kasbon pelanggan dengan pelacakan jatuh tempo dan generator link WhatsApp sopan.
- Laporan laba-rugi sederhana, visualisasi distribusi beban, dan unduh PDF resmi ber-kop.
- Multi-user RBAC: Owner, Manager, Staff.
- Offline-first Dexie + Supabase Realtime Channel & Outbox.

## Brand Commitments

- Nama produk: CatatWarung.
- Nuansa: *Artisanal Ledger (Modern Toko)* — menghormati kultur toko kelontong nusantara: kertas nota fisik berkualitas, tinta pekat, aksen terracotta/bata hangat, hijau ledger kasir sejuk, dan ketegasan tipografi numerik kasir terstruktur.
- Tidak ada elemen "AI slop": tidak ada gradien ungu-biru sintetis, tidak ada rounded pill melayang tanpa konteks, tidak ada kartu bertumpuk acak, tidak ada ikon template generik yang hampa makna.

## Evidence on Hand

- Skema basis data Postgres & migrasi RLS Supabase lengkap.
- Repositori Dexie offline-first teruji di `src/lib/db`.
- Ekspor PDF `jspdf-autotable` dan integrasi WhatsApp link generator.

## Product Principles

1. **Jempol Pertama (Thumb-first Speed)**: Interaksi pencatatan harus bisa selesai dalam hitungan detik tanpa membuka menu berbelit.
2. **Keterbacaan Kontras Tinggi**: Angka uang, status utang, dan tombol aksi harus terbaca jelas di bawah terik lampu toko maupun layar ponsel redup.
3. **Kejujuran Arus Kas**: Prive dipisahkan jelas dari beban operasional agar pemilik tahu apakah toko benar-benar untung.
4. **Sentuhan Ramah Nusantara**: Salinan teks dan pesan kasbon santun, hangat, dan menghormati hubungan personal pedagang dengan langganan.
