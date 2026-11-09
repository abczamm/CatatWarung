import { db, type LocalCategory } from '@/lib/db'
import { addToOutbox } from '@/lib/sync/outbox'
import { generateId } from '@/utils/uuid'
import type { TransactionType } from '@/lib/supabase/types'

export interface CreateCategoryInput {
  business_id: string
  name: string
  type: TransactionType
}

export async function createCategory(input: CreateCategoryInput): Promise<LocalCategory> {
  const now = new Date().toISOString()
  const cat: LocalCategory = {
    id: generateId(),
    business_id: input.business_id,
    name: input.name,
    type: input.type,
    is_default: false,
    deleted_at: null,
    created_at: now,
    updated_at: now,
  }

  await db.categories.put(cat)
  await addToOutbox('categories', 'insert', cat as unknown as Record<string, unknown>)
  return cat
}

export async function deleteCategory(id: string): Promise<boolean> {
  const existing = await db.categories.get(id)
  if (!existing) return false

  const now = new Date().toISOString()
  const softDeleted: LocalCategory = {
    ...existing,
    deleted_at: now,
    updated_at: now,
  }

  await db.categories.put(softDeleted)
  await addToOutbox('categories', 'update', softDeleted as unknown as Record<string, unknown>)
  return true
}
