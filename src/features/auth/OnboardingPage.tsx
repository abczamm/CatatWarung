import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { useAuth } from './useAuth'
import { useBusiness } from '@/hooks/useBusiness'

export default function OnboardingPage() {
  const navigate = useNavigate()
  const { profile, signOut } = useAuth()
  const { businesses, loading } = useBusiness()

  // Jika user ternyata sudah punya usaha, langsung arahkan ke dashboard utama
  useEffect(() => {
    if (!loading && businesses.length > 0) {
      navigate('/', { replace: true })
    }
  }, [loading, businesses, navigate])

  return (
    <div className="min-h-svh flex flex-col items-center justify-center bg-stone-50 px-4 py-8">
      <div className="w-full max-w-sm space-y-8 text-center">
        <div className="space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-100 text-brand-600 mb-2">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-stone-900">
            Halo, {profile?.full_name ?? 'Kawan'}!
          </h1>
          <p className="text-stone-500 text-sm leading-relaxed">
            Kamu belum tergabung di usaha manapun. Pilih langkah awalmu:
          </p>
        </div>

        <div className="space-y-3">
          <Button size="lg" fullWidth onClick={() => navigate('/onboarding/buat-usaha')}>
            Buat Usaha Baru
          </Button>
          <Button
            size="lg"
            fullWidth
            variant="secondary"
            onClick={() => navigate('/onboarding/gabung')}
          >
            Gabung lewat Undangan
          </Button>
        </div>

        <div className="pt-4">
          <button
            onClick={signOut}
            className="text-xs text-stone-400 hover:text-stone-600 underline"
          >
            Keluar dari akun
          </button>
        </div>
      </div>
    </div>
  )
}
