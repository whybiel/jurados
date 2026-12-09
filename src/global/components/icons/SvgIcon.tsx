import type { ReactNode } from 'react'

interface SvgIconProps {
  children: ReactNode
  className?: string
}

/** Base dos ícones do Figma: 20x20, traço de 1.7 e cor herdada do texto. */
export function SvgIcon({ children, className }: SvgIconProps) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  )
}
