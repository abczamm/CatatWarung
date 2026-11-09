import { useLiveQuery } from 'dexie-react-hooks'
import { db, type LocalTransaction } from '@/lib/db'

export interface TransactionFilter {
  type?: 'all' | 'income' | 'expense' | 'personal_withdrawal'
  categoryId?: string
  startDate?: string
  endDate?: string
}

export function useLiveTransactions(businessId: string | null | undefined, filter?: TransactionFilter) {
  const transactions = useLiveQuery(
    async (): Promise<LocalTransaction[]> => {
      if (!businessId) return []

      let collection = db.transactions
        .where('business_id')
        .equals(businessId)
        .filter((tx) => tx.deleted_at === null)

      if (filter?.type && filter.type !== 'all') {
        const targetType = filter.type
        collection = collection.filter((tx) => tx.type === targetType)
      }

      if (filter?.categoryId) {
        const catId = filter.categoryId
        collection = collection.filter((tx) => tx.category_id === catId)
      }

      if (filter?.startDate) {
        const start = filter.startDate
        collection = collection.filter((tx) => tx.transaction_at >= start)
      }

      if (filter?.endDate) {
        const end = filter.endDate
        collection = collection.filter((tx) => tx.transaction_at <= end)
      }

      const results = await collection.toArray()
      // Urutkan dari transaksi paling baru
      return results.sort(
        (a, b) => new Date(b.transaction_at).getTime() - new Date(a.transaction_at).getTime()
      )
    },
    [businessId, filter?.type, filter?.categoryId, filter?.startDate, filter?.endDate]
  )

  return {
    transactions: transactions ?? [],
    loading: transactions === undefined,
  }
}
