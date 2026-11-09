import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { useBusiness } from '@/hooks/useBusiness'
import { Skeleton } from '@/components/ui/Skeleton'

export function AuthGuard() {
  const { user, isSuspended, loading } = useAuth()
  const { businesses, loading: bizLoading } = useBusiness()
  const location = useLocation()

  // Tunggu sampai kedua status autentikasi dan daftar usaha benar-benar selesai dimuat
  if (loading || bizLoading) {
    return (
      <div className="min-h-svh flex flex-col items-center justify-center p-6 space-y-4">
        <div className="animate-spin h-8 w-8 border-4 border-brand-500 border-t-transparent rounded-full" />
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-24 w-full max-w-sm" />
      </div>
    )
  }

  // Jika belum login, lempar ke login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Jika akun suspended, lempar ke suspended
  if (isSuspended) {
    return <Navigate to="/suspended" replace />
  }

  const hasBusiness = businesses.length > 0
  const isOnboarding = location.pathname.startsWith('/onboarding')

  // KASUS 1: Sudah punya usaha, tetapi masih berada di rute onboarding -> KEMBALIKAN KE DASHBOARD UTAMA
  if (hasBusiness && isOnboarding) {
    return <Navigate to="/" replace />
  }

  // KASUS 2: Belum punya usaha dan bukan di rute onboarding -> ARAHKAN KE ONBOARDING
  if (!hasBusiness && !isOnboarding) {
    return <Navigate to="/onboarding" replace />
  }

  return <Outlet />
}

export function GuestGuard() {
  const { user, isSuspended, loading } = useAuth()

  if (loading) return null
  if (user) {
    if (isSuspended) return <Navigate to="/suspended" replace />
    return <Navigate to="/" replace />
  }
  return <Outlet />
}

export function AdminGuard() {
  const { user, isAdmin, isSuspended, loading } = useAuth()
  const location = useLocation()

  if (loading) return null
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (isSuspended) return <Navigate to="/suspended" replace />
  if (!isAdmin) return <Navigate to="/" replace />
  return <Outlet />
}
