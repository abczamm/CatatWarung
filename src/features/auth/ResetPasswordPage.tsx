import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from './useAuth'

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const { updatePassword } = useAuth()
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)
  const [hasRecoverySession, setHasRecoverySession] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    const checkSession = async () => {
      const { data } = await supabase.auth.getSession()
      if (!active) return
      if (data.session) {
        setHasRecoverySession(true)
      }
      setCheckingSession(false)
    }

    checkSession()

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'PASSWORD_RECOVERY' || session) {
        setHasRecoverySession(true)
        setCheckingSession(false)
      }
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)

    if (newPassword.length < 6) {
      setErrorMsg('Kata sandi baru minimal 6 karakter.')
      return
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Konfirmasi kata sandi tidak cocok.')
      return
    }

    setLoading(true)
    try {
      const { error } = await updatePassword(newPassword)
      if (error) {
        setErrorMsg('Gagal memperbarui kata sandi. Tautan mungkin sudah kedaluwarsa.')
      } else {
        setSuccessMsg('Kata sandi berhasil diperbarui! Mengalihkan ke aplikasi...')
        setTimeout(() => {
          navigate('/', { replace: true })
        }, 1500)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-svh flex flex-col items-center justify-center bg-paper-base px-4 py-8">
      <div className="w-full max-w-sm space-y-5">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <BrandLogo size="lg" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-stone-900 tracking-tight">Atur Ulang Kata Sandi</h1>
            <p className="text-stone-500 text-xs mt-0.5">
              Buat kata sandi baru untuk akun CatatWarung kamu
            </p>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-expense-light/60 border border-expense-default/30 text-expense-dark text-xs font-bold"
          >
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="p-3 rounded-xl bg-income-light/60 border border-income-default/30 text-income-dark text-xs font-bold"
          >
            ✓ {successMsg}
          </div>
        )}

        {checkingSession ? (
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-2xs text-center space-y-3">
            <div className="animate-spin h-7 w-7 border-4 border-brand-600 border-t-transparent rounded-full mx-auto" />
            <p className="text-xs text-stone-500 font-medium">Memverifikasi tautan reset dari email...</p>
          </div>
        ) : !hasRecoverySession ? (
          <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs text-center space-y-4">
            <p className="text-xs text-stone-600 leading-relaxed">
              Tautan reset kata sandi tidak valid atau sudah kedaluwarsa. Silakan minta tautan baru dari halaman masuk.
            </p>
            <Link to="/login" className="block">
              <Button fullWidth size="lg">
                Kembali ke Halaman Masuk
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5 bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
            <Input
              label="Kata Sandi Baru"
              type="password"
              placeholder="Minimal 6 karakter"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              autoFocus
            />

            <Input
              label="Konfirmasi Kata Sandi Baru"
              type="password"
              placeholder="Ulangi kata sandi baru"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            <Button type="submit" size="lg" fullWidth loading={loading}>
              Simpan Kata Sandi Baru
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
