import { db, type LocalDebt } from '@/lib/db'
import { addToOutbox } from '@/lib/sync/outbox'
import { generateId } from '@/utils/uuid'
import type { DebtStatus } from '@/lib/supabase/types'

export interface CreateDebtInput {
  business_id: string
  created_by: string
  customer_name: string
  customer_phone?: string | null
  amount: number
  due_date?: string | null
  note?: string | null
}

export interface UpdateDebtInput {
  customer_name?: string
  customer_phone?: string | null
  amount?: number
  due_date?: string | null
  status?: DebtStatus
  note?: string | null
}

export async function createDebt(input: CreateDebtInput): Promise<LocalDebt> {
  const now = new Date().toISOString()
  const debt: LocalDebt = {
    id: generateId(),
    business_id: input.business_id,
    created_by: input.created_by,
    customer_name: input.customer_name,
    customer_phone: input.customer_phone ?? null,
    amount: input.amount,
    due_date: input.due_date ?? null,
    status: 'unpaid',
    note: input.note ?? null,
    deleted_at: null,
    created_at: now,
    updated_at: now,
  }

  await db.debts.put(debt)
  await addToOutbox('debts', 'insert', debt as unknown as Record<string, unknown>)
  return debt
}

export async function updateDebt(id: string, input: UpdateDebtInput): Promise<LocalDebt | null> {
  const existing = await db.debts.get(id)
  if (!existing) return null

  const now = new Date().toISOString()
  const updated: LocalDebt = {
    ...existing,
    ...input,
    updated_at: now,
  }

  await db.debts.put(updated)
  await addToOutbox('debts', 'update', updated as unknown as Record<string, unknown>)
  return updated
}

export async function markDebtPaid(id: string): Promise<LocalDebt | null> {
  return updateDebt(id, { status: 'paid' })
}

export async function deleteDebt(id: string): Promise<boolean> {
  const existing = await db.debts.get(id)
  if (!existing) return false

  const now = new Date().toISOString()
  const softDeleted: LocalDebt = {
    ...existing,
    deleted_at: now,
    updated_at: now,
  }

  await db.debts.put(softDeleted)
  await addToOutbox('debts', 'update', softDeleted as unknown as Record<string, unknown>)
  return true
}
