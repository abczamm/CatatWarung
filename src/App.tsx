import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider, useAuth } from '@/features/auth/useAuth'
import { BusinessProvider, useBusiness } from '@/hooks/useBusiness'
import { Router } from '@/router'
import { useEffect } from 'react'
import { initOutboxProcessor } from '@/lib/sync/outbox'
import { pullBusinessData } from '@/lib/sync/pull'
import { useOnline } from '@/hooks/useOnline'
import { useRealtimeSync } from '@/hooks/useRealtimeSync'
import { isSupabaseConfigured } from '@/lib/supabase/client'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 60, retry: 1 },
  },
})

function ConfigMissing() {
  return (
    <div className="min-h-svh flex items-center justify-center bg-stone-50 p-4">
      <div className="max-w-md w-full bg-white rounded-3xl p-6 border border-stone-200 shadow-sm space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 font-bold flex items-center justify-center text-xl">
          ⚠️
        </div>
        <div>
          <h1 className="text-xl font-bold text-stone-900">Konfigurasi Belum Diisi</h1>
          <p className="text-xs text-stone-500 mt-1">
            File <code>.env.local</code> belum ada atau nilainya masih placeholder.
          </p>
        </div>

        <div className="p-3 bg-stone-100 rounded-xl text-xs font-mono text-stone-700 space-y-1">
          <p># Buat file .env.local dan isi:</p>
          <p>VITE_SUPABASE_URL=https://vcjsbqlagpgjqcvksptz.supabase.co</p>
          <p>VITE_SUPABASE_ANON_KEY=eyJhbGciOi...</p>
          <p>VITE_SITE_URL=http://localhost:5173</p>
          <p>VITE_ENABLE_DEMO=true</p>
        </div>

        <p className="text-xs text-stone-400">
          Ambil <strong>anon key</strong> di Supabase Dashboard → <strong>Project Settings → API</strong>.
          Setelah diisi, restart <code>npm run dev</code>.
        </p>
      </div>
    </div>
  )
}

function SyncManager() {
  const { current } = useBusiness()
  const { user } = useAuth()
  const online = useOnline()

  // Inisialisasi Outbox Background Processor
  useEffect(() => initOutboxProcessor(), [])

  // Inisialisasi Supabase Realtime Sinkronisasi Lintas Anggota
  useRealtimeSync(current?.id)

  // Auto pull data saat ganti usaha atau saat kembali online
  useEffect(() => {
    if (online && user && current?.id) {
      pullBusinessData(current.id).catch((err) => {
        // Abaikan error background pull agar tidak mengganggu UI
        console.warn('Pull data warning:', err)
      })
    }
  }, [online, user, current?.id])

  return null
}

export default function App() {
  if (!isSupabaseConfigured) {
    return <ConfigMissing />
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BusinessProvider>
          <SyncManager />
          <Router />
        </BusinessProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
