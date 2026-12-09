interface ProgressBarProps {
  /** Valor entre 0 e 100. */
  value: number
  label: string
}

export function ProgressBar({ value, label }: ProgressBarProps) {
  const clampedValue = Math.min(100, Math.max(0, value))

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clampedValue}
      className="h-[7px] w-full overflow-hidden rounded-[9px] bg-track"
    >
      <div className="h-full rounded-[9px] bg-brand" style={{ width: `${clampedValue}%` }} />
    </div>
  )
}
