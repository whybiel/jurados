import clsx from 'clsx'
import { GROUP_COLOR_PALETTE } from '../../voting/constants/groupColors'

interface ColorSwatchPickerProps {
  value: string
  onChange: (color: string) => void
  label?: string
}

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/

export function ColorSwatchPicker({ value, onChange, label = 'Cor do grupo' }: ColorSwatchPickerProps) {
  const normalized = HEX_COLOR.test(value) ? value : GROUP_COLOR_PALETTE[0]
  const isCustom = !GROUP_COLOR_PALETTE.some((color) => color.toLowerCase() === normalized.toLowerCase())

  return (
    <fieldset>
      <legend className="mb-2 text-fs12 font-medium text-ink">{label}</legend>
      <div className="flex flex-wrap items-center gap-2">
        {GROUP_COLOR_PALETTE.map((color) => {
          const isSelected = normalized.toLowerCase() === color.toLowerCase()
          return (
            <button
              key={color}
              type="button"
              aria-label={`Selecionar cor ${color}`}
              aria-pressed={isSelected}
              onClick={() => onChange(color)}
              className={clsx(
                'size-8 rounded-full border-2 transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                isSelected ? 'scale-105 border-ink' : 'border-transparent',
              )}
              style={{ backgroundColor: color }}
            />
          )
        })}

        <label className="relative size-8">
          <span className="sr-only">Escolher outra cor</span>
          <input
            type="color"
            aria-label="Escolher outra cor"
            value={normalized}
            onChange={(event) => onChange(event.target.value.toUpperCase())}
            className="absolute inset-0 z-10 size-8 cursor-pointer opacity-0"
          />
          <span
            aria-hidden="true"
            className={clsx(
              'pointer-events-none block size-8 rounded-full border-2 transition-transform',
              isCustom ? 'scale-105 border-ink' : 'border-line-strong',
            )}
            style={{
              background: isCustom
                ? normalized
                : 'conic-gradient(#ef4444, #f59e0b, #84cc16, #06b6d4, #3b82f6, #8b5cf6, #ec4899, #ef4444)',
            }}
          />
        </label>
      </div>
    </fieldset>
  )
}
