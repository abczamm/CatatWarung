import { useState, useEffect, useCallback } from 'react'
import { useBusiness } from '@/hooks/useBusiness'
import { useAuth } from '@/features/auth/useAuth'
import { supabase } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import type { UserRole } from '@/lib/supabase/types'

interface MemberItem {
  id: string
  user_id: string
  role: UserRole
  joined_at: string
  profile?: {
    email: string
    full_name: string
  }
}

interface InvitationItem {
  id: string
  email: string
  role: UserRole
  token: string
  expires_at: string
}

const roleNames: Record<UserRole, { label: string; variant: 'brand' | 'warning' | 'neutral' }> = {
  owner: { label: 'Pemilik (Owner)', variant: 'brand' },
  manager: { label: 'Pengelola (Manager)', variant: 'warning' },
  staff: { label: 'Pegawai (Staff)', variant: 'neutral' },
}

export default function AnggotaPage() {
  const { current, currentRole } = useBusiness()
  const { user, profile } = useAuth()

  const [members, setMembers] = useState<MemberItem[]>([])
  const [invitations, setInvitations] = useState<InvitationItem[]>([])
  const [loading, setLoading] = useState(true)

  // Batas paket
  const [maxMembers, setMaxMembers] = useState(2)

  // Modal undang
  const [openInvite, setOpenInvite] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'manager' | 'staff'>('staff')
  const [inviting, setInviting] = useState(false)
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [createdInviteToken, setCreatedInviteToken] = useState<string | null>(null)

  // Modal ubah peran & hapus anggota
  const [targetMember, setTargetMember] = useState<MemberItem | null>(null)
  const [selectedNewRole, setSelectedNewRole] = useState<UserRole>('staff')
  const [actionLoading, setActionLoading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const isOwner = currentRole === 'owner'
  const isManager = currentRole === 'manager'
  const canInvite = isOwner || isManager

  const fetchMembersAndLimits = useCallback(async () => {
    if (!current) return
    setLoading(true)

    // 1. Ambil anggota beserta profilnya
    const { data: memData } = await supabase
      .from('business_members')
      .select('id, user_id, role, joined_at, profiles(email, full_name)')
      .eq('business_id', current.id)

    if (memData) {
      const list: MemberItem[] = memData.map((m) => {
        const row = m as typeof m & { profiles: { email: string; full_name: string } | null }
        return {
          id: row.id,
          user_id: row.user_id,
          role: row.role as UserRole,
          joined_at: row.joined_at,
          profile: row.profiles ?? undefined,
        }
      })
      setMembers(list)
    }

    // 2. Ambil undangan pending jika canInvite
    if (canInvite) {
      const { data: invData } = await supabase
        .from('invitations')
        .select('id, email, role, token, expires_at')
        .eq('business_id', current.id)
        .eq('status', 'pending')

      if (invData) {
        setInvitations(invData as unknown as InvitationItem[])
      }
    }

    // 3. Ambil batas kuota paket
    const userPlan = profile?.plan ?? 'free'
    const { data: limData } = await supabase
      .from('plan_limits')
      .select('max_members')
      .eq('plan', userPlan)
      .single()

    if (limData) {
      setMaxMembers(limData.max_members)
    }

    setLoading(false)
  }, [current, canInvite, profile?.plan])

  useEffect(() => {
    fetchMembersAndLimits()
  }, [fetchMembersAndLimits])

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteEmail.trim() || !current) return

    setInviting(true)
    setInviteError(null)

    try {
      // Periksa kuota anggota
      if (members.length >= maxMembers) {
        throw new Error(
          `Batas maksimal anggota (${maxMembers} orang) untuk paket ini sudah tercapai. Upgrade ke Premium untuk menambah lebih banyak anggota.`
        )
      }

      const { data, error } = await supabase
        .from('invitations')
        .insert({
          business_id: current.id,
          email: inviteEmail.trim().toLowerCase(),
          role: inviteRole,
          invited_by: user?.id ?? null,
        })
        .select()
        .single()

      if (error) {
        throw new Error(error.message)
      }

      setCreatedInviteToken(data.token)
      await fetchMembersAndLimits()
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : String(err))
    } finally {
      setInviting(false)
    }
  }

  const handleRevokeInvite = async (invId: string) => {
    await supabase.from('invitations').delete().eq('id', invId)
    await fetchMembersAndLimits()
  }

  const handleUpdateRole = async () => {
    if (!targetMember || !isOwner) return
    setActionLoading(true)
    try {
      await supabase
        .from('business_members')
        .update({ role: selectedNewRole })
        .eq('id', targetMember.id)
      setTargetMember(null)
      await fetchMembersAndLimits()
    } finally {
      setActionLoading(false)
    }
  }

  const handleDeleteMember = async () => {
    if (!deletingId || !isOwner) return
    setActionLoading(true)
    try {
      await supabase.from('business_members').delete().eq('id', deletingId)
      setDeletingId(null)
      await fetchMembersAndLimits()
    } finally {
      setActionLoading(false)
    }
  }

  const getInviteShareText = (token: string) => {
    const link = `${window.location.origin}/onboarding/gabung?token=${token}`
    return `Halo! Kamu diundang bergabung untuk mengelola pembukuan warung *${current?.name}* di aplikasi CatatWarung.\n\nKlik tautan ini untuk langsung bergabung:\n${link}`
  }

  return (
    <div className="max-w-md mx-auto px-4 py-4 space-y-5">
      {/* Kartu Kuota Anggota */}
      <div className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold text-stone-400 uppercase tracking-wide">
            Kuota Anggota Usaha
          </span>
          <p className="text-xl font-extrabold text-stone-900 mt-0.5">
            {members.length} / {maxMembers} Orang
          </p>
          <span className="text-xs text-stone-500">
            {members.length >= maxMembers
              ? 'Kuota penuh untuk paket Free'
              : `Tersisa ${maxMembers - members.length} slot anggota`}
          </span>
        </div>

        {canInvite && (
          <Button
            size="sm"
            onClick={() => {
              setCreatedInviteToken(null)
              setInviteEmail('')
              setInviteError(null)
              setOpenInvite(true)
            }}
          >
            + Undang
          </Button>
        )}
      </div>

      {/* Daftar Anggota Aktif */}
      <div className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden divide-y divide-stone-100">
        <div className="p-3.5 bg-stone-50/50">
          <h2 className="text-xs font-bold text-stone-500 uppercase tracking-wide">
            Anggota Terdaftar
          </h2>
        </div>

        {loading ? (
          <div className="p-6 text-center text-xs text-stone-400">Memuat anggota...</div>
        ) : (
          members.map((m) => {
            const isSelf = m.user_id === user?.id
            const roleInfo = roleNames[m.role]

            return (
              <div key={m.id} className="p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-stone-900 text-sm truncate">
                      {m.profile?.full_name ?? 'Pengguna'}
                    </p>
                    {isSelf && (
                      <span className="text-[10px] bg-stone-100 text-stone-600 px-1.5 py-0.5 rounded font-semibold">
                        Kamu
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-400 truncate mt-0.5">{m.profile?.email}</p>
                  <div className="mt-1">
                    <Badge variant={roleInfo.variant}>{roleInfo.label}</Badge>
                  </div>
                </div>

                {/* Aksi Owner untuk Ubah Peran / Hapus */}
                {isOwner && !isSelf && (
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <button
                      onClick={() => {
                        setTargetMember(m)
                        setSelectedNewRole(m.role)
                      }}
                      className="text-xs text-brand-600 hover:text-brand-700 underline font-medium"
                    >
                      Ubah Peran
                    </button>
                    <button
                      onClick={() => setDeletingId(m.id)}
                      className="text-xs text-stone-400 hover:text-expense-default underline"
                    >
                      Keluarkan
                    </button>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>

      {/* Daftar Undangan Menunggu Penerimaan */}
      {canInvite && invitations.length > 0 && (
        <div className="bg-white rounded-2xl border border-stone-100 shadow-sm overflow-hidden divide-y divide-stone-100">
          <div className="p-3.5 bg-amber-50/50 flex items-center justify-between">
            <h2 className="text-xs font-bold text-amber-800 uppercase tracking-wide">
              Menunggu Diterima ({invitations.length})
            </h2>
          </div>

          {invitations.map((inv) => (
            <div key={inv.id} className="p-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-stone-900 text-sm truncate">{inv.email}</p>
                <Badge variant="warning" className="text-[10px] mt-1 capitalize">
                  Sebagai {inv.role}
                </Badge>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(getInviteShareText(inv.token))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-lg bg-green-50 text-green-700 hover:bg-green-100 text-xs font-semibold inline-flex items-center gap-1"
                >
                  Bagikan WA
                </a>

                <button
                  onClick={() => handleRevokeInvite(inv.id)}
                  className="text-xs text-stone-400 hover:text-expense-default underline"
                >
                  Batal
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Matriks Hak Akses Peran untuk Edukasi Pengguna */}
      <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200/70 text-xs text-stone-600 space-y-2">
        <p className="font-bold text-stone-800">Tingkat Hak Akses:</p>
        <ul className="space-y-1 list-disc pl-4 text-stone-500">
          <li><strong>Pemilik (Owner)</strong>: Akses penuh, kelola anggota, hapus usaha.</li>
          <li><strong>Pengelola (Manager)</strong>: Catat & edit transaksi, lihat laporan, undang staff.</li>
          <li><strong>Pegawai (Staff)</strong>: Hanya catat transaksi & kasbon, hanya melihat data miliknya.</li>
        </ul>
      </div>

      {/* Modal Undang Anggota */}
      <Modal
        open={openInvite}
        onClose={() => setOpenInvite(false)}
        title="Undang Anggota Baru"
        footer={
          createdInviteToken ? (
            <Button fullWidth onClick={() => setOpenInvite(false)}>
              Selesai
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="secondary" fullWidth onClick={() => setOpenInvite(false)}>
                Batal
              </Button>
              <Button fullWidth onClick={handleSendInvite} loading={inviting}>
                Kirim Undangan
              </Button>
            </div>
          )
        }
      >
        {createdInviteToken ? (
          <div className="space-y-4 text-center py-2">
            <div className="w-12 h-12 rounded-full bg-income-light text-income-dark flex items-center justify-center mx-auto text-xl">
              ✓
            </div>
            <div>
              <h3 className="font-bold text-stone-900 text-base">Undangan Berhasil Dibuat!</h3>
              <p className="text-xs text-stone-500 mt-1">
                Bagikan tautan berikut ke calon anggota agar langsung bergabung ke {current?.name}:
              </p>
            </div>

            <div className="p-3 bg-stone-100 rounded-xl text-xs font-mono break-all text-stone-700">
              {`${window.location.origin}/onboarding/gabung?token=${createdInviteToken}`}
            </div>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(getInviteShareText(createdInviteToken))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 h-12 rounded-xl bg-income-default hover:bg-income-dark text-white font-bold text-sm shadow-sm"
            >
              Kirim via WhatsApp
            </a>
          </div>
        ) : (
          <form onSubmit={handleSendInvite} className="space-y-4">
            {inviteError && (
              <p className="text-xs text-expense-default bg-expense-light/50 p-2.5 rounded-xl font-medium">
                {inviteError}
              </p>
            )}

            <Input
              label="Email Google Pengguna"
              type="email"
              placeholder="nama@gmail.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              hint="Penerima wajib masuk menggunakan akun Google dengan email ini."
              required
              autoFocus
            />

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-600">Peran yang Diberikan</label>
              <div className="grid grid-cols-2 gap-2">
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => setInviteRole('manager')}
                    className={[
                      'p-2.5 rounded-xl border text-xs font-semibold text-center transition-all',
                      inviteRole === 'manager'
                        ? 'border-brand-500 bg-brand-50 text-brand-700 ring-2 ring-brand-500/20'
                        : 'border-stone-200 text-stone-600 bg-white',
                    ].join(' ')}
                  >
                    Pengelola (Manager)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setInviteRole('staff')}
                  className={[
                    'p-2.5 rounded-xl border text-xs font-semibold text-center transition-all',
                    inviteRole === 'staff'
                      ? 'border-brand-500 bg-brand-50 text-brand-700 ring-2 ring-brand-500/20'
                      : 'border-stone-200 text-stone-600 bg-white',
                  ].join(' ')}
                >
                  Pegawai (Staff)
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Ubah Peran */}
      <Modal
        open={targetMember !== null}
        onClose={() => setTargetMember(null)}
        title="Ubah Peran Anggota"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setTargetMember(null)}>
              Batal
            </Button>
            <Button fullWidth onClick={handleUpdateRole} loading={actionLoading}>
              Simpan
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-stone-600">
            Pilih hak akses baru untuk <strong>{targetMember?.profile?.full_name}</strong>:
          </p>

          <div className="space-y-2">
            {[
              { id: 'manager', label: 'Pengelola (Manager)', desc: 'Bisa lihat laporan, edit transaksi, undang staff' },
              { id: 'staff', label: 'Pegawai (Staff)', desc: 'Hanya bisa mencatat kas harian & melihat miliknya' },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedNewRole(r.id as UserRole)}
                className={[
                  'w-full p-3 rounded-xl border text-left transition-all',
                  selectedNewRole === r.id
                    ? 'border-brand-500 bg-brand-50/60 ring-2 ring-brand-500/20'
                    : 'border-stone-200 bg-white',
                ].join(' ')}
              >
                <p className="font-semibold text-stone-900 text-sm">{r.label}</p>
                <p className="text-xs text-stone-500">{r.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </Modal>

      {/* Modal Konfirmasi Keluarkan Anggota */}
      <Modal
        open={deletingId !== null}
        onClose={() => setDeletingId(null)}
        title="Keluarkan Anggota?"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setDeletingId(null)}>
              Batal
            </Button>
            <Button variant="danger" fullWidth onClick={handleDeleteMember} loading={actionLoading}>
              Ya, Keluarkan
            </Button>
          </div>
        }
      >
        <p className="text-sm text-stone-600">
          Anggota ini tidak akan bisa lagi membuka atau mencatat transaksi di usaha ini.
        </p>
      </Modal>
    </div>
  )
}
