import Dexie from 'dexie'
import { db } from '@/lib/db'
import { supabase } from '@/lib/supabase/client'

type AnyTable = Dexie.Table<Record<string, unknown>, string>

export async function pullBusinessData(businessId: string): Promise<void> {
  if (!navigator.onLine) return

  const queries: { table: 'categories' | 'transactions' | 'debts' | 'invitations'; store: AnyTable }[] = [
    { table: 'categories', store: db.categories as unknown as AnyTable },
    { table: 'transactions', store: db.transactions as unknown as AnyTable },
    { table: 'debts', store: db.debts as unknown as AnyTable },
    { table: 'invitations', store: db.invitations as unknown as AnyTable },
  ]

  for (const { table, store } of queries) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq('business_id', businessId)
      .is('deleted_at', null)

    if (error) {
      console.error(`Pull gagal untuk ${table}:`, error.message)
      continue
    }

    if (!data?.length) continue
    await store.bulkPut(data as Record<string, unknown>[])
  }
}

export async function pullUserData(userId: string): Promise<void> {
  if (!navigator.onLine) return

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  if (profile) await (db.profiles as unknown as AnyTable).put(profile)

  const { data: memberships } = await supabase
    .from('business_members')
    .select('*, businesses(*)')
    .eq('user_id', userId)

  if (memberships) {
    for (const m of memberships) {
      const row = m as Record<string, unknown>
      const biz = row['businesses']
      const memberRow = Object.fromEntries(
        Object.entries(row).filter(([k]) => k !== 'businesses')
      )
      await (db.members as unknown as AnyTable).put(memberRow)
      if (biz) await (db.businesses as unknown as AnyTable).put(biz as Record<string, unknown>)
    }
  }
}

export async function pullAll(userId: string, businessIds: string[]): Promise<void> {
  await pullUserData(userId)
  await Promise.all(businessIds.map(pullBusinessData))
}
