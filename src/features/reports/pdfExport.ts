import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { formatRupiah } from '@/utils/currency'
import { formatDate } from '@/utils/date'
import type { LocalTransaction } from '@/lib/db'

export interface GeneratePdfParams {
  businessName: string
  businessType: string
  periodLabel: string
  totalIncome: number
  totalExpense: number
  netProfit: number
  personalWithdrawal: number
  transactions: LocalTransaction[]
  categoryMap: Map<string, string>
}

export function exportMonthlyReportPdf(params: GeneratePdfParams) {
  const doc = new jsPDF()

  // Kop Usaha
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.setTextColor(249, 115, 22) // Brand Orange
  doc.text(params.businessName.toUpperCase(), 14, 20)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(100, 100, 100)
  doc.text(`Jenis Usaha: ${params.businessType} | Dicetak: ${formatDate(new Date())}`, 14, 26)
  doc.text(`Periode Laporan: ${params.periodLabel}`, 14, 31)

  // Garis pemisah
  doc.setDrawColor(220, 220, 220)
  doc.setLineWidth(0.5)
  doc.line(14, 35, 196, 35)

  // Kotak Ringkasan Untung Rugi
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(30, 30, 30)
  doc.text('RINGKASAN KEUANGAN USAHA', 14, 43)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)

  // Tabel mini ringkasan
  autoTable(doc, {
    startY: 47,
    head: [['Keterangan', 'Jumlah']],
    body: [
      ['Total Uang Masuk (Penjualan / Pemasukan)', formatRupiah(params.totalIncome)],
      ['Total Uang Keluar (Operasional / Belanja)', formatRupiah(params.totalExpense)],
      ['Untung Bersih Usaha (Uang Masuk - Uang Keluar)', formatRupiah(params.netProfit)],
      ['Ambil Pribadi (Prive Pemilik - Tidak Mengurangi Untung)', formatRupiah(params.personalWithdrawal)],
    ],
    theme: 'striped',
    headStyles: { fillColor: [249, 115, 22], textColor: 255 },
    styles: { fontSize: 9 },
  })

  // Tabel Rincian Transaksi
  const nextY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('RINCIAN TRANSAKSI', 14, nextY)

  const rows = params.transactions.map((tx) => {
    const isIncome = tx.type === 'income'
    const isPersonal = tx.type === 'personal_withdrawal'
    const cat = tx.category_id ? params.categoryMap.get(tx.category_id) ?? '-' : '-'

    return [
      formatDate(tx.transaction_at),
      isIncome ? 'Uang Masuk' : isPersonal ? 'Ambil Pribadi' : 'Uang Keluar',
      cat,
      tx.note ?? '-',
      (isIncome ? '+ ' : '- ') + formatRupiah(tx.amount),
    ]
  })

  autoTable(doc, {
    startY: nextY + 4,
    head: [['Tanggal', 'Jenis', 'Kategori', 'Catatan', 'Nominal']],
    body: rows,
    theme: 'grid',
    headStyles: { fillColor: [40, 40, 40], textColor: 255 },
    styles: { fontSize: 8 },
  })

  // Unduh file
  const filename = `Laporan_${params.businessName.replace(/\s+/g, '_')}_${params.periodLabel.replace(/\s+/g, '_')}.pdf`
  doc.save(filename)
}
