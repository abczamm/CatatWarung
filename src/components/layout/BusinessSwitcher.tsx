import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { useBusiness, type MemberRole } from '@/hooks/useBusiness'
import { useNavigate } from 'react-router-dom'

const roleLabels: Record<MemberRole, { label: string; variant: 'brand' | 'neutral' | 'warning' }> = {
  owner: { label: 'Pemilik', variant: 'brand' },
  manager: { label: 'Pengelola', variant: 'warning' },
  staff: { label: 'Pegawai', variant: 'neutral' },
}

export function BusinessSwitcher() {
  const { businesses, current, setCurrentBusinessId } = useBusiness()
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  if (!current) return null

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-stone-100 hover:bg-stone-200/80 border border-stone-200/60 text-stone-900 text-xs font-semibold transition-colors max-w-[170px] truncate cursor-pointer"
        aria-label="Pilih Usaha"
      >
        <span className="truncate">{current.name}</span>
        <svg className="w-3.5 h-3.5 text-stone-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Pilih Usaha">
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {businesses.map(({ business, role }) => {
            const isSelected = business.id === current.id
            const roleInfo = roleLabels[role]

            return (
              <button
                key={business.id}
                onClick={() => {
                  setCurrentBusinessId(business.id)
                  setOpen(false)
                }}
                className={[
                  'w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all cursor-pointer',
                  isSelected
                    ? 'border-brand-600 bg-brand-50/70 shadow-2xs'
                    : 'border-stone-200 hover:border-stone-300 hover:bg-stone-50',
                ].join(' ')}
              >
                <div className="truncate mr-2">
                  <p className="font-bold text-stone-900 text-sm truncate">{business.name}</p>
                  <p className="text-xs text-stone-500 capitalize">{business.type}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={roleInfo.variant}>{roleInfo.label}</Badge>
                  {isSelected && (
                    <svg className="w-4 h-4 text-brand-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              </button>
            )
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-stone-200">
          <Button
            variant="secondary"
            fullWidth
            onClick={() => {
              setOpen(false)
              navigate('/onboarding/buat-usaha')
            }}
          >
            + Buat Usaha Baru
          </Button>
        </div>
      </Modal>
    </>
  )
}
