import { useState, useEffect } from 'react'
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
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Ambil kategori yang cocok dengan tipe aktif
  const { categories } = useLiveCategories(current?.id, activeType)

  // Auto-select kategori pertama saat daftar kategori tersedia/berganti tipe
  useEffect(() => {
    if (categories.length > 0 && !selectedCatId) {
      setSelectedCatId(categories[0].id)
    }
  }, [categories, selectedCatId])

  const handleTypeChange = (type: TransactionType) => {
    setActiveType(type)
    setSelectedCatId(null)
    setErrorMessage(null)
  }

  const handleSave = async () => {
    const amount = parseInt(amountStr, 10)
    if (isNaN(amount) || amount <= 0) {
      setErrorMessage('Nominal transaksi harus lebih dari Rp 0')
      return
    }

    if (!current || !user) return

    setErrorMessage(null)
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
    <div className="max-w-md mx-auto px-4 py-3.5 space-y-4">
      {/* Toast Notifikasi Berhasil / Error */}
      {toastMessage && (
        <div
          role="status"
          className="p-3 bg-income-light border border-income-default/30 text-income-dark rounded-xl text-center text-xs font-bold animate-fade-in shadow-2xs"
        >
          ✓ {toastMessage}
        </div>
      )}
      {errorMessage && (
        <div
          role="alert"
          className="p-3 bg-expense-light border border-expense-default/30 text-expense-dark rounded-xl text-center text-xs font-bold shadow-2xs"
        >
          {errorMessage}
        </div>
      )}

      {/* Segmented Control 3 Tipe Transaksi */}
      <div className="grid grid-cols-3 gap-1.5 p-1 bg-stone-200/70 border border-stone-300/60 rounded-xl">
        <button
          type="button"
          onClick={() => handleTypeChange('income')}
          className={[
            'h-10 rounded-lg font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-1',
            activeType === 'income'
              ? 'bg-income-default text-white shadow-xs border border-income-dark'
              : 'text-stone-700 hover:text-stone-900 hover:bg-stone-100/50',
          ].join(' ')}
        >
          <span>+</span> Masuk
        </button>

        <button
          type="button"
          onClick={() => handleTypeChange('expense')}
          className={[
            'h-10 rounded-lg font-bold text-xs transition-all cursor-pointer flex items-center justify-center gap-1',
            activeType === 'expense'
              ? 'bg-expense-default text-white shadow-xs border border-expense-dark'
              : 'text-stone-700 hover:text-stone-900 hover:bg-stone-100/50',
          ].join(' ')}
        >
          <span>-</span> Keluar
        </button>

        <button
          type="button"
          onClick={() => handleTypeChange('personal_withdrawal')}
          className={[
            'h-10 rounded-lg font-bold text-xs transition-all cursor-pointer flex items-center justify-center',
            activeType === 'personal_withdrawal'
              ? 'bg-brand-600 text-white shadow-xs border border-brand-700'
              : 'text-stone-700 hover:text-stone-900 hover:bg-stone-100/50',
          ].join(' ')}
        >
          Prive
        </button>
      </div>

      {/* Container Keypad & Display */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs overflow-hidden">
        <NumberKeypad value={amountStr} onChange={setAmountStr} />
      </div>

      {/* Pilihan Kategori */}
      <div className="space-y-1.5 bg-white p-3.5 rounded-2xl border border-stone-200 shadow-2xs">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">
            Pos Kategori
          </label>
          <span className="text-[11px] text-stone-400">
            {categories.length} tersedia
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {categories.map((c) => {
            const isSelected = selectedCatId === c.id
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCatId(c.id)}
                className={[
                  'px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer',
                  isSelected
                    ? activeType === 'income'
                      ? 'bg-income-default text-white shadow-2xs'
                      : activeType === 'expense'
                        ? 'bg-expense-default text-white shadow-2xs'
                        : 'bg-brand-600 text-white shadow-2xs'
                    : 'bg-stone-100 border border-stone-200/80 text-stone-700 hover:bg-stone-200/70',
                ].join(' ')}
              >
                {c.name}
              </button>
            )
          })}
        </div>
      </div>

      {/* Catatan Tambahan (Opsional) */}
      <div className="space-y-1 bg-white p-3.5 rounded-2xl border border-stone-200 shadow-2xs">
        <label className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block">
          Catatan Tambahan (Opsional)
        </label>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Contoh: Nota #014 / langganan bawa wadah sendiri"
          className="w-full h-10 px-3 rounded-xl border border-stone-300 bg-stone-50/50 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-600 focus:bg-white transition-all"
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
            ? '!bg-income-default hover:!bg-income-dark !border-income-dark shadow-xs'
            : activeType === 'expense'
              ? '!bg-expense-default hover:!bg-expense-dark !border-expense-dark shadow-xs'
              : '!bg-brand-600 hover:!bg-brand-700 !border-brand-800 shadow-xs'
        }
      >
        Simpan Transaksi ({activeType === 'income' ? 'Masuk' : activeType === 'expense' ? 'Keluar' : 'Prive'})
      </Button>
    </div>
  )
}
