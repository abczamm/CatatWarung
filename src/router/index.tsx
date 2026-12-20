import { lazy, Suspense } from 'react'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { AuthGuard, GuestGuard, AdminGuard } from './guards'
import { AppLayout } from '@/components/layout/AppLayout'
import { Skeleton } from '@/components/ui/Skeleton'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'

const LoginPage = lazy(() => import('@/features/auth/LoginPage'))
const PrivacyPolicyPage = lazy(() => import('@/features/auth/PrivacyPolicyPage'))
const SuspendedPage = lazy(() => import('@/features/auth/SuspendedPage'))
const OnboardingPage = lazy(() => import('@/features/auth/OnboardingPage'))
const CreateBusinessPage = lazy(() => import('@/features/auth/CreateBusinessPage'))
const JoinBusinessPage = lazy(() => import('@/features/auth/JoinBusinessPage'))
const AuthCallbackPage = lazy(() => import('@/features/auth/AuthCallbackPage'))
const ResetPasswordPage = lazy(() => import('@/features/auth/ResetPasswordPage'))

const CatatCepatPage = lazy(() => import('@/features/transactions/CatatCepatPage'))
const RiwayatPage = lazy(() => import('@/features/transactions/RiwayatPage'))
const BukuKasbonPage = lazy(() => import('@/features/debts/BukuKasbonPage'))
const LaporanPage = lazy(() => import('@/features/reports/LaporanPage'))
const AnggotaPage = lazy(() => import('@/features/members/AnggotaPage'))
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'))
const AdminDashboard = lazy(() => import('@/features/admin/AdminDashboard'))

const Loading = () => (
  <div className="p-6 space-y-4">
    <Skeleton className="h-6 w-32" />
    <Skeleton className="h-48 w-full" />
  </div>
)

const router = createBrowserRouter([
  {
    path: '/auth/callback',
    element: (
      <Suspense fallback={<Loading />}>
        <AuthCallbackPage />
      </Suspense>
    ),
  },
  {
    path: '/atur-ulang-sandi',
    element: (
      <Suspense fallback={<Loading />}>
        <ResetPasswordPage />
      </Suspense>
    ),
  },
  {
    path: '/kebijakan-privasi',
    element: (
      <Suspense fallback={<Loading />}>
        <PrivacyPolicyPage />
      </Suspense>
    ),
  },
  {
    path: '/suspended',
    element: (
      <Suspense fallback={<Loading />}>
        <SuspendedPage />
      </Suspense>
    ),
  },
  {
    element: <GuestGuard />,
    children: [
      {
        path: '/login',
        element: (
          <Suspense fallback={<Loading />}>
            <LoginPage />
          </Suspense>
        ),
      },
    ],
  },
  {
    element: <AuthGuard />,
    children: [
      {
        path: '/onboarding',
        element: (
          <Suspense fallback={<Loading />}>
            <OnboardingPage />
          </Suspense>
        ),
      },
      {
        path: '/onboarding/buat-usaha',
        element: (
          <Suspense fallback={<Loading />}>
            <CreateBusinessPage />
          </Suspense>
        ),
      },
      {
        path: '/onboarding/gabung',
        element: (
          <Suspense fallback={<Loading />}>
            <JoinBusinessPage />
          </Suspense>
        ),
      },
      {
        element: <AppLayout />,
        children: [
          {
            index: true,
            element: (
              <Suspense fallback={<Loading />}>
                <CatatCepatPage />
              </Suspense>
            ),
          },
          {
            path: '/riwayat',
            element: (
              <Suspense fallback={<Loading />}>
                <RiwayatPage />
              </Suspense>
            ),
          },
          {
            path: '/kasbon',
            element: (
              <Suspense fallback={<Loading />}>
                <BukuKasbonPage />
              </Suspense>
            ),
          },
          {
            path: '/laporan',
            element: (
              <Suspense fallback={<Loading />}>
                <LaporanPage />
              </Suspense>
            ),
          },
          {
            path: '/anggota',
            element: (
              <Suspense fallback={<Loading />}>
                <AnggotaPage />
              </Suspense>
            ),
          },
          {
            path: '/pengaturan',
            element: (
              <Suspense fallback={<Loading />}>
                <SettingsPage />
              </Suspense>
            ),
          },
        ],
      },
    ],
  },
  {
    element: <AdminGuard />,
    children: [
      {
        path: '/admin',
        element: (
          <Suspense fallback={<Loading />}>
            <AdminDashboard />
          </Suspense>
        ),
      },
    ],
  },
])

export function Router() {
  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  )
}
