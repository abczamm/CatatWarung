import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '@/lib/supabase/client'
import { UserManagement } from './UserManagement'
import { BusinessManagement } from './BusinessManagement'
import { AuditLogPage } from './AuditLogPage'

interface PlatformMetrics {
  total_users: number
  active_users: number
  total_businesses: number
  total_transactions: number
  free_plans: number
  premium_plans: number
}

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState<PlatformMetrics | null>(null)
  const [activeTab, setActiveTab] = useState<'users' | 'businesses' | 'audit'>('users')
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    async function load() {
      try {
        const { data } = await supabase.rpc('get_platform_metrics')
        if (data) setMetrics(data as unknown as PlatformMetrics)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <div className="min-h-svh bg-stone-100/60 pb-12">
      {/* Top Header Admin */}
      <header className="sticky top-0 z-30 bg-stone-900 text-white shadow-md">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-brand-400 text-lg">CatatWarung</span>
            <span className="text-xs bg-stone-800 text-stone-300 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
              Platform Admin
            </span>
          </div>

          <button
            onClick={() => navigate('/')}
            className="text-xs text-stone-300 hover:text-white bg-stone-800 hover:bg-stone-700 px-3 py-1.5 rounded-xl font-medium transition-colors"
          >
            ← Kembali ke Kas Warung
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Banner Jaminan Privasi Data */}
        <div className="bg-emerald-50 border border-emerald-200/80 rounded-2xl p-4 flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 font-bold text-base">
            🔒
          </div>
          <div className="text-xs text-emerald-900/90 leading-relaxed">
            <strong className="block text-emerald-950 font-bold mb-0.5">
              Kebijakan Privasi Keuangan Terjamin
            </strong>
            Sebagai platform admin, Anda hanya dapat melihat data statistik kuantitatif agregat.
            Seluruh isi transaksi, kategori kas, dan buku kasbon UMKM diisolasi secara ketat oleh Row Level Security (RLS) Postgres.
          </div>
        </div>

        {/* Metrik Agregat Platform */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-white rounded-2xl border border-stone-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-sm">
              <span className="text-xs font-semibold text-stone-400 block uppercase">
                Total Pengguna
              </span>
              <p className="text-2xl font-extrabold text-stone-900 mt-1">
                {metrics?.total_users ?? 0}
              </p>
              <span className="text-[11px] text-income-dark font-medium">
                {metrics?.active_users ?? 0} akun aktif
              </span>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-sm">
              <span className="text-xs font-semibold text-stone-400 block uppercase">
                Usaha Terdaftar
              </span>
              <p className="text-2xl font-extrabold text-stone-900 mt-1">
                {metrics?.total_businesses ?? 0}
              </p>
              <span className="text-[11px] text-stone-400">Warung, kuliner, pasar</span>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-sm">
              <span className="text-xs font-semibold text-stone-400 block uppercase">
                Total Transaksi
              </span>
              <p className="text-2xl font-extrabold text-brand-600 mt-1">
                {metrics?.total_transactions ?? 0}
              </p>
              <span className="text-[11px] text-stone-400">Pencatatan kas UMKM</span>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-sm">
              <span className="text-xs font-semibold text-stone-400 block uppercase">
                Sebaran Paket
              </span>
              <p className="text-2xl font-extrabold text-stone-900 mt-1">
                {metrics?.premium_plans ?? 0}{' '}
                <span className="text-xs font-normal text-stone-400">Premium</span>
              </p>
              <span className="text-[11px] text-stone-400">
                {metrics?.free_plans ?? 0} paket Free
              </span>
            </div>
          </div>
        )}

        {/* Tab Navigasi Admin */}
        <div className="flex border-b border-stone-200 gap-6 text-sm font-semibold">
          {[
            { id: 'users', label: 'Kelola Pengguna' },
            { id: 'businesses', label: 'Daftar Usaha' },
            { id: 'audit', label: 'Audit Log' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={[
                'pb-3 border-b-2 transition-colors',
                activeTab === tab.id
                  ? 'border-stone-900 text-stone-900'
                  : 'border-transparent text-stone-400 hover:text-stone-700',
              ].join(' ')}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Konten Tab Terpilih */}
        {activeTab === 'users' && <UserManagement />}
        {activeTab === 'businesses' && <BusinessManagement />}
        {activeTab === 'audit' && <AuditLogPage />}
      </main>
    </div>
  )
}
