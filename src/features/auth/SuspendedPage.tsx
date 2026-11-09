import { Button } from '@/components/ui/Button'
import { useAuth } from './useAuth'

export default function SuspendedPage() {
  const { signOut } = useAuth()

  return (
    <div className="min-h-svh flex flex-col items-center justify-center bg-stone-50 px-4 text-center">
      <div className="w-full max-w-sm space-y-6">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-expense-light text-expense-default">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-stone-900">Akun Ditangguhkan</h1>
        <p className="text-stone-500 text-sm leading-relaxed">
          Akun kamu telah dinonaktifkan oleh administrator platform. Silakan hubungi pengelola untuk informasi lebih lanjut.
        </p>
        <Button variant="secondary" fullWidth onClick={signOut}>
          Keluar
        </Button>
      </div>
    </div>
  )
}
