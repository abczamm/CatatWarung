import { forwardRef, type InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  hint?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, id, className = '', ...props },
  ref
) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-xs font-bold text-stone-700 tracking-tight">
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        className={[
          'h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-stone-900',
          'placeholder:text-stone-400 transition-all shadow-2xs',
          'focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-600',
          error
            ? 'border-expense-default focus:ring-expense-default/30 focus:border-expense-default'
            : 'border-stone-300 hover:border-stone-400',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
        {...props}
      />
      {error && (
        <p id={`${inputId}-error`} role="alert" className="text-xs font-semibold text-expense-default">
          {error}
        </p>
      )}
      {hint && !error && (
        <p id={`${inputId}-hint`} className="text-xs text-stone-500">
          {hint}
        </p>
      )}
    </div>
  )
})
