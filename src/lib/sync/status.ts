import { useState, useEffect } from 'react'
import { onSyncStatusChange, type SyncState, computeStatus } from '@/lib/sync/outbox'

export function useSyncStatus() {
  const [state, setState] = useState<SyncState>({
    status: 'synced',
    pendingCount: 0,
    lastError: null,
  })

  useEffect(() => {
    computeStatus().then(setState)
    return onSyncStatusChange(setState)
  }, [])

  return state
}
