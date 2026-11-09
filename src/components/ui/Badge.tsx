type BadgeVariant = 'income' | 'expense' | 'neutral' | 'brand' | 'warning'

interface BadgeProps {
  variant?: BadgeVariant
  children: React.ReactNode
  className?: string
}

const variantClasses: Record<BadgeVariant, string> = {
  income: 'bg-income-light text-income-dark border border-income-default/20',
  expense: 'bg-expense-light text-expense-dark border border-expense-default/20',
  neutral: 'bg-stone-100 text-stone-700 border border-stone-200',
  brand: 'bg-brand-100 text-brand-800 border border-brand-300',
  warning: 'bg-amber-100 text-amber-800 border border-amber-300',
}

export function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold tracking-tight',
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
