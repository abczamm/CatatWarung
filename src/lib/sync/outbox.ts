import { db } from '@/lib/db'
import type { OutboxItem } from '@/lib/db'
import { supabase } from '@/lib/supabase/client'

const MAX_RETRIES = 5
const RETRY_DELAY_MS = [1000, 2000, 4000, 8000, 16000]

export type SyncStatus = 'synced' | 'pending' | 'offline' | 'error'

export interface SyncState {
  status: SyncStatus
  pendingCount: number
  lastError: string | null
}

let statusListeners: ((state: SyncState) => void)[] = []

export function onSyncStatusChange(cb: (state: SyncState) => void) {
  statusListeners.push(cb)
  return () => {
    statusListeners = statusListeners.filter((l) => l !== cb)
  }
}

function emitStatus(state: SyncState) {
  statusListeners.forEach((l) => l(state))
}

export async function computeStatus(): Promise<SyncState> {
  if (!navigator.onLine) {
    return { status: 'offline', pendingCount: 0, lastError: null }
  }

  const all = await db.outbox.toArray()
  const errorItem = all.find((i) => i.retries >= MAX_RETRIES)

  if (errorItem) {
    return {
      status: 'error',
      pendingCount: all.length,
      lastError: errorItem.last_error ?? 'Gagal mengirim data ke server',
    }
  }

  if (all.length > 0) {
    return { status: 'pending', pendingCount: all.length, lastError: null }
  }

  return { status: 'synced', pendingCount: 0, lastError: null }
}

async function processItem(item: OutboxItem & { id: number }): Promise<void> {
  const { table, operation, payload } = item
  let error: Error | null = null

  try {
    if (operation === 'delete') {
      const client = supabase.from(table as never) as unknown as {
        delete: () => { eq: (col: string, val: unknown) => Promise<{ error: { message: string } | null }> }
      }
      const { error: e } = await client.delete().eq('id', payload['id'])
      if (e) throw new Error(e.message)
    } else {
      const { error: e } = await supabase.from(table as never).upsert(payload as never)
      if (e) throw new Error(e.message)
    }

    // Sukses: hapus dari outbox
    await db.outbox.delete(item.id)
  } catch (e) {
    error = e instanceof Error ? e : new Error(String(e))
  }

  if (error) {
    const retries = item.retries + 1
    await db.outbox.update(item.id, { retries, last_error: error.message })
    if (retries < MAX_RETRIES) {
      const delay = RETRY_DELAY_MS[Math.min(retries - 1, RETRY_DELAY_MS.length - 1)]
      setTimeout(() => processOutbox(), delay)
    }
  }
}

let processing = false

export async function processOutbox(): Promise<void> {
  if (processing || !navigator.onLine) return
  processing = true

  try {
    const items = await db.outbox.orderBy('created_at').toArray()
    for (const item of items) {
      if (item.retries < MAX_RETRIES && item.id !== undefined) {
        await processItem(item as OutboxItem & { id: number })
      }
    }
  } finally {
    processing = false
    const state = await computeStatus()
    emitStatus(state)
  }
}

export async function retryFailedOutbox(): Promise<void> {
  // Reset retries counter untuk semua item gagal
  const failed = await db.outbox.filter((i) => i.retries >= MAX_RETRIES).toArray()
  for (const item of failed) {
    if (item.id !== undefined) {
      await db.outbox.update(item.id, { retries: 0, last_error: null })
    }
  }
  await processOutbox()
}

export async function addToOutbox(
  table: string,
  operation: OutboxItem['operation'],
  payload: Record<string, unknown>
): Promise<void> {
  await db.outbox.add({
    table,
    operation,
    payload,
    created_at: new Date().toISOString(),
    retries: 0,
    last_error: null,
  })

  const state = await computeStatus()
  emitStatus(state)
  await processOutbox()
}

export function initOutboxProcessor(): () => void {
  const onOnline = () => processOutbox()
  const onVisibility = () => {
    if (document.visibilityState === 'visible') processOutbox()
  }

  window.addEventListener('online', onOnline)
  document.addEventListener('visibilitychange', onVisibility)
  const interval = setInterval(processOutbox, 45_000)

  // Jalankan segera saat inisialisasi
  processOutbox()

  return () => {
    window.removeEventListener('online', onOnline)
    document.removeEventListener('visibilitychange', onVisibility)
    clearInterval(interval)
  }
}
