import type { ComponentProps } from 'react'

/** Colours for the chosen state, shared so the same colour always means the same thing. */
export const chipColors = {
  accent: 'has-checked:border-accent has-checked:bg-accent/10 has-checked:text-accent',
  good: 'has-checked:border-good has-checked:bg-good/10 has-checked:text-good',
  warning: 'has-checked:border-warning has-checked:bg-warning/10 has-checked:text-warning',
  danger: 'has-checked:border-danger has-checked:bg-danger/10 has-checked:text-danger',
  neutral: 'has-checked:border-muted has-checked:bg-muted/10 has-checked:text-ink',
}

/** A radio button or checkbox that looks like a chip. */
export function Chip({
  label,
  color = 'accent',
  ...input
}: ComponentProps<'input'> & {
  type: 'radio' | 'checkbox'
  label: string
  color?: keyof typeof chipColors
}) {
  return (
    <label
      className={`relative flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-line bg-surface px-3 text-center text-sm text-muted has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${chipColors[color]}`}
    >
      <input {...input} className="sr-only" />
      {label}
    </label>
  )
}
