export function formatRupiah(amount: bigint | number): string {
  const n = typeof amount === 'bigint' ? Number(amount) : amount
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n)
}

export function parseRupiah(input: string): number {
  return parseInt(input.replace(/\D/g, ''), 10) || 0
}
