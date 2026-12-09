import clsx from 'clsx'

type LogoSize = 'sm' | 'md' | 'lg'

interface LogoProps {
  size?: LogoSize
  className?: string
}

const LOGO_SIZE_CLASS: Record<LogoSize, string> = {
  sm: 'text-fs25',
  md: 'text-fs27',
  lg: 'text-fs34',
}

export function Logo({ size = 'lg', className }: LogoProps) {
  return <span className={clsx('font-bold text-brand', LOGO_SIZE_CLASS[size], className)}>vota.</span>
}
