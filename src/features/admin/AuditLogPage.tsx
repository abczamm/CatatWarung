import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'
import { formatDateTime } from '@/utils/date'
import type { Tables } from '@/lib/supabase/types'

type AuditLog = Tables<'audit_logs'>

const actionLabels: Record<string, { label: string; color: string }> = {
  suspend_user: { label: 'Tangguhkan Pengguna', color: 'text-expense-dark bg-expense-light' },
  activate_user: { label: 'Aktifkan Pengguna', color: 'text-income-dark bg-income-light' },
  change_user_plan: { label: 'Ubah Paket Akun', color: 'text-brand-700 bg-brand-100' },
}

export function AuditLogPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const { data } = await supabase
          .from('audit_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50)
        if (data) setLogs(data)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
      <div className="p-4 bg-stone-50/50 border-b border-stone-100">
        <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wide">
          Log Aktivitas Administrator (Audit Trail)
        </h3>
        <p className="text-xs text-stone-400 mt-0.5">
          Mencatat seluruh aksi administratif untuk transparansi & kepatuhan platform.
        </p>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-stone-400">Memuat log...</div>
      ) : logs.length === 0 ? (
        <div className="p-8 text-center text-xs text-stone-400">Belum ada aktivitas admin tercatat</div>
      ) : (
        <div className="divide-y divide-stone-100">
          {logs.map((log) => {
            const info = actionLabels[log.action] ?? {
              label: log.action,
              color: 'text-stone-700 bg-stone-100',
            }

            return (
              <div key={log.id} className="p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${info.color}`}
                  >
                    {info.label}
                  </span>
                  <span className="text-[11px] text-stone-400">
                    {formatDateTime(log.created_at)}
                  </span>
                </div>

                <div className="text-xs text-stone-600 font-mono bg-stone-50 p-2 rounded-lg break-all">
                  Target: {log.target_type} ({log.target_id})
                  {log.metadata && (
                    <div className="text-[11px] text-stone-500 mt-0.5">
                      Metadata: {JSON.stringify(log.metadata)}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
