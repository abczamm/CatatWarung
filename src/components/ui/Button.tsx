import { type ButtonHTMLAttributes, forwardRef } from 'react'

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  fullWidth?: boolean
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-brand-600 text-white shadow-xs hover:bg-brand-700 active:bg-brand-800 focus-visible:ring-brand-500 border border-brand-700/60',
  secondary:
    'bg-white text-stone-800 border border-stone-300/80 shadow-xs hover:bg-stone-50 hover:border-stone-400 active:bg-stone-100 focus-visible:ring-brand-500',
  danger:
    'bg-expense-default text-white shadow-xs hover:bg-expense-dark active:bg-red-900 focus-visible:ring-expense-default border border-expense-dark/80',
  ghost:
    'bg-transparent text-stone-700 hover:bg-stone-200/60 active:bg-stone-200 focus-visible:ring-brand-500',
}

const sizeClasses: Record<Size, string> = {
  sm: 'h-8.5 px-3 text-xs font-semibold rounded-lg',
  md: 'h-11 px-4 text-sm font-semibold rounded-xl',
  lg: 'h-13 px-5 text-base font-semibold rounded-xl',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    fullWidth = false,
    className = '',
    disabled,
    children,
    ...props
  },
  ref
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={[
        'inline-flex items-center justify-center gap-2 transition-all cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
        'disabled:pointer-events-none disabled:opacity-50 select-none active:scale-[0.985]',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {loading && (
        <svg
          className="h-4 w-4 animate-spin shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
          />
        </svg>
      )}
      {children}
    </button>
  )
})
