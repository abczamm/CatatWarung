import { SyncIndicator } from '@/components/ui/SyncIndicator'
import { BusinessSwitcher } from './BusinessSwitcher'

export function TopBar() {
  return (
    <header className="sticky top-0 z-30 bg-white border-b border-stone-100">
      <div className="flex items-center justify-between px-4 h-14">
        <div className="flex items-center gap-3">
          <span className="font-bold text-brand-600 text-lg leading-none">CatatWarung</span>
          <BusinessSwitcher />
        </div>
        <SyncIndicator />
      </div>
    </header>
  )
}
