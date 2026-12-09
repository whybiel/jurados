import clsx from 'clsx'
import { useId, type ComponentProps } from 'react'

export interface SelectOption {
  value: string
  label: string
}

interface SelectProps extends Omit<ComponentProps<'select'>, 'children'> {
  label: string
  options: SelectOption[]
  errorMessage?: string
  hint?: string
}

export function Select({ label, options, errorMessage, hint, className, ...selectProps }: SelectProps) {
  const selectId = useId()
  const errorId = `${selectId}-error`
  const hintId = `${selectId}-hint`

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={selectId} className="text-fs12 font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={Boolean(errorMessage)}
          aria-describedby={errorMessage ? errorId : hint ? hintId : undefined}
          className={clsx(
            'w-full appearance-none rounded-field border border-line-strong bg-white px-[14px] py-3 pr-10 text-fs13 text-ink outline-none transition-colors hover:border-muted focus:border-brand aria-[invalid=true]:border-brand',
            className,
          )}
          {...selectProps}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-[14px] -translate-y-1/2 text-fs13 text-muted"
        >
          ⌄
        </span>
      </div>
      {errorMessage ? (
        <p id={errorId} role="alert" className="text-fs11 text-brand-dark">
          {errorMessage}
        </p>
      ) : null}
      {!errorMessage && hint ? (
        <p id={hintId} className="text-fs11 text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
