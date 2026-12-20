import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useAuth } from './useAuth'

export default function LoginPage() {
  const { signInWithEmail, signUpWithEmail, signInWithGoogle, requestPasswordReset } = useAuth()
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login')

  // Form State
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)

    if (!email.trim()) {
      setErrorMsg('Alamat email wajib diisi')
      return
    }

    if (mode === 'forgot') {
      setLoading(true)
      try {
        const { error } = await requestPasswordReset(email.trim())
        if (error) {
          setErrorMsg('Gagal mengirim tautan reset. Pastikan email sudah benar dan coba lagi.')
        } else {
          setSuccessMsg(
            'Tautan konfirmasi reset kata sandi telah dikirim ke email (Gmail) kamu. Silakan cek kotak masuk atau folder Spam.'
          )
        }
      } finally {
        setLoading(false)
      }
      return
    }

    if (!password) {
      setErrorMsg('Email dan kata sandi wajib diisi')
      return
    }

    if (password.length < 6) {
      setErrorMsg('Kata sandi minimal 6 karakter')
      return
    }

    setLoading(true)
    try {
      if (mode === 'login') {
        const { error } = await signInWithEmail(email.trim(), password)
        if (error) {
          if (error.message.includes('Invalid login credentials')) {
            setErrorMsg('Email atau kata sandi salah. Silakan periksa kembali.')
          } else {
            setErrorMsg(error.message)
          }
        }
      } else {
        if (!fullName.trim()) {
          setErrorMsg('Nama lengkap wajib diisi')
          setLoading(false)
          return
        }

        const { error } = await signUpWithEmail(email.trim(), password, fullName.trim())
        if (error) {
          setErrorMsg(error.message)
        } else {
          setSuccessMsg('Pendaftaran berhasil! Silakan masuk dengan akun barumu.')
          setMode('login')
          setPassword('')
        }
      }
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    setGoogleLoading(true)
    try {
      await signInWithGoogle()
    } catch {
      setGoogleLoading(false)
    }
  }

  return (
    <div className="min-h-svh flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm space-y-5">
        {/* Logo & Tagline */}
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <BrandLogo size="lg" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-stone-900 tracking-tight">
              Catat<span className="text-brand-600">Warung</span>
            </h1>
            <p className="text-stone-500 text-xs mt-0.5">
              Buku kas &amp; utang kasbon warung — cepat, aman, bisa tanpa sinyal
            </p>
          </div>
        </div>

        {/* Segmented Masuk / Daftar */}
        {mode !== 'forgot' && (
          <div className="bg-stone-200/70 p-1 rounded-xl border border-stone-300/60 flex gap-1">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setErrorMsg(null)
                setSuccessMsg(null)
              }}
              className={[
                'flex-1 min-h-[42px] py-2 text-xs font-bold rounded-lg transition-all cursor-pointer',
                mode === 'login' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600 hover:text-stone-900',
              ].join(' ')}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setErrorMsg(null)
                setSuccessMsg(null)
              }}
              className={[
                'flex-1 min-h-[42px] py-2 text-xs font-bold rounded-lg transition-all cursor-pointer',
                mode === 'register' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-600 hover:text-stone-900',
              ].join(' ')}
            >
              Daftar Akun Baru
            </button>
          </div>
        )}

        {/* Feedback Pesan Sukses / Error */}
        {errorMsg && (
          <div className="p-3 rounded-xl bg-expense-light/60 border border-expense-default/30 text-expense-dark text-xs font-bold">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-xl bg-income-light/60 border border-income-default/30 text-income-dark text-xs font-bold">
            {successMsg}
          </div>
        )}

        {/* Form Email & Password Utama */}
        <form onSubmit={handleSubmit} className="space-y-3.5 bg-white p-5 rounded-2xl border border-stone-200 shadow-2xs">
          {mode === 'forgot' && (
            <div className="space-y-1 pb-1">
              <h2 className="text-sm font-bold text-stone-900">Lupa Kata Sandi?</h2>
              <p className="text-xs text-stone-500 leading-relaxed">
                Masukkan alamat Gmail/email yang terhubung dengan akunmu. Kami akan mengirimkan tautan konfirmasi untuk membuat kata sandi baru.
              </p>
            </div>
          )}

          {mode === 'register' && (
            <Input
              label="Nama Lengkap Pemilik / Kasir"
              placeholder="Contoh: Bu Sari"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              autoFocus
            />
          )}

          <Input
            label="Alamat Email (Gmail)"
            type="email"
            placeholder="nama@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus={mode === 'login' || mode === 'forgot'}
          />

          {mode !== 'forgot' && (
            <div className="space-y-1.5">
              <Input
                label="Kata Sandi"
                type="password"
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              {mode === 'login' && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot')
                      setErrorMsg(null)
                      setSuccessMsg(null)
                    }}
                    className="text-xs font-semibold text-brand-600 hover:text-brand-700 hover:underline cursor-pointer py-1"
                  >
                    Lupa kata sandi?
                  </button>
                </div>
              )}
            </div>
          )}

          <Button type="submit" size="lg" fullWidth loading={loading} className="mt-2">
            {mode === 'login'
              ? 'Masuk ke Akun'
              : mode === 'register'
                ? 'Daftar Sekarang'
                : 'Kirim Tautan Reset ke Email'}
          </Button>

          {mode === 'forgot' && (
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setErrorMsg(null)
                setSuccessMsg(null)
              }}
              className="w-full py-2 text-xs font-bold text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              ← Kembali ke halaman Masuk
            </button>
          )}
        </form>

        {/* Pemisah Garis 'Atau' */}
        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-stone-300" />
          <span className="flex-shrink mx-3 text-[11px] text-stone-400 font-bold uppercase tracking-wider">
            atau
          </span>
          <div className="flex-grow border-t border-stone-300" />
        </div>

        {/* Opsi Tambahan: Masuk dengan Google */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={googleLoading}
          className="w-full h-12 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 active:bg-stone-100 text-stone-800 text-xs font-bold shadow-2xs flex items-center justify-center gap-2.5 transition-all disabled:opacity-50 cursor-pointer"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          {googleLoading ? 'Menghubungkan...' : 'Lanjutkan dengan Google'}
        </button>

        {/* Link Kebijakan Privasi */}
        <p className="text-center text-[11px] text-stone-500">
          Dengan melanjutkan, kamu menyetujui{' '}
          <Link to="/kebijakan-privasi" className="underline font-semibold hover:text-stone-800">
            Kebijakan Privasi
          </Link>{' '}
          kami.
        </p>
      </div>
    </div>
  )
}
