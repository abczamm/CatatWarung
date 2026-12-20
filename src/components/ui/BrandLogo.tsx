interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg'
  showWordmark?: boolean
  subtitle?: string
  className?: string
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps['size']>, string> = {
  sm: 'w-7 h-7',
  md: 'w-12 h-12',
  lg: 'w-16 h-16',
}

export function BrandLogo({
  size = 'md',
  showWordmark = false,
  subtitle,
  className = '',
}: BrandLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <img
        src="/icons/logo.svg"
        alt="Logo CatatWarung"
        className={`${SIZE_CLASSES[size]} shrink-0 select-none`}
      />
      {showWordmark && (
        <div className="text-left">
          <span className="font-black text-stone-900 tracking-tight leading-none block">
            Catat<span className="text-brand-600">Warung</span>
          </span>
          {subtitle && (
            <span className="text-[11px] text-stone-500 font-medium block mt-0.5">{subtitle}</span>
          )}
        </div>
      )}
    </div>
  )
}
