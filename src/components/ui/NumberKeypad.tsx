import { formatRupiah } from '@/utils/currency'

interface NumberKeypadProps {
  value: string
  onChange: (val: string) => void
  onEnter?: () => void
}

export function NumberKeypad({ value, onChange }: NumberKeypadProps) {
  const handleDigit = (digit: string) => {
    if (value === '0') {
      onChange(digit)
      return
    }
    // Batasi nominal maksimal 999 juta agar realistis UMKM
    if (value.length >= 10) return
    onChange(value + digit)
  }

  const handleTripleZero = () => {
    if (value === '0' || value === '') return
    if (value.length >= 8) return
    onChange(value + '000')
  }

  const handleBackspace = () => {
    if (value.length <= 1) {
      onChange('0')
    } else {
      onChange(value.slice(0, -1))
    }
  }

  const handleClear = () => {
    onChange('0')
  }

  const numericValue = parseInt(value || '0', 10)

  return (
    <div className="w-full flex flex-col items-center">
      {/* Display Nominal Besar — Artisanal Ledger Style */}
      <div className="w-full py-5 px-4 text-center border-b border-stone-200/80 bg-stone-50/70 rounded-t-2xl">
        <span className="text-[11px] font-bold text-stone-500 tracking-wider uppercase block mb-1">
          Nominal Transaksi
        </span>
        <div className="text-3xl sm:text-4xl font-black text-stone-900 tracking-tight tabular-nums select-none">
          {formatRupiah(numericValue)}
        </div>
      </div>

      {/* Grid Keypad Taktil */}
      <div className="w-full grid grid-cols-3 gap-2.5 p-3 select-none bg-white rounded-b-2xl">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => handleDigit(d)}
            className="h-13.5 rounded-xl bg-white border border-stone-300 text-2xl font-bold text-stone-800 shadow-2xs hover:bg-stone-50 hover:border-stone-400 active:bg-stone-100 active:scale-[0.97] transition-all flex items-center justify-center cursor-pointer"
          >
            {d}
          </button>
        ))}

        <button
          type="button"
          onClick={handleClear}
          aria-label="Bersihkan nominal"
          className="h-13.5 rounded-xl bg-stone-100/90 border border-stone-200 text-xs font-bold text-stone-600 hover:bg-stone-200 active:scale-[0.97] transition-all flex items-center justify-center cursor-pointer tracking-wider uppercase"
        >
          Reset
        </button>

        <button
          type="button"
          onClick={() => handleDigit('0')}
          className="h-13.5 rounded-xl bg-white border border-stone-300 text-2xl font-bold text-stone-800 shadow-2xs hover:bg-stone-50 hover:border-stone-400 active:bg-stone-100 active:scale-[0.97] transition-all flex items-center justify-center cursor-pointer"
        >
          0
        </button>

        <button
          type="button"
          onClick={handleTripleZero}
          className="h-13.5 rounded-xl bg-stone-100/90 border border-stone-200 text-base font-bold text-stone-700 hover:bg-stone-200 active:scale-[0.97] transition-all flex items-center justify-center cursor-pointer tabular-nums"
        >
          .000
        </button>

        <div className="col-span-3 flex justify-end pt-1">
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Hapus satu angka"
            className="h-11 px-4 rounded-xl bg-stone-100 border border-stone-200 text-stone-700 hover:bg-stone-200 active:scale-[0.97] transition-all flex items-center gap-1.5 text-xs font-bold cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414-6.414a2 2 0 011.414-.586H19a2 2 0 012 2v10a2 2 0 01-2 2h-8.172a2 2 0 01-1.414-.586L3 12z" />
            </svg>
            Hapus Satu
          </button>
        </div>
      </div>
    </div>
  )
}
