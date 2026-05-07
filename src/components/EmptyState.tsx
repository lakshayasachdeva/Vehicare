import type { ReactNode } from 'react'

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string
  text: string
  action?: ReactNode
}) {
  return (
    <div className="rounded-xl border border-line bg-surface px-5 py-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-prose text-muted">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
