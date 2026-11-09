import { useState } from 'react'
import { useSyncStatus } from '@/lib/sync/status'
import { useOnline } from '@/hooks/useOnline'
import { retryFailedOutbox } from '@/lib/sync/outbox'

const statusConfig = {
  synced: { label: 'Tersimpan', color: 'text-income-dark', dot: 'bg-income-default' },
  pending: { label: 'Menunggu sinyal', color: 'text-amber-700', dot: 'bg-amber-500' },
  offline: { label: 'Offline', color: 'text-stone-500', dot: 'bg-stone-400' },
  error: { label: 'Gagal kirim', color: 'text-expense-dark', dot: 'bg-expense-default' },
}

export function SyncIndicator() {
  const { status, pendingCount } = useSyncStatus()
  const online = useOnline()
  const [retrying, setRetrying] = useState(false)

  const resolvedStatus = !online ? 'offline' : status
  const { label, color, dot } = statusConfig[resolvedStatus]

  const handleRetry = async () => {
    setRetrying(true)
    try {
      await retryFailedOutbox()
    } finally {
      setRetrying(false)
    }
  }

  return (
    <div className={`flex items-center gap-1.5 text-xs font-medium ${color}`}>
      <span className={`h-2 w-2 rounded-full ${dot} shrink-0`} aria-hidden="true" />
      <span>
        {resolvedStatus === 'pending' && pendingCount > 0
          ? `${pendingCount} item menunggu`
          : resolvedStatus === 'offline'
            ? 'Mode Offline'
            : label}
      </span>
      {resolvedStatus === 'error' && (
        <button
          onClick={handleRetry}
          disabled={retrying}
          className="ml-1 underline font-bold hover:text-expense-dark"
        >
          {retrying ? 'Mencoba...' : 'Coba lagi'}
        </button>
      )}
    </div>
  )
}
