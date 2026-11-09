import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import { useBusiness } from '@/hooks/useBusiness'
import { Skeleton } from '@/components/ui/Skeleton'

export function AuthGuard() {
  const { user, isSuspended, loading } = useAuth()
  const { businesses, loading: bizLoading } = useBusiness()
  const location = useLocation()

  if (loading || bizLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (isSuspended) {
    return <Navigate to="/suspended" replace />
  }

  // Jika user belum punya usaha dan bukan di rute onboarding, paksa ke onboarding
  if (businesses.length === 0 && !location.pathname.startsWith('/onboarding')) {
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
