import { useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'
import { db } from '@/lib/db'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'

export function useRealtimeSync(businessId: string | null | undefined) {
  useEffect(() => {
    if (!businessId) return

    const channel = supabase
      .channel(`biz-realtime-${businessId}`)
      // 1. Dengarkan transaksi baru / update / soft delete
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'transactions',
          filter: `business_id=eq.${businessId}`,
        },
        async (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === 'DELETE') {
            await db.transactions.delete(String(payload.old['id']))
          } else if (payload.new) {
            await db.transactions.put(payload.new as never)
          }
        }
      )
      // 2. Dengarkan kasbon baru / update / status lunas
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'debts',
          filter: `business_id=eq.${businessId}`,
        },
        async (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === 'DELETE') {
            await db.debts.delete(String(payload.old['id']))
          } else if (payload.new) {
            await db.debts.put(payload.new as never)
          }
        }
      )
      // 3. Dengarkan anggota baru
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'business_members',
          filter: `business_id=eq.${businessId}`,
        },
        async (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === 'DELETE') {
            await db.members.delete(String(payload.old['id']))
          } else if (payload.new) {
            await db.members.put(payload.new as never)
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [businessId])
}
