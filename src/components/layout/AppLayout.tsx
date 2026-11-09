import { Outlet } from 'react-router-dom'
import { BottomNav } from './BottomNav'
import { TopBar } from './TopBar'
import { ErrorBoundary } from '@/components/ui/ErrorBoundary'

export function AppLayout() {
  return (
    <div className="flex flex-col min-h-svh bg-stone-50">
      <TopBar />
      <main className="flex-1 pb-20">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
      <BottomNav />
    </div>
  )
}
