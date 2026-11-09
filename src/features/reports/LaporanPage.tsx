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
        <div className="w-16 h-16 rounded-2xl bg-stone-100 text-stone-400 mx-auto flex items-center justify-center">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-stone-800">Akses Terbatas</h2>
        <p className="text-stone-500 text-sm max-w-xs mx-auto">
          Laporan keuangan dan ekspor PDF hanya dapat diakses oleh Pemilik (Owner) dan Pengelola (Manager).
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-md mx-auto px-4 py-3 space-y-4">
      {/* Pilihan Periode & Tombol Ekspor PDF */}
      <div className="flex items-center justify-between gap-2">
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as typeof period)}
          className="bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs font-bold text-stone-800 shadow-sm focus:outline-none"
        >
          <option value="this_month">Bulan Ini</option>
          <option value="last_month">Bulan Lalu</option>
          <option value="year">Tahun Ini</option>
        </select>

        <Button size="sm" variant="secondary" onClick={handleExportPdf} loading={exporting}>
          <svg className="w-4 h-4 mr-1 text-stone-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          Unduh PDF
        </Button>
      </div>

      {/* Kartu Untung Bersih (Hero Laporan) */}
      <div
        className={[
          'rounded-3xl p-5 text-center shadow-sm border',
          isProfitable
            ? 'bg-gradient-to-b from-income-light/60 to-white border-green-200'
            : 'bg-gradient-to-b from-expense-light/60 to-white border-red-200',
        ].join(' ')}
      >
        <span className="text-xs font-bold text-stone-500 uppercase tracking-wider block mb-1">
          {label}
        </span>
        <h2 className="text-sm font-semibold text-stone-700">
          {isProfitable ? 'Untung Usaha' : 'Rugi Usaha'}
        </h2>
        <p
          className={[
            'text-3xl font-extrabold mt-1 tracking-tight',
            isProfitable ? 'text-income-dark' : 'text-expense-dark',
          ].join(' ')}
        >
          {formatRupiah(Math.abs(netProfit))}
        </p>
        <p className="text-xs text-stone-500 mt-2">
          {isProfitable
            ? '🎉 Selamat! Pemasukanmu lebih besar dari pengeluaran.'
            : 'Pengeluaran bulan ini melebihi pemasukan usaha.'}
        </p>
      </div>

      {/* Rincian Masuk vs Keluar vs Ambil Pribadi */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-white rounded-2xl p-3.5 border border-stone-100 shadow-sm">
          <span className="text-xs text-stone-400 font-medium block">Total Pemasukan</span>
          <span className="text-lg font-bold text-income-default block mt-0.5 truncate">
            {formatRupiah(totalIncome)}
          </span>
        </div>

        <div className="bg-white rounded-2xl p-3.5 border border-stone-100 shadow-sm">
          <span className="text-xs text-stone-400 font-medium block">Total Pengeluaran</span>
          <span className="text-lg font-bold text-expense-default block mt-0.5 truncate">
            {formatRupiah(totalExpense)}
          </span>
        </div>

        <div className="col-span-2 bg-stone-50 rounded-2xl p-3.5 border border-stone-200/70 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-stone-700 block">Ambil Pribadi (Prive)</span>
            <span className="text-[11px] text-stone-400">Tidak mengurangi laba usaha</span>
          </div>
          <span className="text-base font-bold text-brand-600">
            {formatRupiah(personalWithdrawal)}
          </span>
        </div>
      </div>

      {/* Visual Grafik Perbandingan */}
      <div className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm space-y-2">
        <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wide">
          Grafik Perbandingan
        </h3>
        <ProfitLossChart
          income={totalIncome}
          expense={totalExpense}
          personal={personalWithdrawal}
        />
      </div>

      {/* Pengeluaran per Kategori */}
      {expenseByCat.length > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm space-y-3">
          <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wide">
            Pos Pengeluaran Terbesar
          </h3>
          <div className="space-y-2">
            {expenseByCat.map(([catName, amount]) => {
              const pct = totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0
              return (
                <div key={catName} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-stone-700">{catName}</span>
                    <span className="text-stone-900 font-semibold">{formatRupiah(amount)} ({pct}%)</span>
                  </div>
                  <div className="h-2 w-full bg-stone-100 rounded-full overflow-hidden">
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
