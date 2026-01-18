import type { Vehicle } from '../../db/types'
import { formatDate } from '../../lib/dates'
import { groupByDay, type HistoryEntry } from './history'
import { HistoryEntryLink } from './HistoryEntryLink'

export function Timeline({ entries, vehicle }: { entries: HistoryEntry[]; vehicle: Vehicle }) {
  return (
    <ol className="grid gap-5">
      {groupByDay(entries).map((day) => (
        <li key={day.date}>
          <h3 className="mb-2 text-sm font-medium text-muted">{formatDate(day.date)}</h3>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {day.entries.map((entry) => (
              <li key={entry.id}>
                <HistoryEntryLink entry={entry} vehicle={vehicle} />
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  )
}
