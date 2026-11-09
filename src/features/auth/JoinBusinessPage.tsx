import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/features/auth/useAuth'
import { useBusiness } from '@/hooks/useBusiness'

export default function JoinBusinessPage() {
  const [searchParams] = useSearchParams()
  const initialToken = searchParams.get('token') ?? ''
  const [token, setToken] = useState(initialToken)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { user } = useAuth()
  const { refreshBusinesses, setCurrentBusinessId } = useBusiness()
  const navigate = useNavigate()

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token.trim()) {
      setError('Kode undangan wajib diisi')
      return
    }

    setLoading(true)
    setError(null)

    try {
      // 1. Cari undangan berdasarkan token
      const { data: inv, error: invErr } = await supabase
        .from('invitations')
        .select('*')
        .eq('token', token.trim())
        .single()

      if (invErr || !inv) {
        throw new Error('Undangan tidak ditemukan atau kode salah')
      }

      if (inv.status !== 'pending') {
        throw new Error(`Undangan sudah tidak berlaku (${inv.status})`)
      }

      if (new Date(inv.expires_at) < new Date()) {
        throw new Error('Undangan sudah kedaluwarsa')
      }

      // 2. Email harus cocok jika user login punya email
      if (user?.email && inv.email.toLowerCase() !== user.email.toLowerCase()) {
        throw new Error(`Undangan ini untuk email ${inv.email}, kamu login sebagai ${user.email}`)
      }

      // 3. Masukkan user ke business_members
      const { error: memErr } = await supabase.from('business_members').insert({
        business_id: inv.business_id,
        user_id: user!.id,
        role: inv.role,
      })

      if (memErr) {
        if (memErr.message.includes('unique')) {
          throw new Error('Kamu sudah menjadi anggota di usaha ini')
        }
        throw new Error(memErr.message)
      }

      // 4. Update status undangan
      await supabase.from('invitations').update({ status: 'accepted' }).eq('id', inv.id)

      // 5. Refresh daftar usaha & arahkan ke home
      await refreshBusinesses()
      setCurrentBusinessId(inv.business_id)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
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
          <h1 className="text-2xl font-bold text-stone-900">Gabung lewat Undangan</h1>
          <p className="text-stone-500 text-sm mt-1">
            Masukkan kode atau tautan undangan yang dibagikan pemilik usaha.
          </p>
        </div>

        <form onSubmit={handleJoin} className="space-y-4">
          <Input
            label="Kode Undangan / Token"
            placeholder="Tempel kode di sini"
            value={token}
            onChange={(e) => {
              setToken(e.target.value)
              if (error) setError(null)
            }}
            error={error ?? undefined}
            autoFocus
          />

          <Button type="submit" size="lg" fullWidth loading={loading}>
            Gabung Usaha
          </Button>
        </form>
      </div>
    </div>
  )
}
