# Design System — Artisanal Ledger (Modern Toko)

<!-- impeccable:design-schema 1 -->

## Visual World & Identity

CatatWarung mengadopsi bahasa desain **Artisanal Ledger (Modern Toko)**. Menghilangkan elemen template generic AI (gradien ungu/biru murahan, card bertumpuk acak, rounded-pill 9999px di mana-mana, text gradient, dan ilustrasi abstrak hampa makna).

Inspirasi visual:
- Kertas nota kasir / buku besar fisik yang bersih dan kokoh (`#FBF8F3` warm ledger paper).
- Tinta cetak pekat berkarakter (`#1C1917` warm charcoal).
- Aksen **Terracotta/Bata Toko** (`#C85A32` & `#9C3818`) untuk identitas utama brand, hangat dan tegas.
- Aksen **Tembakau Hijau / Mint Ledger** (`#1E6B47` & `#D6EFE1`) untuk Uang Masuk yang menyejukkan mata.
- Aksen **Merah Bata / Madder** (`#B83226` & `#FCE8E6`) untuk Pengeluaran & Utang Kasbon.
- Aksen **Kuning Kunyit / Amber** (`#B45309` & `#FEF3C7`) untuk Prive / Ambil Pribadi & Peringatan Jatuh Tempo.
- Garis tepi / rule mikro (`1px border-stone-200/90`) layaknya garis bantu buku kas berpetak presisi.

## Typography

- Body & Interface: `Plus Jakarta Sans`, system-ui, sans-serif.
- Numerik & Nominal: Tabular numbers (`font-variant-numeric: tabular-nums`, `tracking-tight`), tebal, tajam, dan kontras tinggi untuk kecepatan membaca angka rupiah di warung.

## Spatial Rules & Radius

- Surface Radius: `12px` hingga `16px` (bukan pill raksasa tak beraturan).
- Keypad & Action Buttons: `12px` dengan state active taktil yang tegas.
- Micro-elevasi: Menggunakan 1px border terdefinisi dengan bayangan lembut terarah (`shadow-xs` / `shadow-sm`), menolak efek halo/glow hampa.
- Navigasi: Bawah (Bottom Bar) dengan indikator aktif yang elegan, kontras tinggi, label jelas, dan icon mono-stroke konsisten.
