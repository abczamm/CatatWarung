import { describe, it, expect } from 'vitest'
import { sanitizePhoneNumber, createDebtReminderUrl } from '@/utils/whatsapp'

describe('WhatsApp Helper', () => {
  it('sanitizePhoneNumber mengubah awalan 0 menjadi 62', () => {
    expect(sanitizePhoneNumber('081234567890')).toBe('6281234567890')
  })

  it('sanitizePhoneNumber membersihkan spasi dan strip', () => {
    expect(sanitizePhoneNumber('0812-3456-7890')).toBe('6281234567890')
  })

  it('createDebtReminderUrl membuat URL valid wa.me dengan pesan ramah sopan', () => {
    const url = createDebtReminderUrl({
      customerName: 'Pak Joko',
      phone: '081234567890',
      amount: 50000,
      businessName: 'Warung Bu Sari',
      dueDate: '2026-11-20',
    })

    expect(url).toContain('https://wa.me/6281234567890?text=')
    expect(url).toContain('Pak%20Joko')
    expect(url).toContain('Warung%20Bu%20Sari')
  })
})
