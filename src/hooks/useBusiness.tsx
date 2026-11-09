import { createContext, useContext, useEffect, useState, type ReactNode, useCallback } from 'react'
import { supabase } from '@/lib/supabase/client'
import { useAuth } from '@/features/auth/useAuth'
import type { Tables } from '@/lib/supabase/types'
import { db } from '@/lib/db'

export type Business = Tables<'businesses'>
export type MemberRole = 'owner' | 'manager' | 'staff'

export interface UserBusinessMembership {
  business: Business
  role: MemberRole
}

interface BusinessContextValue {
  businesses: UserBusinessMembership[]
  current: Business | null
  currentRole: MemberRole | null
  loading: boolean
  setCurrentBusinessId: (id: string) => void
  refreshBusinesses: () => Promise<void>
  createBusiness: (name: string, type: string) => Promise<{ data: Business | null; error: Error | null }>
}

const BusinessContext = createContext<BusinessContextValue | null>(null)

const STORAGE_KEY = 'cw_active_biz'

export function BusinessProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [memberships, setMemberships] = useState<UserBusinessMembership[]>([])
  const [currentId, setCurrentId] = useState<string | null>(() => localStorage.getItem(STORAGE_KEY))
  const [loading, setLoading] = useState(true)

  const fetchBusinesses = useCallback(async () => {
    setLoading(true)
    if (!user) {
      setMemberships([])
      setCurrentId(null)
      setLoading(false)
      return
    }

    // 1. Ambil keanggotaan dari business_members
    const { data: memberData } = await supabase
      .from('business_members')
      .select('role, businesses(*)')
      .eq('user_id', user.id)

    // 2. Ambil juga usaha di mana user adalah owner langsung
    const { data: ownedBusinesses } = await supabase
      .from('businesses')
      .select('*')
      .eq('owner_id', user.id)
      .is('deleted_at', null)

    const list: UserBusinessMembership[] = []
    const seenBizIds = new Set<string>()

    // Masukkan dari business_members
    if (memberData) {
      for (const row of memberData) {
        if (row.businesses) {
          const b = row.businesses as unknown as Business
          if (!seenBizIds.has(b.id)) {
            seenBizIds.add(b.id)
            list.push({
              business: b,
              role: row.role as MemberRole,
            })
            // Simpan ke Dexie lokal agar offline tersedia di device ini
            await db.businesses.put(b as never)
          }
        }
      }
    }

    // Masukkan usaha yang dimiliki langsung (jika belum ada di list)
    if (ownedBusinesses) {
      for (const b of ownedBusinesses) {
        if (!seenBizIds.has(b.id)) {
          seenBizIds.add(b.id)
          list.push({
            business: b,
            role: 'owner',
          })
          // Self-heal: daftarkan ke business_members jika belum
          supabase
            .from('business_members')
            .upsert({ business_id: b.id, user_id: user.id, role: 'owner' }, { onConflict: 'business_id,user_id' })
            .then(() => {})
          await db.businesses.put(b as never)
        }
      }
    }

    setMemberships(list)

    // Tentukan current business aktif
    if (list.length > 0) {
      const saved = localStorage.getItem(STORAGE_KEY)
      const found = list.find((m) => m.business.id === saved)
      if (found) {
        setCurrentId(found.business.id)
      } else {
        setCurrentId(list[0].business.id)
        localStorage.setItem(STORAGE_KEY, list[0].business.id)
      }
    } else {
      setCurrentId(null)
      localStorage.removeItem(STORAGE_KEY)
    }

    setLoading(false)
  }, [user])

  useEffect(() => {
    fetchBusinesses()
  }, [fetchBusinesses])

  const setCurrentBusinessId = (id: string) => {
    setCurrentId(id)
    localStorage.setItem(STORAGE_KEY, id)
  }

  const createBusiness = async (name: string, type: string) => {
    if (!user) return { data: null, error: new Error('User belum login') }

    // Pastikan baris profiles sudah ada (idempoten)
    await supabase.from('profiles').upsert(
      {
        id: user.id,
        email: user.email ?? '',
        full_name:
          user.user_metadata['full_name'] ||
          user.user_metadata['name'] ||
          user.email?.split('@')[0] ||
          'Pengguna',
      },
      { onConflict: 'id' }
    )

    const { data, error } = await supabase
      .from('businesses')
      .insert({
        name,
        type,
        owner_id: user.id,
      })
      .select()
      .single()

    if (error) {
      return { data: null, error: new Error(error.message) }
    }

    // Pastikan juga di-insert ke business_members
    if (data) {
      await supabase.from('business_members').upsert(
        { business_id: data.id, user_id: user.id, role: 'owner' },
        { onConflict: 'business_id,user_id' }
      )
      await db.businesses.put(data as never)
    }

    await fetchBusinesses()
    if (data) {
      setCurrentBusinessId(data.id)
    }

    return { data: data as Business, error: null }
  }

  const currentMembership = memberships.find((m) => m.business.id === currentId) ?? null

  return (
    <BusinessContext.Provider
      value={{
        businesses: memberships,
        current: currentMembership?.business ?? null,
        currentRole: currentMembership?.role ?? null,
        loading,
        setCurrentBusinessId,
        refreshBusinesses: fetchBusinesses,
        createBusiness,
      }}
    >
      {children}
    </BusinessContext.Provider>
  )
}

export function useBusiness() {
  const ctx = useContext(BusinessContext)
  if (!ctx) throw new Error('useBusiness harus dipakai di dalam BusinessProvider')
  return ctx
}
