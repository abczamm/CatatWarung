import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'

const mockUpsert = vi.fn().mockResolvedValue({ error: null })
const mockDelete = vi.fn().mockReturnValue({ eq: vi.fn().mockResolvedValue({ error: null }) })

vi.mock('@/lib/supabase/client', () => ({
  supabase: {
    from: vi.fn().mockReturnValue({
      upsert: (...args: unknown[]) => mockUpsert(...args),
      delete: (...args: unknown[]) => mockDelete(...args),
    }),
  },
}))

interface StoredOutbox {
  id: number
  table: string
  operation: 'insert' | 'update' | 'delete'
  payload: Record<string, unknown>
  created_at: string
  retries: number
  last_error: string | null
}

let store: Record<number, StoredOutbox> = {}
let seq = 1

vi.mock('@/lib/db', () => ({
  db: {
    outbox: {
      add: vi.fn(async (item: Omit<StoredOutbox, 'id'>) => {
        const id = seq++
        store[id] = { id, ...item }
        return id
      }),
      toArray: vi.fn(async () => Object.values(store)),
      filter: vi.fn((predicate: (i: StoredOutbox) => boolean) => ({
        toArray: async () => Object.values(store).filter(predicate),
      })),
      delete: vi.fn(async (id: number) => {
        delete store[id]
      }),
      update: vi.fn(async (id: number, patch: Partial<StoredOutbox>) => {
        if (store[id]) Object.assign(store[id], patch)
      }),
      orderBy: vi.fn().mockReturnValue({
        toArray: async () => Object.values(store),
      }),
    },
  },
}))

import { addToOutbox, processOutbox, computeStatus } from '@/lib/sync/outbox'
import { db } from '@/lib/db'

describe('Outbox Engine & Sync Logic', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    store = {}
    seq = 1
    vi.stubGlobal('navigator', { onLine: true })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('addToOutbox menambahkan antrean dan langsung mencoba memproses jika online', async () => {
    await addToOutbox('transactions', 'insert', { id: 'tx-1', amount: 50000 })

    expect(db.outbox.add).toHaveBeenCalledWith(
      expect.objectContaining({ table: 'transactions', operation: 'insert' })
    )
    expect(mockUpsert).toHaveBeenCalledWith({ id: 'tx-1', amount: 50000 })
    // Sukses: harus terhapus dari outbox
    expect(db.outbox.delete).toHaveBeenCalled()
  })

  it('saat offline, outbox tersimpan dan tidak memanggil Supabase', async () => {
    vi.stubGlobal('navigator', { onLine: false })

    await addToOutbox('transactions', 'insert', { id: 'tx-offline', amount: 25000 })

    expect(db.outbox.add).toHaveBeenCalled()
    expect(mockUpsert).not.toHaveBeenCalled()

    const status = await computeStatus()
    expect(status.status).toBe('offline')
  })

  it('saat Supabase mengembalikan error, retries bertambah', async () => {
    mockUpsert.mockResolvedValueOnce({ error: { message: 'Network failed' } })

    await addToOutbox('transactions', 'insert', { id: 'tx-fail', amount: 10000 })

    expect(db.outbox.update).toHaveBeenCalledWith(
      expect.any(Number),
      expect.objectContaining({ retries: 1, last_error: 'Network failed' })
    )
  })
})
