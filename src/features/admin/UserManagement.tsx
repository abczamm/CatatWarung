import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { formatDate } from '@/utils/date'
import type { Tables } from '@/lib/supabase/types'

type Profile = Tables<'profiles'>

export function UserManagement() {
  const [users, setUsers] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all')

  // Modal aksi suspend/activate
  const [targetUser, setTargetUser] = useState<Profile | null>(null)
  const [actionType, setActionType] = useState<'suspend' | 'activate' | 'plan' | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<'free' | 'premium'>('free')
  const [actionLoading, setActionLoading] = useState(false)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    let query = supabase.from('profiles').select('*').order('created_at', { ascending: false })

    if (statusFilter !== 'all') {
      query = query.eq('status', statusFilter)
    }

    if (search.trim()) {
      query = query.or(`email.ilike.%${search.trim()}%,full_name.ilike.%${search.trim()}%`)
    }

    const { data } = await query
    if (data) setUsers(data)
    setLoading(false)
  }, [search, statusFilter])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  const handleToggleStatus = async () => {
    if (!targetUser || !actionType) return
    setActionLoading(true)
    try {
      const nextStatus = actionType === 'suspend' ? 'suspended' : 'active'
      const { error } = await supabase.rpc('admin_toggle_user_status', {
        p_target_user_id: targetUser.id,
        p_status: nextStatus,
      })
      if (error) throw new Error(error.message)
      setTargetUser(null)
      setActionType(null)
      await fetchUsers()
    } catch (err) {
      alert(`Gagal: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setActionLoading(false)
    }
  }

  const handleChangePlan = async () => {
    if (!targetUser) return
    setActionLoading(true)
    try {
      const { error } = await supabase.rpc('admin_change_user_plan', {
        p_target_user_id: targetUser.id,
        p_plan: selectedPlan,
      })
      if (error) throw new Error(error.message)
      setTargetUser(null)
      setActionType(null)
      await fetchUsers()
    } catch (err) {
      alert(`Gagal: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          placeholder="Cari nama atau email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 h-11 px-3.5 rounded-xl border border-stone-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="h-11 px-3 rounded-xl border border-stone-200 bg-white text-xs font-semibold text-stone-700 focus:outline-none"
        >
          <option value="all">Semua Status</option>
          <option value="active">Hanya Aktif</option>
          <option value="suspended">Hanya Ditangguhkan</option>
        </select>
      </div>

      {/* Tabel Pengguna */}
      <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-xs text-stone-400">Memuat pengguna...</div>
        ) : users.length === 0 ? (
          <div className="p-8 text-center text-xs text-stone-400">Tidak ada pengguna ditemukan</div>
        ) : (
          <div className="divide-y divide-stone-100 overflow-x-auto">
            {users.map((u) => {
              const isSuspended = u.status === 'suspended'

              return (
                <div key={u.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-stone-900 text-sm truncate">{u.full_name}</p>
                      <Badge variant={isSuspended ? 'expense' : 'income'}>
                        {isSuspended ? 'Suspended' : 'Aktif'}
                      </Badge>
                      <Badge variant="brand" className="uppercase text-[10px]">
                        {u.plan}
                      </Badge>
                    </div>
                    <p className="text-xs text-stone-400 truncate mt-0.5">{u.email}</p>
                    <p className="text-[11px] text-stone-400 mt-1">
                      Terdaftar: {formatDate(u.created_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => {
                        setTargetUser(u)
                        setSelectedPlan(u.plan as 'free' | 'premium')
                        setActionType('plan')
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs font-semibold text-stone-600 hover:bg-stone-50"
                    >
                      Ubah Paket
                    </button>

                    <button
                      onClick={() => {
                        setTargetUser(u)
                        setActionType(isSuspended ? 'activate' : 'suspend')
                      }}
                      className={[
                        'px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                        isSuspended
                          ? 'bg-income-light text-income-dark hover:bg-green-200'
                          : 'bg-expense-light text-expense-dark hover:bg-red-200',
                      ].join(' ')}
                    >
                      {isSuspended ? 'Aktifkan' : 'Suspend'}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Modal Konfirmasi Suspend / Activate */}
      <Modal
        open={actionType === 'suspend' || actionType === 'activate'}
        onClose={() => {
          setTargetUser(null)
          setActionType(null)
        }}
        title={actionType === 'suspend' ? 'Tangguhkan Akun Pengguna?' : 'Aktifkan Kembali Akun?'}
        footer={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => {
                setTargetUser(null)
                setActionType(null)
              }}
            >
              Batal
            </Button>
            <Button
              variant={actionType === 'suspend' ? 'danger' : 'primary'}
              fullWidth
              onClick={handleToggleStatus}
              loading={actionLoading}
            >
              {actionType === 'suspend' ? 'Ya, Suspend' : 'Ya, Aktifkan'}
            </Button>
          </div>
        }
      >
        <p className="text-sm text-stone-600">
          {actionType === 'suspend'
            ? `Pengguna ${targetUser?.full_name} (${targetUser?.email}) tidak akan bisa masuk ke aplikasi lagi sampai diaktifkan kembali. Tindakan ini akan dicatat di audit log.`
            : `Pengguna ${targetUser?.full_name} akan dapat masuk kembali ke CatatWarung.`}
        </p>
      </Modal>

      {/* Modal Ubah Paket */}
      <Modal
        open={actionType === 'plan'}
        onClose={() => {
          setTargetUser(null)
          setActionType(null)
        }}
        title="Ubah Paket Pengguna"
        footer={
          <div className="flex gap-2">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => {
                setTargetUser(null)
                setActionType(null)
              }}
            >
              Batal
            </Button>
            <Button fullWidth onClick={handleChangePlan} loading={actionLoading}>
              Simpan Paket
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <p className="text-sm text-stone-600">
            Pilih paket untuk <strong>{targetUser?.full_name}</strong>:
          </p>

          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'free', label: 'Paket Free', desc: '1 Usaha, 2 Anggota' },
              { id: 'premium', label: 'Paket Premium', desc: '3 Usaha, 10 Anggota' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPlan(p.id as 'free' | 'premium')}
                className={[
                  'p-3 rounded-xl border text-left transition-all',
                  selectedPlan === p.id
                    ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-500/20'
                    : 'border-stone-200 bg-white',
                ].join(' ')}
              >
                <p className="font-semibold text-stone-900 text-sm">{p.label}</p>
                <p className="text-xs text-stone-500 mt-0.5">{p.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  )
}
