import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useBusiness } from '@/hooks/useBusiness'
import { useAuth } from '@/features/auth/useAuth'
import { useLiveCategories } from '@/features/transactions/useLiveCategories'
import { createCategory, deleteCategory } from '@/lib/db/categoryRepo'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import type { TransactionType } from '@/lib/supabase/types'

export default function SettingsPage() {
  const { current, currentRole } = useBusiness()
  const { user, profile, isAdmin, signOut } = useAuth()
  const { categories } = useLiveCategories(current?.id)

  const isOwnerOrManager = currentRole === 'owner' || currentRole === 'manager'

  // Modal tambah kategori
  const [openAddCat, setOpenAddCat] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [newCatType, setNewCatType] = useState<TransactionType>('expense')
  const [catLoading, setCatLoading] = useState(false)
  const [deletingCatId, setDeletingCatId] = useState<string | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCatName.trim() || !current) return

    setCatLoading(true)
    try {
      await createCategory({
        business_id: current.id,
        name: newCatName.trim(),
        type: newCatType,
      })
      setNewCatName('')
      setOpenAddCat(false)
    } finally {
      setCatLoading(false)
    }
  }

  const handleDeleteCategory = async () => {
    if (!deletingCatId) return
    setDeleteLoading(true)
    try {
      await deleteCategory(deletingCatId)
      setDeletingCatId(null)
    } finally {
      setDeleteLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-4 space-y-4">
      {/* Profil Pengguna */}
      <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-2xs flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0 truncate">
          <div className="w-10 h-10 rounded-xl bg-brand-100 border border-brand-200 text-brand-800 font-black text-sm flex items-center justify-center shrink-0">
            {profile?.full_name?.charAt(0).toUpperCase() ?? 'U'}
          </div>
          <div className="truncate">
            <h2 className="font-bold text-stone-900 text-sm truncate">{profile?.full_name}</h2>
            <p className="text-xs text-stone-500 truncate">{user?.email}</p>
            <div className="mt-1">
              <Badge variant="brand" className="text-[10px] uppercase font-bold">
                Paket {profile?.plan ?? 'Free'}
              </Badge>
            </div>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={signOut} className="text-stone-500 hover:text-expense-default">
          Keluar
        </Button>
      </div>

      {/* Akses Khusus Platform Admin */}
      {isAdmin && (
        <div className="bg-stone-900 text-white rounded-2xl p-4 shadow-2xs border border-stone-800 flex items-center justify-between">
          <div>
            <span className="text-[10px] bg-brand-600 text-white font-bold px-2 py-0.5 rounded uppercase">
              Platform Admin
            </span>
            <p className="text-xs text-stone-300 mt-1 font-medium">Dashboard pengawasan sistem & audit</p>
          </div>
          <Link
            to="/admin"
            className="px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-white font-bold text-xs border border-stone-700 transition-colors"
          >
            Buka /admin →
          </Link>
        </div>
      )}

      {/* Profil Usaha Aktif */}
      {current && (
        <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-stone-500 text-xs uppercase tracking-wider">Usaha Aktif</h3>
            <Badge variant="neutral" className="capitalize text-xs font-semibold">
              Peran: {currentRole}
            </Badge>
          </div>
          <div>
            <p className="text-base font-black text-stone-900">{current.name}</p>
            <p className="text-xs text-stone-500 capitalize">Jenis Usaha: {current.type}</p>
          </div>

          <div className="pt-2 border-t border-stone-100">
            <Link
              to="/anggota"
              className="inline-flex items-center justify-between w-full p-2.5 rounded-xl bg-stone-50 hover:bg-stone-100/80 border border-stone-200/60 text-stone-800 text-xs font-bold transition-colors"
            >
              <span className="flex items-center gap-2">
                <svg className="w-4 h-4 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                Kelola Anggota & Undangan
              </span>
              <span className="text-stone-400">→</span>
            </Link>
          </div>
        </div>
      )}

      {/* Kelola Kategori */}
      <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-stone-500 text-xs uppercase tracking-wider">Pos Kategori Buku Kas</h3>
            <p className="text-xs text-stone-500">Sesuaikan pos pencatatan warungmu</p>
          </div>
          {isOwnerOrManager && (
            <Button size="sm" variant="secondary" onClick={() => setOpenAddCat(true)}>
              + Kategori
            </Button>
          )}
        </div>

        <div className="divide-y divide-stone-100">
          {categories.map((c) => (
            <div key={c.id} className="py-2.5 flex items-center justify-between">
              <div>
                <span className="font-bold text-stone-800 text-xs">{c.name}</span>
                <span className="text-[11px] text-stone-400 block capitalize">
                  {c.type === 'income'
                    ? 'Uang Masuk'
                    : c.type === 'expense'
                      ? 'Uang Keluar'
                      : 'Ambil Pribadi'}
                </span>
              </div>
              {isOwnerOrManager && !c.is_default && (
                <button
                  onClick={() => setDeletingCatId(c.id)}
                  className="text-xs font-semibold text-expense-default hover:text-expense-dark underline cursor-pointer"
                >
                  Hapus
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Modal Tambah Kategori */}
      <Modal
        open={openAddCat}
        onClose={() => setOpenAddCat(false)}
        title="Tambah Pos Kategori Baru"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setOpenAddCat(false)}>
              Batal
            </Button>
            <Button fullWidth onClick={handleAddCategory} loading={catLoading}>
              Simpan Pos
            </Button>
          </div>
        }
      >
        <form onSubmit={handleAddCategory} className="space-y-4">
          <Input
            label="Nama Kategori"
            placeholder="Contoh: Belanja Bumbu / Listrik Toko"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            autoFocus
          />

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-stone-700 tracking-tight">Jenis Pos</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setNewCatType('expense')}
                className={[
                  'p-2.5 rounded-xl border text-xs font-bold text-center transition-all cursor-pointer',
                  newCatType === 'expense'
                    ? 'border-expense-default bg-expense-light/50 text-expense-dark'
                    : 'border-stone-300 text-stone-600 bg-white hover:bg-stone-50',
                ].join(' ')}
              >
                Uang Keluar
              </button>
              <button
                type="button"
                onClick={() => setNewCatType('income')}
                className={[
                  'p-2.5 rounded-xl border text-xs font-bold text-center transition-all cursor-pointer',
                  newCatType === 'income'
                    ? 'border-income-default bg-income-light/50 text-income-dark'
                    : 'border-stone-300 text-stone-600 bg-white hover:bg-stone-50',
                ].join(' ')}
              >
                Uang Masuk
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Modal Konfirmasi Hapus Kategori */}
      <Modal
        open={Boolean(deletingCatId)}
        onClose={() => setDeletingCatId(null)}
        title="Hapus Pos Kategori?"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setDeletingCatId(null)}>
              Batal
            </Button>
            <Button variant="danger" fullWidth onClick={handleDeleteCategory} loading={deleteLoading}>
              Ya, Hapus
            </Button>
          </div>
        }
      >
        <p className="text-xs text-stone-600 leading-relaxed">
          Kategori ini akan dihapus dari daftar pilihan cepat. Transaksi lama yang sudah tercatat tetap aman.
        </p>
      </Modal>
    </div>
  )
}
