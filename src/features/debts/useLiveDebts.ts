import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LocalDebt } from '@/lib/db'

export function useLiveDebts(businessId: string | null | undefined, status?: 'all' | 'unpaid' | 'paid') {
  const debts = useLiveQuery(
    async (): Promise<LocalDebt[]> => {
      if (!businessId) return []

      let collection = db.debts
        .where('business_id')
        .equals(businessId)
        .filter((d) => d.deleted_at === null)

      if (status && status !== 'all') {
        collection = collection.filter((d) => d.status === status)
      }

      const results = await collection.toArray()
      return results.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    },
    [businessId, status]
  )

  return {
    debts: debts ?? [],
    loading: debts === undefined,
  }
}
