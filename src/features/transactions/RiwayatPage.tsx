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
    <div className="max-w-md mx-auto px-4 py-3 space-y-4">
      {/* Kartu Ringkasan Periode */}
      <div className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
          <span>RINGKASAN PERIODE</span>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as typeof dateRange)}
            className="bg-stone-50 border border-stone-200 rounded-lg px-2 py-1 text-xs text-stone-700 focus:outline-none"
          >
            <option value="today">Hari Ini</option>
            <option value="7days">7 Hari Terakhir</option>
            <option value="month">Bulan Ini</option>
            <option value="all">Semua Riwayat</option>
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="bg-income-light/50 rounded-xl p-3">
            <span className="text-xs text-income-dark font-medium block">Total Masuk</span>
            <span className="text-lg font-bold text-income-dark block truncate">
              {formatRupiah(totalIncome)}
            </span>
          </div>

          <div className="bg-expense-light/50 rounded-xl p-3">
            <span className="text-xs text-expense-dark font-medium block">Total Keluar</span>
            <span className="text-lg font-bold text-expense-dark block truncate">
              {formatRupiah(totalExpense)}
            </span>
          </div>
        </div>
      </div>

      {/* Filter Tipe Transaksi */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {[
          { id: 'all', label: 'Semua' },
          { id: 'income', label: 'Uang Masuk' },
          { id: 'expense', label: 'Uang Keluar' },
          { id: 'personal_withdrawal', label: 'Ambil Pribadi' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setFilterType(t.id as typeof filterType)}
            className={[
              'px-3 py-1.5 rounded-full font-semibold shrink-0 transition-colors',
              filterType === t.id
                ? 'bg-stone-900 text-white'
                : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50',
            ].join(' ')}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filter Kategori jika ada */}
      {categories.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <button
            onClick={() => setSelectedCatId('all')}
            className={[
              'px-2.5 py-1 rounded-lg shrink-0 text-xs font-medium',
              selectedCatId === 'all'
                ? 'bg-brand-500 text-white font-semibold'
                : 'bg-stone-100 text-stone-600 hover:bg-stone-200',
            ].join(' ')}
          >
            Semua Kategori
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCatId(c.id)}
              className={[
                'px-2.5 py-1 rounded-lg shrink-0 text-xs font-medium',
                selectedCatId === c.id
                  ? 'bg-brand-500 text-white font-semibold'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200',
              ].join(' ')}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {/* Daftar Transaksi Dikelompokkan per Tanggal */}
      {groupedTransactions.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-stone-100 p-6">
          <p className="text-stone-400 text-sm">Belum ada transaksi di periode ini</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedTransactions.map((group) => (
            <div key={group.dateLabel} className="space-y-2">
              <span className="text-xs font-bold text-stone-400 px-1 uppercase tracking-wide">
                {group.dateLabel}
              </span>

              <div className="bg-white rounded-2xl border border-stone-100 shadow-sm divide-y divide-stone-100 overflow-hidden">
                {group.items.map((tx) => {
                  const catName = tx.category_id ? catMap.get(tx.category_id) : null
                  const isIncome = tx.type === 'income'
                  const isPersonal = tx.type === 'personal_withdrawal'

                  return (
                    <div
                      key={tx.id}
                      className="p-3.5 flex items-center justify-between gap-3 hover:bg-stone-50/50 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-stone-900 text-sm truncate">
                            {catName ?? (isPersonal ? 'Ambil Pribadi' : isIncome ? 'Pemasukan' : 'Pengeluaran')}
                          </span>
                          {isPersonal && (
                            <Badge variant="warning" className="text-[10px]">Pribadi</Badge>
                          )}
                        </div>
                        {tx.note && (
                          <p className="text-xs text-stone-500 truncate mt-0.5">{tx.note}</p>
                        )}
                        <span className="text-[11px] text-stone-400 mt-1 block">
                          {formatDateShort(tx.transaction_at)}
                        </span>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={[
                            'font-bold text-base block',
                            isIncome
                              ? 'text-income-default'
                              : isPersonal
                                ? 'text-brand-600'
                                : 'text-expense-default',
                          ].join(' ')}
                        >
                          {isIncome ? '+' : '-'}{formatRupiah(tx.amount)}
                        </span>

                        {canModify && (
                          <div className="flex items-center justify-end gap-2 mt-1">
                            <button
                              onClick={() => handleOpenEdit(tx)}
                              className="text-xs text-stone-400 hover:text-stone-700 underline"
                            >
                              Ubah
                            </button>
                            <button
                              onClick={() => setDeletingId(tx.id)}
                              className="text-xs text-expense-default hover:text-expense-dark underline"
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
        title="Ubah Transaksi"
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
        <div className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-stone-600">Nominal (Rp)</label>
            <input
              type="number"
              value={editAmount}
              onChange={(e) => setEditAmount(e.target.value)}
              className="w-full h-12 px-3.5 mt-1 rounded-xl border border-stone-200 text-lg font-bold focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-stone-600">Catatan</label>
            <input
              type="text"
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              placeholder="Catatan tambahan"
              className="w-full h-11 px-3.5 mt-1 rounded-xl border border-stone-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </div>
      </Modal>

      {/* Modal Konfirmasi Hapus */}
      <Modal
        open={deletingId !== null}
        onClose={() => setDeletingId(null)}
        title="Hapus Transaksi?"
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
        <p className="text-sm text-stone-600">
          Transaksi yang dihapus tidak akan dihitung lagi dalam laporan kas. Tindakan ini tidak dapat dibatalkan.
        </p>
      </Modal>
    </div>
  )
}
