import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider, useAuth } from '@/features/auth/useAuth'
import { BusinessProvider, useBusiness } from '@/hooks/useBusiness'
import { Router } from '@/router'
import { useEffect } from 'react'
import { initOutboxProcessor } from '@/lib/sync/outbox'
import { pullBusinessData } from '@/lib/sync/pull'
import { useOnline } from '@/hooks/useOnline'
import { useRealtimeSync } from '@/hooks/useRealtimeSync'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 60, retry: 1 },
  },
})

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
