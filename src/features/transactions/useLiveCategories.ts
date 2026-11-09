import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LocalCategory } from '@/lib/db'
import type { TransactionType } from '@/lib/supabase/types'

export function useLiveCategories(businessId: string | null | undefined, type?: TransactionType) {
  const categories = useLiveQuery(
    async (): Promise<LocalCategory[]> => {
      if (!businessId) return []

      let collection = db.categories
        .where('business_id')
        .equals(businessId)
        .filter((c) => c.deleted_at === null)

      if (type) {
        collection = collection.filter((c) => c.type === type)
      }

      return collection.toArray()
    },
    [businessId, type]
  )

  return {
    categories: categories ?? [],
    loading: categories === undefined,
  }
}
