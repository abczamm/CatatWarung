import { describe, it, expect } from 'vitest'
import { formatRupiah, parseRupiah } from '@/utils/currency'

describe('formatRupiah', () => {
  it('format angka positif', () => {
    expect(formatRupiah(50000)).toContain('50.000')
  })
  it('format bigint', () => {
    expect(formatRupiah(BigInt(1000000))).toContain('1.000.000')
  })
  it('format nol', () => {
    expect(formatRupiah(0)).toContain('0')
  })
})

describe('parseRupiah', () => {
  it('parse string dengan titik', () => {
    expect(parseRupiah('50.000')).toBe(50000)
  })
  it('parse string murni angka', () => {
    expect(parseRupiah('75000')).toBe(75000)
  })
  it('parse string kosong', () => {
    expect(parseRupiah('')).toBe(0)
  })
})
