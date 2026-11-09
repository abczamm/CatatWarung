import { describe, it, expect, beforeEach, vi } from 'vitest'

const mockOutbox: Record<string, unknown>[] = []

vi.mock('@/lib/sync/outbox', () => ({
  addToOutbox: vi.fn(async (table: string, operation: string, payload: Record<string, unknown>) => {
    mockOutbox.push({ table, operation, payload })
  }),
}))

const mockTxStore: Record<string, unknown> = {}
const mockDebtStore: Record<string, unknown> = {}
const mockCatStore: Record<string, unknown> = {}

vi.mock('@/lib/db', () => ({
  db: {
    transactions: {
      put: vi.fn(async (item: { id: string }) => {
        mockTxStore[item.id] = item
      }),
      get: vi.fn(async (id: string) => mockTxStore[id] ?? null),
    },
    debts: {
      put: vi.fn(async (item: { id: string }) => {
        mockDebtStore[item.id] = item
      }),
      get: vi.fn(async (id: string) => mockDebtStore[id] ?? null),
    },
    categories: {
      put: vi.fn(async (item: { id: string }) => {
        mockCatStore[item.id] = item
      }),
      get: vi.fn(async (id: string) => mockCatStore[id] ?? null),
    },
  },
}))

import { createTransaction, updateTransaction, deleteTransaction } from '@/lib/db/transactionRepo'
import { createDebt, markDebtPaid, deleteDebt } from '@/lib/db/debtRepo'
import { createCategory, deleteCategory } from '@/lib/db/categoryRepo'
import { addToOutbox } from '@/lib/sync/outbox'

describe('Offline Repositories', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockOutbox.length = 0
  })

  it('createTransaction menyimpan ke Dexie dan mendaftarkan ke outbox', async () => {
    const tx = await createTransaction({
      business_id: 'biz-1',
      created_by: 'user-1',
      type: 'income',
      amount: 50000,
      note: 'Jual beras',
    })

    expect(tx.id).toBeDefined()
    expect(tx.amount).toBe(50000)
    expect(mockTxStore[tx.id]).toEqual(tx)
    expect(addToOutbox).toHaveBeenCalledWith('transactions', 'insert', tx)
  })

  it('updateTransaction memperbarui Dexie dan mendaftarkan ke outbox', async () => {
    const tx = await createTransaction({
      business_id: 'biz-1',
      created_by: 'user-1',
      type: 'income',
      amount: 50000,
    })

    const updated = await updateTransaction(tx.id, { amount: 75000 })
    expect(updated?.amount).toBe(75000)
    expect(addToOutbox).toHaveBeenCalledWith('transactions', 'update', updated)
  })

  it('deleteTransaction melakukan soft delete di Dexie dan mengirim update ke outbox', async () => {
    const tx = await createTransaction({
      business_id: 'biz-1',
      created_by: 'user-1',
      type: 'expense',
      amount: 20000,
    })

    const deleted = await deleteTransaction(tx.id)
    expect(deleted).toBe(true)
    const stored = mockTxStore[tx.id] as { deleted_at: string | null }
    expect(stored.deleted_at).not.toBeNull()
    expect(addToOutbox).toHaveBeenCalledWith('transactions', 'update', expect.objectContaining({ id: tx.id }))
  })

  it('createDebt dan markDebtPaid bekerja secara terisolasi dengan outbox', async () => {
    const debt = await createDebt({
      business_id: 'biz-1',
      created_by: 'user-1',
      customer_name: 'Pak Budi',
      amount: 30000,
    })

    expect(debt.status).toBe('unpaid')
    expect(addToOutbox).toHaveBeenCalledWith('debts', 'insert', debt)

    const paid = await markDebtPaid(debt.id)
    expect(paid?.status).toBe('paid')
    expect(addToOutbox).toHaveBeenCalledWith('debts', 'update', paid)

    const deleted = await deleteDebt(debt.id)
    expect(deleted).toBe(true)
  })

  it('createCategory dan deleteCategory bekerja dengan outbox', async () => {
    const cat = await createCategory({
      business_id: 'biz-1',
      name: 'Rokok',
      type: 'expense',
    })

    expect(cat.name).toBe('Rokok')
    expect(addToOutbox).toHaveBeenCalledWith('categories', 'insert', cat)

    const deleted = await deleteCategory(cat.id)
    expect(deleted).toBe(true)
  })
})
