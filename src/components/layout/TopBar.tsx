import { SyncIndicator } from '@/components/ui/SyncIndicator'
import { BrandLogo } from '@/components/ui/BrandLogo'
import { BusinessSwitcher } from './BusinessSwitcher'

export function TopBar() {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-stone-200">
      <div className="max-w-md mx-auto flex items-center justify-between px-4 h-14">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <BrandLogo size="sm" />
            <span className="font-extrabold text-stone-900 text-base tracking-tight leading-none">
              Catat<span className="text-brand-600">Warung</span>
            </span>
          </div>
          <div className="h-4 w-px bg-stone-200 shrink-0" />
          <BusinessSwitcher />
        </div>
        <div className="shrink-0 pl-2">
          <SyncIndicator />
        </div>
      </div>
    </header>
  )
}
