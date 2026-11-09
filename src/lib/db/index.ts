import Dexie, { type EntityTable } from 'dexie'
import type {
  BusinessType,
  DebtStatus,
  InvitationStatus,
  TransactionType,
  UserPlan,
  UserRole,
  UserStatus,
} from '@/lib/supabase/types'

export interface LocalProfile {
  id: string
  email: string
  full_name: string
  avatar_url: string | null
  plan: UserPlan
  status: UserStatus
  created_at: string
  updated_at: string
}

export interface LocalBusiness {
  id: string
  name: string
  type: BusinessType
  owner_id: string
  status: string
  deleted_at: string | null
  created_at: string
  updated_at: string
}

export interface LocalMember {
  id: string
  business_id: string
  user_id: string
  role: UserRole
  joined_at: string
  updated_at: string
}

export interface LocalCategory {
  id: string
  business_id: string
  name: string
  type: TransactionType
  is_default: boolean
  deleted_at: string | null
  created_at: string
  updated_at: string
}

export interface LocalTransaction {
  id: string
  business_id: string
  created_by: string
  type: TransactionType
  amount: number
  category_id: string | null
  note: string | null
  transaction_at: string
  deleted_at: string | null
  created_at: string
  updated_at: string
}

export interface LocalDebt {
  id: string
  business_id: string
  created_by: string
  customer_name: string
  customer_phone: string | null
  amount: number
  due_date: string | null
  status: DebtStatus
  note: string | null
  deleted_at: string | null
  created_at: string
  updated_at: string
}

export interface LocalInvitation {
  id: string
  business_id: string
  email: string
  role: UserRole
  token: string
  status: InvitationStatus
  invited_by: string | null
  expires_at: string
  created_at: string
  updated_at: string
}

export interface OutboxItem {
  id?: number
  table: string
  operation: 'insert' | 'update' | 'delete'
  payload: Record<string, unknown>
  created_at: string
  retries: number
  last_error: string | null
}

export interface SyncMeta {
  table_name: string
  last_pulled_at: string | null
}

export class CatatWarungDB extends Dexie {
  profiles!: EntityTable<LocalProfile, 'id'>
  businesses!: EntityTable<LocalBusiness, 'id'>
  members!: EntityTable<LocalMember, 'id'>
  categories!: EntityTable<LocalCategory, 'id'>
  transactions!: EntityTable<LocalTransaction, 'id'>
  debts!: EntityTable<LocalDebt, 'id'>
  invitations!: EntityTable<LocalInvitation, 'id'>
  outbox!: EntityTable<OutboxItem, 'id'>
  sync_meta!: EntityTable<SyncMeta, 'table_name'>

  constructor() {
    super('catatwarung')
    this.version(1).stores({
      profiles: 'id, email, updated_at',
      businesses: 'id, owner_id, updated_at',
      members: 'id, business_id, user_id, updated_at',
      categories: 'id, business_id, type, updated_at',
      transactions: 'id, business_id, created_by, type, transaction_at, updated_at',
      debts: 'id, business_id, created_by, status, updated_at',
      invitations: 'id, business_id, email, token, updated_at',
      outbox: '++id, table, operation, created_at',
      sync_meta: 'table_name',
    })
  }
}

export const db = new CatatWarungDB()
