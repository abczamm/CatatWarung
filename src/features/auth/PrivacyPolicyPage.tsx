import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'

export default function PrivacyPolicyPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-svh bg-stone-50 py-10 px-4">
      <div className="max-w-xl mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-stone-200/80 shadow-sm space-y-6">
        <div>
          <button
            onClick={() => navigate(-1)}
            className="text-stone-400 hover:text-stone-600 text-sm mb-4 inline-flex items-center gap-1 font-medium"
          >
            ← Kembali
          </button>
          <h1 className="text-2xl font-bold text-stone-900">Kebijakan Privasi CatatWarung</h1>
          <p className="text-xs text-stone-400 mt-1">Terakhir diperbarui: 9 November 2026</p>
        </div>

        <div className="space-y-4 text-sm text-stone-600 leading-relaxed">
          <section className="space-y-1.5">
            <h2 className="font-bold text-stone-900 text-base">1. Penggunaan Data Akun Google</h2>
            <p>
              CatatWarung hanya menggunakan autentikasi Google OAuth untuk memverifikasi identitas Anda secara aman.
              Informasi yang kami simpan terbatas pada: nama lengkap, alamat email, dan foto profil.
              Kami tidak pernah meminta akses ke dokumen Google Drive, pesan Gmail, atau kontak pribadi Anda.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-bold text-stone-900 text-base">2. Kerahasiaan Data Keuangan UMKM</h2>
            <p>
              Data transaksi uang masuk, uang keluar, dan buku kasbon Anda dilindungi menggunakan teknologi
              <strong> Row Level Security (RLS)</strong> di tingkat basis data. Pengguna dari usaha lain tidak dapat
              melihat atau mengubah catatan Anda.
            </p>
            <p>
              <strong>Komitmen Privasi:</strong> Administrator platform CatatWarung sekalipun tidak memiliki hak akses
              untuk membaca rincian kas atau utang pelanggan Anda, melainkan hanya data metrik agregat kuantitatif.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-bold text-stone-900 text-base">3. Penyimpanan Data Lokal (Offline-first)</h2>
            <p>
              Untuk memastikan warung tetap dapat mencatat saat tidak ada sinyal internet, data disimpan secara lokal
              di peramban Anda menggunakan IndexedDB (Dexie). Saat Anda kembali online, data akan disinkronkan secara
              aman ke server cloud.
            </p>
          </section>

          <section className="space-y-1.5">
            <h2 className="font-bold text-stone-900 text-base">4. Hak Pengguna</h2>
            <p>
              Pemilik usaha (Owner) memiliki kendali penuh atas data bisnisnya, termasuk hak untuk mengundang anggota,
              mengubah peran pengelola/pegawai, menghapus transaksi, hingga menghapus usaha secara permanen.
            </p>
          </section>
        </div>

        <div className="pt-4 border-t border-stone-100">
          <Button fullWidth onClick={() => navigate('/login')}>
            Saya Mengerti
          </Button>
        </div>
      </div>
    </div>
  )
}
