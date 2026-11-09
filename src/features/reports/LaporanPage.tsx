import { useState, useMemo } from 'react'
import { useBusiness } from '@/hooks/useBusiness'
import { useLiveTransactions } from '@/features/transactions/useLiveTransactions'
import { useLiveCategories } from '@/features/transactions/useLiveCategories'
import { formatRupiah } from '@/utils/currency'
import { ProfitLossChart } from './ProfitLossChart'
import { exportMonthlyReportPdf } from './pdfExport'
import { Button } from '@/components/ui/Button'

export default function LaporanPage() {
  const { current, currentRole } = useBusiness()
  const [period, setPeriod] = useState<'this_month' | 'last_month' | 'year'>('this_month')
  const [exporting, setExporting] = useState(false)

  const isStaff = currentRole === 'staff'

  // Hitung rentang tanggal
  const { start, end, label } = useMemo(() => {
    const now = new Date()
    if (period === 'this_month') {
      const s = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
      const e = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString()
      const l = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
      return { start: s, end: e, label: l }
    }
    if (period === 'last_month') {
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString()
      const e = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59).toISOString()
      const d = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const l = d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
      return { start: s, end: e, label: l }
    }
    // year
    const s = new Date(now.getFullYear(), 0, 1).toISOString()
    const e = new Date(now.getFullYear(), 11, 31, 23, 59, 59).toISOString()
    return { start: s, end: e, label: `Tahun ${now.getFullYear()}` }
  }, [period])

  const { transactions } = useLiveTransactions(current?.id, {
    startDate: start,
    endDate: end,
  })

  const { categories } = useLiveCategories(current?.id)
  const catMap = useMemo(() => {
    const m = new Map<string, string>()
    categories.forEach((c) => m.set(c.id, c.name))
    return m
  }, [categories])

  // Kalkulasi agregat
  const { totalIncome, totalExpense, personalWithdrawal, expenseByCat } = useMemo(() => {
    let inc = 0
    let exp = 0
    let pers = 0
    const catTotals: Record<string, number> = {}

    transactions.forEach((tx) => {
      if (tx.type === 'income') {
        inc += tx.amount
      } else if (tx.type === 'expense') {
        exp += tx.amount
        const catName = tx.category_id ? catMap.get(tx.category_id) ?? 'Lainnya' : 'Lainnya'
        catTotals[catName] = (catTotals[catName] ?? 0) + tx.amount
      } else if (tx.type === 'personal_withdrawal') {
        pers += tx.amount
      }
    })

    return {
      totalIncome: inc,
      totalExpense: exp,
      personalWithdrawal: pers,
      expenseByCat: Object.entries(catTotals).sort((a, b) => b[1] - a[1]),
    }
  }, [transactions, catMap])

  const netProfit = totalIncome - totalExpense
  const isProfitable = netProfit >= 0

  const handleExportPdf = () => {
    if (!current) return
    setExporting(true)
    try {
      exportMonthlyReportPdf({
        businessName: current.name,
        businessType: current.type,
        periodLabel: label,
        totalIncome,
        totalExpense,
        netProfit,
        personalWithdrawal,
        transactions,
        categoryMap: catMap,
      })
    } finally {
      setExporting(false)
    }
  }

  // Jika Staff: Tampilkan blokir akses (sesuai matriks izin peran)
  if (isStaff) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-stone-200/80 text-stone-500 mx-auto flex items-center justify-center">
          <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <h2 className="text-lg font-bold text-stone-800">Akses Terbatas</h2>
        <p className="text-stone-500 text-xs max-w-xs mx-auto">
          Laporan keuangan dan ekspor PDF hanya dapat diakses oleh Pemilik (Owner) dan Pengelola (Manager).
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto px-4 py-3.5 space-y-4">
      {/* Pilihan Periode & Tombol Ekspor PDF */}
      <div className="flex items-center justify-between gap-2">
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as typeof period)}
          className="bg-white border border-stone-300 rounded-xl px-3 py-1.5 text-xs font-bold text-stone-800 shadow-2xs focus:outline-none focus:border-brand-600 cursor-pointer"
        >
          <option value="this_month">Bulan Ini</option>
          <option value="last_month">Bulan Lalu</option>
          <option value="year">Tahun Ini</option>
        </select>

        <Button size="sm" variant="secondary" onClick={handleExportPdf} loading={exporting}>
          <svg className="w-3.5 h-3.5 mr-1 text-stone-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Unduh Laporan PDF
        </Button>
      </div>

      {/* Kartu Untung Bersih (Hero Laporan) — No gradient slop, solid ledger frame */}
      <div
        className={[
          'rounded-2xl p-5 text-center shadow-2xs border bg-white',
          isProfitable ? 'border-income-default/40' : 'border-expense-default/40',
        ].join(' ')}
      >
        <span className="text-[11px] font-bold text-stone-500 uppercase tracking-wider block mb-1">
          {label}
        </span>
        <h2 className="text-xs font-bold text-stone-700 uppercase tracking-wider">
          {isProfitable ? 'Untung Usaha Bersih' : 'Rugi Usaha'}
        </h2>
        <p
          className={[
            'text-3xl font-black mt-1.5 tracking-tight tabular-nums',
            isProfitable ? 'text-income-dark' : 'text-expense-dark',
          ].join(' ')}
        >
          {formatRupiah(Math.abs(netProfit))}
        </p>
        <p className="text-xs text-stone-600 mt-2">
          {isProfitable
            ? 'Arus kas positif: Pemasukan menutup seluruh pengeluaran operasional.'
            : 'Perhatian: Pengeluaran periode ini lebih besar daripada pemasukan.'}
        </p>
      </div>

      {/* Rincian Masuk vs Keluar vs Ambil Pribadi */}
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-white rounded-2xl p-3.5 border border-stone-200 shadow-2xs">
          <span className="text-[11px] text-stone-500 font-bold uppercase tracking-wider block">Total Masuk</span>
          <span className="text-lg font-black text-income-default block mt-1 truncate tabular-nums">
            {formatRupiah(totalIncome)}
          </span>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-stone-200 shadow-2xs">
          <span className="text-[11px] text-stone-500 font-bold uppercase tracking-wider block">Total Keluar</span>
          <span className="text-lg font-black text-expense-default block mt-1 truncate tabular-nums">
            {formatRupiah(totalExpense)}
          </span>
        </div>

        <div className="col-span-2 bg-stone-100/80 rounded-2xl p-3.5 border border-stone-200 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-stone-800 block">Ambil Pribadi (Prive)</span>
            <span className="text-[11px] text-stone-500">Kebutuhan keluarga terpisah dari laba toko</span>
          </div>
          <span className="text-sm font-black text-brand-700 tabular-nums">
            {formatRupiah(personalWithdrawal)}
          </span>
        </div>
      </div>

      {/* Visual Grafik Perbandingan */}
      <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-2xs space-y-2">
        <h3 className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">
          Perbandingan Arus Kas
        </h3>
        <ProfitLossChart
          income={totalIncome}
          expense={totalExpense}
          personal={personalWithdrawal}
        />
      </div>

      {/* Pengeluaran per Kategori */}
      {expenseByCat.length > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-2xs space-y-3">
          <h3 className="text-[11px] font-bold text-stone-500 uppercase tracking-wider">
            Pos Pengeluaran Terbesar
          </h3>
          <div className="space-y-2.5">
            {expenseByCat.map(([catName, amount]) => {
              const pct = totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0
              return (
                <div key={catName} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span className="text-stone-700">{catName}</span>
                    <span className="text-stone-900 tabular-nums">{formatRupiah(amount)} ({pct}%)</span>
                  </div>
                  <div className="h-1.5 w-full bg-stone-100 rounded-full overflow-hidden border border-stone-200/50">
                    <div
                      className="h-full bg-expense-default rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
