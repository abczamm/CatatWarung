import { useState, useMemo } from 'react'
import { useBusiness } from '@/hooks/useBusiness'
import { useAuth } from '@/features/auth/useAuth'
import { useLiveTransactions } from './useLiveTransactions'
import { useLiveCategories } from './useLiveCategories'
import { formatRupiah } from '@/utils/currency'
import { formatDate, formatDateShort } from '@/utils/date'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { deleteTransaction, updateTransaction } from '@/lib/db/transactionRepo'
import type { LocalTransaction } from '@/lib/db'

export default function RiwayatPage() {
  const { current, currentRole } = useBusiness()
  const { user } = useAuth()
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense' | 'personal_withdrawal'>('all')
  const [selectedCatId, setSelectedCatId] = useState<string>('all')
  const [dateRange, setDateRange] = useState<'today' | '7days' | 'month' | 'all'>('month')

  // Modal edit/hapus
  const [editingTx, setEditingTx] = useState<LocalTransaction | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [editAmount, setEditAmount] = useState('')
  const [editNote, setEditNote] = useState('')
  const [actionLoading, setActionLoading] = useState(false)

  const isStaff = currentRole === 'staff'
  const canModify = currentRole === 'owner' || currentRole === 'manager'

  // Hitung filter range tanggal
  const dateFilter = useMemo(() => {
    const now = new Date()
    if (dateRange === 'today') {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString()
      return { startDate: start }
    }
    if (dateRange === '7days') {
      const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
      return { startDate: start }
    }
    if (dateRange === 'month') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
      return { startDate: start }
    }
    return {}
  }, [dateRange])

  const { transactions } = useLiveTransactions(current?.id, {
    type: filterType,
    categoryId: selectedCatId === 'all' ? undefined : selectedCatId,
    startDate: dateFilter.startDate,
  })

  const { categories } = useLiveCategories(current?.id)
  const catMap = useMemo(() => {
    const map = new Map<string, string>()
    categories.forEach((c) => map.set(c.id, c.name))
    return map
  }, [categories])

  // Filter khusus staff: hanya tampilkan transaksinya sendiri
  const visibleTransactions = useMemo(() => {
    if (isStaff && user) {
      return transactions.filter((tx) => tx.created_by === user.id)
    }
    return transactions
  }, [transactions, isStaff, user])

  // Hitung total masuk, keluar, dan selisih
  const { totalIncome, totalExpense } = useMemo(() => {
    let inc = 0
    let exp = 0
    visibleTransactions.forEach((tx) => {
      if (tx.type === 'income') inc += tx.amount
      else if (tx.type === 'expense') exp += tx.amount
    })
    return { totalIncome: inc, totalExpense: exp }
  }, [visibleTransactions])

  // Kelompokkan transaksi per tanggal
  const groupedTransactions = useMemo(() => {
    const groups: { dateLabel: string; items: LocalTransaction[] }[] = []
    let currentDate = ''
    let currentGroup: LocalTransaction[] = []

    visibleTransactions.forEach((tx) => {
      const d = formatDate(tx.transaction_at)
      if (d !== currentDate) {
        if (currentGroup.length > 0) {
          groups.push({ dateLabel: currentDate, items: currentGroup })
        }
        currentDate = d
        currentGroup = [tx]
      } else {
        currentGroup.push(tx)
      }
    })

    if (currentGroup.length > 0) {
      groups.push({ dateLabel: currentDate, items: currentGroup })
    }

    return groups
  }, [visibleTransactions])

  const handleOpenEdit = (tx: LocalTransaction) => {
    if (!canModify) return
    setEditingTx(tx)
    setEditAmount(String(tx.amount))
    setEditNote(tx.note ?? '')
  }

  const handleSaveEdit = async () => {
    if (!editingTx) return
    const amount = parseInt(editAmount, 10)
    if (isNaN(amount) || amount <= 0) {
      alert('Nominal harus lebih dari 0')
      return
    }

    setActionLoading(true)
    try {
      await updateTransaction(editingTx.id, {
        amount,
        note: editNote.trim() || null,
      })
      setEditingTx(null)
    } finally {
      setActionLoading(false)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingId) return
    setActionLoading(true)
    try {
      await deleteTransaction(deletingId)
      setDeletingId(null)
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-3.5 space-y-4">
      {/* Kartu Ringkasan Periode */}
      <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-2xs space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-stone-600">
          <span className="uppercase tracking-wider text-[11px] text-stone-500">Buku Kas Toko</span>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
            className="bg-stone-100 border border-stone-200 rounded-lg px-2.5 py-1 text-xs text-stone-800 font-bold focus:outline-none cursor-pointer"
          >
            <option value="today">Hari Ini</option>
            <option value="7days">7 Hari Terakhir</option>
            <option value="month">Bulan Ini</option>
            <option value="all">Semua Riwayat</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <div className="bg-income-light/60 border border-income-default/20 rounded-xl p-3">
            <span className="text-[11px] text-income-dark font-bold uppercase tracking-wider block">Masuk</span>
            <span className="text-base font-black text-income-dark block truncate tabular-nums mt-0.5">
              {formatRupiah(totalIncome)}
            </span>
          </div>

          <div className="bg-expense-light/60 border border-expense-default/20 rounded-xl p-3">
            <span className="text-[11px] text-expense-dark font-bold uppercase tracking-wider block">Keluar</span>
            <span className="text-base font-black text-expense-dark block truncate tabular-nums mt-0.5">
              {formatRupiah(totalExpense)}
            </span>
          </div>
        </div>
      </div>

      {/* Segmented Filter Tipe Transaksi */}
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5 text-xs">
        {[
          { id: 'all', label: 'Semua' },
          { id: 'income', label: 'Masuk' },
          { id: 'expense', label: 'Keluar' },
          { id: 'personal_withdrawal', label: 'Prive' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setFilterType(t.id as typeof filterType)}
            className={[
              'px-3.5 py-1.5 rounded-lg font-bold shrink-0 transition-all cursor-pointer',
              filterType === t.id
                ? 'bg-stone-900 text-white shadow-2xs'
                : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50',
            ].join(' ')}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filter Kategori bila ada */}
      {categories.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs">
          <button
            onClick={() => setSelectedCatId('all')}
            className={[
              'px-2.5 py-1 rounded-md shrink-0 text-xs font-bold transition-all cursor-pointer',
              selectedCatId === 'all'
                ? 'bg-brand-600 text-white'
                : 'bg-stone-200/80 text-stone-700 hover:bg-stone-300',
            ].join(' ')}
          >
            Semua Pos
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCatId(c.id)}
              className={[
                'px-2.5 py-1 rounded-md shrink-0 text-xs font-bold transition-all cursor-pointer',
                selectedCatId === c.id
                  ? 'bg-brand-600 text-white'
                  : 'bg-stone-200/80 text-stone-700 hover:bg-stone-300',
              ].join(' ')}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* Daftar Transaksi Dikelompokkan per Tanggal */}
      {groupedTransactions.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-stone-200 p-6 shadow-2xs">
          <p className="text-stone-400 text-xs font-semibold">Belum ada transaksi di periode ini</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {groupedTransactions.map((group) => (
            <div key={group.dateLabel} className="space-y-1.5">
              <span className="text-[11px] font-bold text-stone-500 px-1 uppercase tracking-wider">
                {group.dateLabel}
              </span>

              <div className="bg-white rounded-2xl border border-stone-200 shadow-2xs divide-y divide-stone-100 overflow-hidden">
                {group.items.map((tx) => {
                  const catName = tx.category_id ? catMap.get(tx.category_id) : null
                  const isIncome = tx.type === 'income'
                  const isPersonal = tx.type === 'personal_withdrawal'

                  return (
                    <div
                      key={tx.id}
                      className="p-3.5 flex items-center justify-between gap-3 hover:bg-stone-50/60 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-stone-900 text-xs truncate">
                            {catName ?? (isPersonal ? 'Ambil Pribadi (Prive)' : isIncome ? 'Pemasukan' : 'Pengeluaran')}
                          </span>
                          {isPersonal && (
                            <Badge variant="warning" className="text-[10px]">Prive</Badge>
                          )}
                        </div>
                        {tx.note && (
                          <p className="text-xs text-stone-600 truncate mt-0.5">{tx.note}</p>
                        )}
                        <span className="text-[11px] text-stone-400 mt-1 block tabular-nums">
                          {formatDateShort(tx.transaction_at)}
                        </span>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={[
                            'font-black text-sm block tabular-nums',
                            isIncome
                              ? 'text-income-default'
                              : isPersonal
                                ? 'text-brand-700'
                                : 'text-expense-default',
                          ].join(' ')}
                        >
                          {isIncome ? '+' : '-'}{formatRupiah(tx.amount)}
                        </span>

                        {canModify && (
                          <div className="flex items-center justify-end gap-2.5 mt-1">
                            <button
                              onClick={() => handleOpenEdit(tx)}
                              className="text-[11px] font-semibold text-stone-500 hover:text-stone-800 underline cursor-pointer"
                            >
                              Ubah
                            </button>
                            <button
                              onClick={() => setDeletingId(tx.id)}
                              className="text-[11px] font-semibold text-expense-default hover:text-expense-dark underline cursor-pointer"
                            >
                              Hapus
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Edit Transaksi */}
      <Modal
        open={editingTx !== null}
        onClose={() => setEditingTx(null)}
        title="Ubah Rincian Transaksi"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setEditingTx(null)}>
              Batal
            </Button>
            <Button fullWidth onClick={handleSaveEdit} loading={actionLoading}>
              Simpan Perubahan
            </Button>
          </div>
        }
      >
        <div className="space-y-3.5">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-stone-700 tracking-tight">Nominal (Rp)</label>
            <input
              type="number"
              value={editAmount}
              onChange={(e) => setEditAmount(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-stone-300 text-base font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-600 tabular-nums shadow-2xs"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-stone-700 tracking-tight">Catatan Transaksi</label>
            <input
              type="text"
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="Catatan tambahan"
              className="w-full h-11 px-3.5 rounded-xl border border-stone-300 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-600 shadow-2xs"
            />
          </div>
        </div>
      </Modal>

      {/* Modal Konfirmasi Hapus */}
      <Modal
        open={deletingId !== null}
        onClose={() => setDeletingId(null)}
        title="Hapus Transaksi Ini?"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setDeletingId(null)}>
              Batal
            </Button>
            <Button variant="danger" fullWidth onClick={handleConfirmDelete} loading={actionLoading}>
              Ya, Hapus
            </Button>
          </div>
        }
      >
        <p className="text-xs text-stone-600">
          Transaksi yang dihapus tidak akan dihitung lagi dalam buku kas toko.
        </p>
      </Modal>
    </div>
  )
}
