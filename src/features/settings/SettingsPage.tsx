import { useState } from 'react'
import { useBusiness } from '@/hooks/useBusiness'
import { useAuth } from '@/features/auth/useAuth'
import { useLiveCategories } from '@/features/transactions/useLiveCategories'
import { createCategory, deleteCategory } from '@/lib/db/categoryRepo'
import { supabase } from '@/lib/supabase/client'
import { pullBusinessData } from '@/lib/sync/pull'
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
  const isOwner = currentRole === 'owner'

  // Modal tambah kategori
  const [openAddCat, setOpenAddCat] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [newCatType, setNewCatType] = useState<TransactionType>('expense')
  const [catLoading, setCatLoading] = useState(false)

  // Demo seed state
  const isDemoEnabled = import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO === 'true'
  const [seedLoading, setSeedLoading] = useState(false)
  const [seedMsg, setSeedMsg] = useState<string | null>(null)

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

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('Hapus kategori ini?')) return
    await deleteCategory(id)
  }

  const handleSeedDemo = async () => {
    if (!current) return
    setSeedLoading(true)
    setSeedMsg(null)
    try {
      const { error } = await supabase.rpc('seed_demo_data', { p_business_id: current.id })
      if (error) throw new Error(error.message)
      await pullBusinessData(current.id)
      setSeedMsg('Data contoh berhasil diisi!')
      setTimeout(() => setSeedMsg(null), 4000)
    } catch (err) {
      setSeedMsg(`Gagal: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setSeedLoading(false)
    }
  }

  const handleClearDemo = async () => {
    if (!current) return
    if (!confirm('Hapus semua transaksi dan kasbon di usaha ini?')) return
    setSeedLoading(true)
    setSeedMsg(null)
    try {
      const { error } = await supabase.rpc('clear_demo_data', { p_business_id: current.id })
      if (error) throw new Error(error.message)
      await pullBusinessData(current.id)
      setSeedMsg('Semua data transaksi & kasbon berhasil dibersihkan!')
      setTimeout(() => setSeedMsg(null), 4000)
    } catch (err) {
      setSeedMsg(`Gagal: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setSeedLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-4 space-y-6">
      {/* Profil Pengguna */}
      <div className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3 truncate">
          <div className="w-12 h-12 rounded-full bg-brand-100 text-brand-700 font-bold text-lg flex items-center justify-center shrink-0">
            {profile?.full_name?.charAt(0).toUpperCase() ?? 'U'}
          </div>
          <div className="truncate">
            <h2 className="font-bold text-stone-900 text-sm truncate">{profile?.full_name}</h2>
            <p className="text-xs text-stone-500 truncate">{user?.email}</p>
            <Badge variant="brand" className="mt-1 text-[10px] uppercase">
              Paket {profile?.plan ?? 'Free'}
            </Badge>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={signOut} className="text-stone-500 hover:text-expense-default">
          Keluar
        </Button>
      </div>

      {/* Akses Khusus Platform Admin */}
      {isAdmin && (
        <div className="bg-stone-900 text-white rounded-2xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[11px] bg-stone-800 text-brand-400 font-bold px-2 py-0.5 rounded uppercase">
              Platform Admin
            </span>
            <p className="text-xs text-stone-300 mt-1">Akses dashboard pengelolaan platform & pengguna</p>
          </div>
          <a
            href="/admin"
            className="px-3 py-1.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-xs"
          >
            Buka /admin →
          </a>
        </div>
      )}

      {/* Profil Usaha Aktif */}
      {current && (
        <div className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-stone-900 text-sm">Usaha Aktif</h3>
            <Badge variant="neutral" className="capitalize text-xs">
              Peran: {currentRole}
            </Badge>
          </div>
          <div>
            <p className="text-base font-semibold text-stone-800">{current.name}</p>
            <p className="text-xs text-stone-500 capitalize">Jenis: {current.type}</p>
          </div>

          <div className="pt-2 border-t border-stone-100">
            <a
              href="/anggota"
              className="inline-flex items-center justify-between w-full p-2.5 rounded-xl bg-stone-50 hover:bg-stone-100 text-stone-700 text-xs font-semibold transition-colors"
            >
              <span className="flex items-center gap-2">
                <svg className="w-4 h-4 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                Kelola Anggota & Undangan
              </span>
              <span>→</span>
            </a>
          </div>
        </div>
      )}

      {/* Kelola Kategori */}
      <div className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-stone-900 text-sm">Kategori Transaksi</h3>
            <p className="text-xs text-stone-400">Sesuaikan pos keuangan usahamu</p>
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
                <span className="font-medium text-stone-800 text-sm">{c.name}</span>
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
                  onClick={() => handleDeleteCategory(c.id)}
                  className="text-xs text-expense-default hover:text-expense-dark"
                >
                  Hapus
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Data Demo untuk Pameran (Hanya bila flag DEV / ENABLE_DEMO aktif) */}
      {isDemoEnabled && isOwner && (
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 space-y-3">
          <div>
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wide">
              Mode Pameran / Demo
            </span>
            <p className="text-xs text-amber-900/80 mt-0.5">
              Isi usaha ini dengan 30 transaksi simulasi & 3 kasbon untuk demo pameran KWU.
            </p>
          </div>

          {seedMsg && (
            <p className="text-xs font-semibold text-amber-900 bg-amber-100 p-2 rounded-lg">
              {seedMsg}
            </p>
          )}

          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              fullWidth
              onClick={handleSeedDemo}
              loading={seedLoading}
              className="bg-white border-amber-300 text-amber-900 hover:bg-amber-100/50"
            >
              Isi Data Contoh
            </Button>
            <Button
              size="sm"
              variant="ghost"
              fullWidth
              onClick={handleClearDemo}
              loading={seedLoading}
              className="text-stone-600 hover:text-expense-default"
            >
              Hapus Data
            </Button>
          </div>
        </div>
      )}

      {/* Modal Tambah Kategori */}
      <Modal
        open={openAddCat}
        onClose={() => setOpenAddCat(false)}
        title="Tambah Kategori"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setOpenAddCat(false)}>
              Batal
            </Button>
            <Button fullWidth onClick={handleAddCategory} loading={catLoading}>
              Simpan
            </Button>
          </div>
        }
      >
        <form onSubmit={handleAddCategory} className="space-y-4">
          <Input
            label="Nama Kategori"
            placeholder="Contoh: Belanja Bumbu / Gaji Karyawan"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            autoFocus
          />

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-stone-600">Jenis Kategori</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setNewCatType('expense')}
                className={[
                  'p-2.5 rounded-xl border text-xs font-semibold text-center transition-all',
                  newCatType === 'expense'
                    ? 'border-expense-default bg-expense-light/50 text-expense-dark'
                    : 'border-stone-200 text-stone-600',
                ].join(' ')}
              >
                Uang Keluar
              </button>
              <button
                type="button"
                onClick={() => setNewCatType('income')}
                className={[
                  'p-2.5 rounded-xl border text-xs font-semibold text-center transition-all',
                  newCatType === 'income'
                    ? 'border-income-default bg-income-light/50 text-income-dark'
                    : 'border-stone-200 text-stone-600',
                ].join(' ')}
              >
                Uang Masuk
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  )
}
