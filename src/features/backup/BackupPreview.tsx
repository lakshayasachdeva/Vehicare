import type { BackupFile } from './format'

const madeOn = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

/** What a chosen backup contains, shown before anything is replaced. */
export function BackupPreview({ file }: { file: BackupFile }) {
  const { vehicles, inspections, issues, reminders, attachments } = file.data
  const [first, ...others] = vehicles
  let names = first?.name ?? 'None'
  if (others.length > 0) names += ` and ${others.length} more`

  return (
    <dl className="mt-4 divide-y divide-line rounded-lg border border-line px-4">
      {[
        ['Made on', madeOn.format(new Date(file.createdAt))],
        ['Vehicles', names],
        ['Health checks', inspections.length],
        ['Issues', issues.length],
        ['Reminders', reminders.length],
        ['Photos and files', attachments.length],
      ].map(([label, value]) => (
        <div key={label} className="flex justify-between gap-6 py-2.5">
          <dt className="text-muted">{label}</dt>
          <dd className="min-w-0 text-right break-words">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
