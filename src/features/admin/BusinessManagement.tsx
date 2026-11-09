import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/Badge'
import { formatDate } from '@/utils/date'

interface AdminBizItem {
  id: string
  name: string
  type: string
  owner_name: string
  owner_email: string
  member_count: number
  created_at: string
}

export function BusinessManagement() {
  const [businesses, setBusinesses] = useState<AdminBizItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const { data } = await supabase.rpc('get_admin_businesses')
        if (data) setBusinesses(data as unknown as AdminBizItem[])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
      <div className="p-4 bg-stone-50/50 border-b border-stone-100 flex items-center justify-between">
        <h3 className="text-xs font-bold text-stone-500 uppercase tracking-wide">
          Daftar Usaha Terdaftar ({businesses.length})
        </h3>
      </div>

      {loading ? (
        <div className="p-8 text-center text-xs text-stone-400">Memuat usaha...</div>
      ) : businesses.length === 0 ? (
        <div className="p-8 text-center text-xs text-stone-400">Belum ada usaha terdaftar</div>
      ) : (
        <div className="divide-y divide-stone-100">
          {businesses.map((b) => (
            <div key={b.id} className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-bold text-stone-900 text-sm truncate">{b.name}</p>
                  <Badge variant="neutral" className="capitalize text-[10px]">
                    {b.type}
                  </Badge>
                </div>
                <p className="text-xs text-stone-500 truncate mt-0.5">
                  Pemilik: <strong>{b.owner_name}</strong> ({b.owner_email})
                </p>
                <p className="text-[11px] text-stone-400 mt-1">
                  Dibuat: {formatDate(b.created_at)}
                </p>
              </div>

              <div className="text-right shrink-0">
                <Badge variant="brand" className="text-xs">
                  {b.member_count} Anggota
                </Badge>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
