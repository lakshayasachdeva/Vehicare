import type { Inspection } from '../../db/types'

export function NotesComparison({ before, after }: { before: Inspection; after: Inspection }) {
  return (
    <dl className="grid gap-4 rounded-xl border border-line bg-surface px-5 py-4 sm:grid-cols-2">
      {[
        ['Earlier', before.notes],
        ['Later', after.notes],
      ].map(([label, notes]) => (
        <div key={label} className="min-w-0">
          <dt className="text-sm text-muted">{label}</dt>
          <dd className="break-words whitespace-pre-line">{notes || 'No notes'}</dd>
        </div>
      ))}
    </dl>
  )
}
