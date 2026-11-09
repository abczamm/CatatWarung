import { useState, useMemo } from 'react'
import { NumberKeypad } from '@/components/ui/NumberKeypad'
import { Button } from '@/components/ui/Button'
import { useBusiness } from '@/hooks/useBusiness'
import { useAuth } from '@/features/auth/useAuth'
import { useLiveCategories } from './useLiveCategories'
import { createTransaction } from '@/lib/db/transactionRepo'
import type { TransactionType } from '@/lib/supabase/types'

export default function CatatCepatPage() {
  const { current } = useBusiness()
  const { user } = useAuth()
  const [activeType, setActiveType] = useState<TransactionType>('income')
  const [amountStr, setAmountStr] = useState('0')
  const [selectedCatId, setSelectedCatId] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  // Ambil kategori yang cocok dengan tipe aktif
  const { categories } = useLiveCategories(current?.id, activeType)

  // Auto-select kategori pertama saat daftar kategori tersedia/berganti tipe
  useMemo(() => {
    if (categories.length > 0 && !selectedCatId) {
      setSelectedCatId(categories[0].id)
    }
  }, [categories, selectedCatId])

  const handleTypeChange = (type: TransactionType) => {
    setActiveType(type)
    setSelectedCatId(null)
  }

  const handleSave = async () => {
    const amount = parseInt(amountStr, 10)
    if (amount <= 0) {
      alert('Nominal harus lebih dari Rp 0')
      return
    }

    if (!current || !user) return

    setSaving(true)
    try {
      await createTransaction({
        business_id: current.id,
        created_by: user.id,
        type: activeType,
        amount,
        category_id: selectedCatId,
        note: note.trim() || null,
      })

      // Reset form
      setAmountStr('0')
      setNote('')
      setToastMessage(
        activeType === 'income'
          ? 'Uang masuk berhasil dicatat!'
          : activeType === 'expense'
            ? 'Uang keluar berhasil dicatat!'
            : 'Ambil pribadi berhasil dicatat!'
      )
      setTimeout(() => setToastMessage(null), 3000)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-3 space-y-4">
      {/* Toast Notifikasi Berhasil */}
      {toastMessage && (
        <div className="p-3 bg-income-light text-income-dark rounded-xl text-center text-sm font-semibold animate-fade-in shadow-sm">
          ✓ {toastMessage}
        </div>
      )}

      {/* Pilihan 3 Tipe Transaksi */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => handleTypeChange('income')}
          className={[
            'h-12 rounded-xl font-bold text-sm transition-all',
            activeType === 'income'
              ? 'bg-income-default text-white shadow-md shadow-green-600/20'
              : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50',
          ].join(' ')}
        >
          + Uang Masuk
        </button>

        <button
          type="button"
          onClick={() => handleTypeChange('expense')}
          className={[
            'h-12 rounded-xl font-bold text-sm transition-all',
            activeType === 'expense'
              ? 'bg-expense-default text-white shadow-md shadow-red-600/20'
              : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50',
          ].join(' ')}
        >
          - Uang Keluar
        </button>

        <button
          type="button"
          onClick={() => handleTypeChange('personal_withdrawal')}
          className={[
            'h-12 rounded-xl font-bold text-xs transition-all',
            activeType === 'personal_withdrawal'
              ? 'bg-brand-500 text-white shadow-md shadow-orange-500/20'
              : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50',
          ].join(' ')}
        >
          Ambil Pribadi
        </button>
      </div>

      {/* Keypad Display & Tombol */}
      <div className="bg-white rounded-3xl border border-stone-100 shadow-sm p-3">
        <NumberKeypad value={amountStr} onChange={setAmountStr} />
      </div>

      {/* Pilihan Kategori */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider">
          Kategori
        </label>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => {
            const isSelected = selectedCatId === c.id
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCatId(c.id)}
                className={[
                  'px-3.5 py-2 rounded-xl text-xs font-semibold transition-all',
                  isSelected
                    ? activeType === 'income'
                      ? 'bg-income-default text-white shadow-sm'
                      : activeType === 'expense'
                        ? 'bg-expense-default text-white shadow-sm'
                        : 'bg-brand-500 text-white shadow-sm'
                    : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-50',
                ].join(' ')}
              >
                {c.name}
              </button>
            )
          })}
        </div>
      </div>

      {/* Catatan Tambahan (Opsional) */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-stone-500 uppercase tracking-wider">
          Catatan (opsional)
        </label>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Contoh: Pembeli bawa wadah sendiri / diskon"
          className="w-full h-11 px-3.5 rounded-xl border border-stone-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {/* Tombol Simpan Besar */}
      <Button
        size="lg"
        fullWidth
        onClick={handleSave}
        loading={saving}
        disabled={parseInt(amountStr, 10) <= 0}
        variant={activeType === 'expense' ? 'danger' : 'primary'}
        className={
          activeType === 'income'
            ? '!bg-income-default hover:!bg-income-dark !shadow-lg !shadow-green-600/20'
            : activeType === 'expense'
              ? '!bg-expense-default hover:!bg-expense-dark !shadow-lg !shadow-red-600/20'
              : '!bg-brand-500 hover:!bg-brand-600 !shadow-lg !shadow-brand-500/20'
        }
      >
        Simpan Transaksi
      </Button>
    </div>
  )
}
