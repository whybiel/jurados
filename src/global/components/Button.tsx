import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { getButtonClassName, type ButtonStyleOptions } from './buttonStyles'
import { Spinner } from './Spinner'

type ButtonProps = ButtonStyleOptions &
  ComponentPropsWithoutRef<'button'> & {
    loadingLabel?: string
  }

export function Button({
  variant,
  size,
  fullWidth,
  isLoading = false,
  loadingLabel,
  className,
  type = 'button',
  disabled,
  children,
  ...buttonProps
}: ButtonProps) {
  const content: ReactNode = isLoading ? (
    <>
      <Spinner label={loadingLabel ?? 'Carregando'} />
      <span>{loadingLabel ?? children}</span>
    </>
  ) : (
    children
  )

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={getButtonClassName({ variant, size, fullWidth, isLoading, className })}
      {...buttonProps}
    >
      {content}
    </button>
  )
}
