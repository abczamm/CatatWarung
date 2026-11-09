type BadgeVariant = 'income' | 'expense' | 'neutral' | 'brand' | 'warning'

interface BadgeProps {
  variant?: BadgeVariant
  children: React.ReactNode
  className?: string
}

const variantClasses: Record<BadgeVariant, string> = {
  income: 'bg-income-light text-income-dark',
  expense: 'bg-expense-light text-expense-dark',
  neutral: 'bg-stone-100 text-stone-700',
  brand: 'bg-brand-100 text-brand-700',
  warning: 'bg-amber-100 text-amber-700',
}

export function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        variantClasses[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </span>
  )
}
