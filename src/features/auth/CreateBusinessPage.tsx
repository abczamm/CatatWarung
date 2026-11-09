import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useBusiness } from '@/hooks/useBusiness'

const businessTypes = [
  { id: 'warung', label: 'Warung Kelontong', desc: 'Sembako, snack, pulsa' },
  { id: 'kuliner', label: 'Kuliner & Minuman', desc: 'Kedai kopi, warteg, jajanan' },
  { id: 'pasar', label: 'Pedagang Pasar', desc: 'Sayur, buah, daging, bumbu' },
  { id: 'rumahan', label: 'Usaha Rumahan', desc: 'Kue, kerajinan, laundry' },
  { id: 'lainnya', label: 'Usaha Lainnya', desc: 'Jasa, bengkel, toko' },
]

export default function CreateBusinessPage() {
  const [name, setName] = useState('')
  const [type, setType] = useState('warung')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { createBusiness } = useBusiness()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Nama usaha wajib diisi')
      return
    }

    setLoading(true)
    setError(null)

    const { error: err } = await createBusiness(name.trim(), type)

    if (err) {
      setError(err.message)
      setLoading(false)
      return
    }

    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-svh flex flex-col justify-center bg-stone-50 px-4 py-8">
      <div className="w-full max-w-md mx-auto space-y-6">
        <div>
          <button
            onClick={() => navigate(-1)}
            className="text-stone-400 hover:text-stone-600 text-sm mb-4 inline-flex items-center gap-1"
          >
            ← Kembali
          </button>
          <h1 className="text-2xl font-bold text-stone-900">Buat Usaha Baru</h1>
          <p className="text-stone-500 text-sm mt-1">
            Kategori pencatatan akan disesuaikan otomatis dengan jenis usaha kamu.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Nama Usaha"
            placeholder="Contoh: Warung Bu Sari"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (error) setError(null)
            }}
            error={error ?? undefined}
            autoFocus
          />

          <div className="space-y-2">
            <label className="text-sm font-medium text-stone-700">Jenis Usaha</label>
            <div className="grid gap-2">
              {businessTypes.map((bt) => {
                const isSelected = type === bt.id
                return (
                  <button
                    key={bt.id}
                    type="button"
                    onClick={() => setType(bt.id)}
                    className={[
                      'p-3 rounded-xl border text-left transition-all',
                      isSelected
                        ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-500/20'
                        : 'border-stone-200 bg-white hover:border-stone-300',
                    ].join(' ')}
                  >
                    <p className="font-semibold text-stone-900 text-sm">{bt.label}</p>
                    <p className="text-xs text-stone-500">{bt.desc}</p>
                  </button>
                )
              })}
            </div>
          </div>

          <Button type="submit" size="lg" fullWidth loading={loading} className="mt-6">
            Mulai Mencatat
          </Button>
        </form>
      </div>
    </div>
  )
}
