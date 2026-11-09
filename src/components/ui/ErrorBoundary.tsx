import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from './Button'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback ?? (
          <div className="flex flex-col items-center justify-center gap-4 min-h-[50vh] p-8 text-center">
            <div className="text-5xl">⚠️</div>
            <h2 className="text-xl font-semibold text-stone-800">Terjadi kesalahan</h2>
            <p className="text-stone-500 max-w-sm">
              Maaf, ada yang tidak beres. Coba muat ulang halaman.
            </p>
            <Button onClick={() => window.location.reload()}>Muat Ulang</Button>
          </div>
        )
      )
    }
    return this.props.children
  }
}
