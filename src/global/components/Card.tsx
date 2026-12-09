import clsx from 'clsx'
import type { ComponentPropsWithoutRef } from 'react'

export function Card({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return <div className={clsx('rounded-card border border-line bg-white shadow-card', className)} {...props} />
}
