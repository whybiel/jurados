import clsx from 'clsx'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost'
export type ButtonSize = 'md' | 'sm'

export interface ButtonStyleOptions {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  isLoading?: boolean
  className?: string
}

const BASE_CLASS =
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-pre rounded-control text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.98]'

const VARIANT_CLASS: Record<ButtonVariant, Record<ButtonSize, string>> = {
  primary: {
    md: 'bg-brand px-5 py-[13px] text-fs14 font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-brand-disabled disabled:hover:bg-brand-disabled disabled:active:scale-100',
    sm: 'bg-brand px-5 py-[13px] text-fs14 font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:bg-brand-disabled disabled:hover:bg-brand-disabled disabled:active:scale-100',
  },
  secondary: {
    md: 'border border-line bg-white px-4 py-3 text-fs13 font-medium text-ink hover:border-line-strong hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
    sm: 'border border-line bg-white px-[14px] py-[11px] text-fs12 font-medium text-ink hover:border-line-strong hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
  },
  ghost: {
    md: 'bg-transparent px-4 py-3 text-fs13 font-medium text-muted hover:bg-surface hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
    sm: 'bg-transparent px-[14px] py-[11px] text-fs12 font-medium text-muted hover:bg-surface hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100',
  },
}

export function getButtonClassName({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  isLoading = false,
  className,
}: ButtonStyleOptions): string {
  return clsx(BASE_CLASS, VARIANT_CLASS[variant][size], fullWidth && 'w-full', isLoading && 'pointer-events-none', className)
}
