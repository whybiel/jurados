import { Link, type LinkProps } from 'react-router-dom'
import { getButtonClassName, type ButtonStyleOptions } from './buttonStyles'

type ButtonLinkProps = ButtonStyleOptions & LinkProps

export function ButtonLink({ variant, size, fullWidth, className, children, ...linkProps }: ButtonLinkProps) {
  return (
    <Link className={getButtonClassName({ variant, size, fullWidth, className })} {...linkProps}>
      {children}
    </Link>
  )
}
