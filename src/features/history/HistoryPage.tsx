import { useLiveQuery } from 'dexie-react-hooks'
import { useSearchParams } from 'react-router'
import { EmptyState } from '../../components/EmptyState'
import { FilterChips } from '../../components/FilterChips'
import { Page } from '../../components/Page'
import { formatDate } from '../../lib/dates'
import { NoVehicles } from '../vehicles/NoVehicles'
import { getSelectedVehicle } from '../vehicles/vehicles'
import { groupByDay, listHistory } from './history'
import { HistoryEntryLink } from './HistoryEntryLink'

const filters: [string, string][] = [
  ['all', 'All'],
  ['checks', 'Checks'],
  ['issues', 'Issues'],
]

export function HistoryPage() {
  // The filter lives in the URL, so Back from a record returns to the same list.
  const [params, setParams] = useSearchParams()
  const requested = params.get('show')
  const [filter, filterLabel] = filters.find(([value]) => value === requested) ?? filters[0]!

  const data = useLiveQuery(async () => {
    const vehicle = await getSelectedVehicle()
    return { vehicle, entries: vehicle ? await listHistory(vehicle.id) : [] }
  })
  const vehicle = data?.vehicle
  const entries = data?.entries ?? []
  const days = groupByDay(
    entries.filter(
      (entry) => filter === 'all' || (filter === 'checks') === (entry.kind === 'check'),
    ),
  )

  return (
    <Page title="Vehicle history">
      {vehicle === null && <NoVehicles />}
      {vehicle && entries.length === 0 && (
        <EmptyState
          title="No history yet"
          text={`Health checks and issues for ${vehicle.name} will appear here as you record them.`}
        />
      )}
      {vehicle && entries.length > 0 && (
        <>
          <FilterChips
            legend="Show in history"
            options={filters}
            value={filter}
            onChange={(value) =>
              setParams(value === 'all' ? {} : { show: value }, { replace: true })
            }
          />
          {days.length === 0 && (
            <p className="text-muted">No {filterLabel.toLowerCase()} recorded yet.</p>
          )}
          <ol className="grid gap-5">
            {days.map((day) => (
              <li key={day.date}>
                <h2 className="mb-2 text-sm font-medium text-muted">{formatDate(day.date)}</h2>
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
        </>
      )}
    </Page>
  )
}
