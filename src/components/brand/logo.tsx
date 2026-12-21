import { cn } from '@/lib/utils'

type LogoProps = {
  className?: string
  markClassName?: string
}

export function Logo({ className, markClassName }: LogoProps) {
  return (
    <a href="#top" className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-soft',
          markClassName,
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="size-5" fill="none">
          <path
            d="M9 20.2c0-4.6 2.8-7.8 6.9-7.8 2.3 0 4.1 1 5.3 2.6"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="22.4" cy="12.2" r="2.1" fill="#E0A106" />
          <path
            d="M8.2 23.4h15.6"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="font-heading text-xl tracking-tight text-foreground">Chippota</span>
    </a>
  )
}
