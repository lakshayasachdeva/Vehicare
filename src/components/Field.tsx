import type { ReactNode } from 'react'

/** Shared look for the input or select placed inside a Field. */
export const inputClass =
  'block min-h-11 w-full rounded-lg border border-line bg-canvas px-3 text-base text-ink'

export function Field({
  label,
  optional = false,
  children,
}: {
  label: string
  optional?: boolean
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </span>
      {children}
    </label>
  )
}
