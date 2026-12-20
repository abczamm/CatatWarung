import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { BrandLogo } from '@/components/ui/BrandLogo'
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
    <div className="min-h-svh flex flex-col items-center justify-center bg-paper-base px-4 py-8">
      <div className="w-full max-w-sm space-y-8 text-center">
        <div className="space-y-2.5">
          <div className="flex justify-center mb-1">
            <BrandLogo size="lg" />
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
