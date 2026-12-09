import clsx from 'clsx'

type StatusChipSize = 'md' | 'lg'

interface StatusChipProps {
  label: string
  size?: StatusChipSize
  className?: string
}

const SIZE_CLASS: Record<StatusChipSize, string> = {
  md: 'px-[10px] py-[5px]',
  lg: 'px-3 py-[6px]',
}

/** Chip verde com marcador "●", usado para indicar votações em andamento. */
export function StatusChip({ label, size = 'md', className }: StatusChipProps) {
  return (
    <span
      className={clsx(
        'inline-flex shrink-0 whitespace-pre rounded-pill bg-success-soft text-fs11 font-medium text-success',
        SIZE_CLASS[size],
        className,
      )}
    >
      {`●  ${label}`}
    </span>
  )
}
