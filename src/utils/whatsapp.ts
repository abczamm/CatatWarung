import { formatRupiah } from './currency'
import { formatDate } from './date'

export function sanitizePhoneNumber(phone: string): string {
  // Hapus semua karakter non-digit
  let cleaned = phone.replace(/\D/g, '')
  // Jika diawali 08, ganti jadi 628
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.slice(1)
  }
  return cleaned
}

export function createDebtReminderUrl(params: {
  customerName: string
  phone: string
  amount: number
  businessName: string
  dueDate?: string | null
}): string {
  const cleanPhone = sanitizePhoneNumber(params.phone)
  const nominal = formatRupiah(params.amount)

  let message = `Halo Kak ${params.customerName}, salam dari *${params.businessName}* 🙏\n\n`
  message += `Sekadar mengingatkan catatan kasbon sebesar *${nominal}*`

  if (params.dueDate) {
    message += ` dengan jatuh tempo pada tanggal *${formatDate(params.dueDate)}*`
  }

  message += '.\n\nBila sudah ada waktu luang, bisa diselesaikan ya Kak. Terima kasih banyak atas kepercayaannya! 😊'

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`
}
