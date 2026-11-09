import { db, type LocalTransaction } from '@/lib/db'
import { addToOutbox } from '@/lib/sync/outbox'
import { generateId } from '@/utils/uuid'
import type { TransactionType } from '@/lib/supabase/types'

export interface CreateTransactionInput {
  business_id: string
  created_by: string
  type: TransactionType
  amount: number
  category_id?: string | null
  note?: string | null
  transaction_at?: string
}

export interface UpdateTransactionInput {
  type?: TransactionType
  amount?: number
  category_id?: string | null
  note?: string | null
  transaction_at?: string
}

export async function createTransaction(input: CreateTransactionInput): Promise<LocalTransaction> {
  const now = new Date().toISOString()
  const tx: LocalTransaction = {
    id: generateId(),
    business_id: input.business_id,
    created_by: input.created_by,
    type: input.type,
    amount: input.amount,
    category_id: input.category_id ?? null,
    note: input.note ?? null,
    transaction_at: input.transaction_at ?? now,
    deleted_at: null,
    created_at: now,
    updated_at: now,
  }

  // 1. Tulis lokal Dexie
  await db.transactions.put(tx)

  // 2. Masukkan ke Outbox untuk dikirim ke Supabase
  await addToOutbox('transactions', 'insert', tx as unknown as Record<string, unknown>)

  return tx
}

export async function updateTransaction(
  id: string,
  input: UpdateTransactionInput
): Promise<LocalTransaction | null> {
  const existing = await db.transactions.get(id)
  if (!existing) return null

  const now = new Date().toISOString()
  const updated: LocalTransaction = {
    ...existing,
    ...input,
    updated_at: now,
  }

  // 1. Tulis lokal Dexie
  await db.transactions.put(updated)

  // 2. Masukkan ke Outbox
  await addToOutbox('transactions', 'update', updated as unknown as Record<string, unknown>)

  return updated
}

export async function deleteTransaction(id: string): Promise<boolean> {
  const existing = await db.transactions.get(id)
  if (!existing) return false

  const now = new Date().toISOString()
  const softDeleted: LocalTransaction = {
    ...existing,
    deleted_at: now,
    updated_at: now,
  }

  // Soft delete di lokal (atau hapus dari view)
  await db.transactions.put(softDeleted)

  // Kirim update soft delete ke outbox
  await addToOutbox('transactions', 'update', softDeleted as unknown as Record<string, unknown>)

  return true
}
