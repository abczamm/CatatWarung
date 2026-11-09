import { useState, useMemo } from 'react'
import { useBusiness } from '@/hooks/useBusiness'
import { useAuth } from '@/features/auth/useAuth'
import { useLiveDebts } from './useLiveDebts'
import { createDebt, markDebtPaid, deleteDebt } from '@/lib/db/debtRepo'
import { formatRupiah } from '@/utils/currency'
import { formatDateShort } from '@/utils/date'
import { createDebtReminderUrl } from '@/utils/whatsapp'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'

export default function BukuKasbonPage() {
  const { current, currentRole } = useBusiness()
  const { user } = useAuth()
  const [filterStatus, setFilterStatus] = useState<'all' | 'unpaid' | 'paid'>('unpaid')

  // Modal Tambah Kasbon
  const [openAdd, setOpenAdd] = useState(false)
  const [custName, setCustName] = useState('')
  const [custPhone, setCustPhone] = useState('')
  const [amountStr, setAmountStr] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  // Konfirmasi aksi
  const [actionLoading, setActionLoading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const canManage = currentRole === 'owner' || currentRole === 'manager'

  const { debts } = useLiveDebts(current?.id, filterStatus)

  // Hitung total kasbon yang belum lunas
  const totalUnpaid = useMemo(() => {
    return debts
      .filter((d) => d.status === 'unpaid')
      .reduce((sum, d) => sum + d.amount, 0)
  }, [debts])

  const handleSaveDebt = async (e: React.FormEvent) => {
    e.preventDefault()
    const amount = parseInt(amountStr, 10)
    if (!custName.trim() || isNaN(amount) || amount <= 0 || !current || !user) {
      alert('Nama dan nominal kasbon wajib diisi dengan benar')
      return
    }

    setSaving(true)
    try {
      await createDebt({
        business_id: current.id,
        created_by: user.id,
        customer_name: custName.trim(),
        customer_phone: custPhone.trim() || null,
        amount,
        due_date: dueDate || null,
        note: note.trim() || null,
      })

      // Reset
      setCustName('')
      setCustPhone('')
      setAmountStr('')
      setDueDate('')
      setNote('')
      setOpenAdd(false)
    } finally {
      setSaving(false)
    }
  }

  const handleMarkPaid = async (id: string) => {
    if (!canManage) return
    setActionLoading(true)
    try {
      await markDebtPaid(id)
    } finally {
      setActionLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!deletingId || !canManage) return
    setActionLoading(true)
    try {
      await deleteDebt(deletingId)
      setDeletingId(null)
    } finally {
      setActionLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-3 space-y-4">
      {/* Header Ringkasan Kasbon */}
      <div className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold text-stone-400 uppercase tracking-wide">
            Total Utang Pelanggan
          </span>
          <p className="text-2xl font-extrabold text-expense-default mt-0.5">
            {formatRupiah(totalUnpaid)}
          </p>
          <span className="text-xs text-stone-500">
            {debts.filter((d) => d.status === 'unpaid').length} catatan belum lunas
          </span>
        </div>

        <Button size="sm" onClick={() => setOpenAdd(true)}>
          + Catat Kasbon
        </Button>
      </div>

      {/* Filter Status (Belum Lunas / Lunas / Semua) */}
      <div className="flex gap-1.5 text-xs">
        {[
          { id: 'unpaid', label: 'Belum Lunas' },
          { id: 'paid', label: 'Sudah Lunas' },
          { id: 'all', label: 'Semua Kasbon' },
        ].map((s) => (
          <button
            key={s.id}
            onClick={() => setFilterStatus(s.id as typeof filterStatus)}
            className={[
              'px-3 py-1.5 rounded-full font-semibold transition-colors',
              filterStatus === s.id
                ? 'bg-stone-900 text-white'
                : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50',
            ].join(' ')}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Daftar Kasbon */}
      {debts.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-stone-100 p-6">
          <p className="text-stone-400 text-sm">Tidak ada catatan kasbon</p>
        </div>
      ) : (
        <div className="space-y-3">
          {debts.map((d) => {
            const isPaid = d.status === 'paid'
            const isOverdue = !isPaid && d.due_date && new Date(d.due_date) < new Date()

            return (
              <div
                key={d.id}
                className="bg-white rounded-2xl border border-stone-100 shadow-sm p-4 space-y-3 hover:border-stone-200 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-stone-900 text-base">{d.customer_name}</h3>
                    {d.customer_phone && (
                      <p className="text-xs text-stone-400">{d.customer_phone}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <span
                      className={[
                        'font-bold text-lg block',
                        isPaid ? 'text-stone-400 line-through' : 'text-expense-default',
                      ].join(' ')}
                    >
                      {formatRupiah(d.amount)}
                    </span>
                    <Badge variant={isPaid ? 'neutral' : isOverdue ? 'expense' : 'warning'}>
                      {isPaid ? 'Lunas' : isOverdue ? 'Jatuh Tempo' : 'Belum Lunas'}
                    </Badge>
                  </div>
                </div>

                {d.note && (
                  <p className="text-xs text-stone-600 bg-stone-50 p-2 rounded-lg">{d.note}</p>
                )}

                <div className="flex items-center justify-between text-xs text-stone-400 pt-1 border-t border-stone-100">
                  <span>
                    {d.due_date ? `Jatuh tempo: ${formatDateShort(d.due_date)}` : 'Tanpa tempo'}
                  </span>

                  <div className="flex items-center gap-2">
                    {/* Tombol WhatsApp Reminder */}
                    {!isPaid && d.customer_phone && current && (
                      <a
                        href={createDebtReminderUrl({
                          customerName: d.customer_name,
                          phone: d.customer_phone,
                          amount: d.amount,
                          businessName: current.name,
                          dueDate: d.due_date,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-income-dark hover:underline"
                      >
                        <svg className="w-4 h-4 fill-current text-green-600" viewBox="0 0 24 24">
                          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.771-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.007c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86.173.086.275.073.376-.044.101-.116.433-.506.549-.68.116-.173.231-.145.39-.086s1.011.477 1.184.564.289.13.332.202c.043.072.043.419-.101.824z" />
                        </svg>
                        Ingatkan WA
                      </a>
                    )}

                    {canManage && !isPaid && (
                      <button
                        onClick={() => handleMarkPaid(d.id)}
                        disabled={actionLoading}
                        className="font-semibold text-brand-600 hover:text-brand-700 underline"
                      >
                        Tandai Lunas
                      </button>
                    )}

                    {canManage && (
                      <button
                        onClick={() => setDeletingId(d.id)}
                        className="text-stone-400 hover:text-expense-default"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal Tambah Kasbon */}
      <Modal
        open={openAdd}
        onClose={() => setOpenAdd(false)}
        title="Catat Kasbon Pelanggan"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setOpenAdd(false)}>
              Batal
            </Button>
            <Button fullWidth onClick={handleSaveDebt} loading={saving}>
              Simpan Kasbon
            </Button>
          </div>
        }
      >
        <form onSubmit={handleSaveDebt} className="space-y-3">
          <Input
            label="Nama Pelanggan"
            placeholder="Contoh: Pak Budi"
            value={custName}
            onChange={(e) => setCustName(e.target.value)}
            required
            autoFocus
          />

          <Input
            label="Nomor WhatsApp (Opsional)"
            placeholder="Contoh: 081234567890"
            value={custPhone}
            onChange={(e) => setCustPhone(e.target.value)}
            hint="Untuk mengirim pengingat sopan via WA"
          />

          <div>
            <label className="text-xs font-semibold text-stone-600">Nominal Kasbon (Rp)</label>
            <input
              type="number"
              placeholder="0"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              className="w-full h-12 px-3.5 mt-1 rounded-xl border border-stone-200 text-lg font-bold focus:outline-none focus:ring-2 focus:ring-brand-500"
              required
            />
          </div>

          <Input
            label="Jatuh Tempo (Opsional)"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />

          <Input
            label="Barang / Catatan"
            placeholder="Contoh: Beras 5kg, Telur 1kg"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </form>
      </Modal>

      {/* Modal Hapus Kasbon */}
      <Modal
        open={deletingId !== null}
        onClose={() => setDeletingId(null)}
        title="Hapus Catatan Kasbon?"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setDeletingId(null)}>
              Batal
            </Button>
            <Button variant="danger" fullWidth onClick={handleDelete} loading={actionLoading}>
              Ya, Hapus
            </Button>
          </div>
        }
      >
        <p className="text-sm text-stone-600">
          Catatan kasbon ini akan dihapus dari daftar. Pastikan pelanggan memang tidak memiliki kewajiban lagi.
        </p>
      </Modal>
    </div>
  )
}
