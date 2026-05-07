import { useLiveQuery } from 'dexie-react-hooks'
import { useSearchParams } from 'react-router'
import { EmptyState } from '../../components/EmptyState'
import { FilterChips } from '../../components/FilterChips'
import { Page } from '../../components/Page'
import { listChecks } from '../checks/checks'
import { listIssues } from '../issues/issues'
import { NoVehicles } from '../vehicles/NoVehicles'
import { getSelectedVehicle } from '../vehicles/vehicles'
import { HealthOverview } from './HealthOverview'
import { listHistory } from './history'
import { healthOverview } from './overview'
import { Timeline } from './Timeline'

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
    if (!vehicle) return { vehicle }
    return {
      vehicle,
      entries: await listHistory(vehicle.id),
      overview: healthOverview(await listChecks(vehicle.id), await listIssues(vehicle.id)),
    }
  })
  const vehicle = data?.vehicle
  const entries = data?.entries ?? []
  const shown = entries.filter(
    (entry) => filter === 'all' || (filter === 'checks') === (entry.kind === 'check'),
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
          <h2 className="mb-2 text-lg font-semibold">Health overview</h2>
          <HealthOverview systems={data.overview ?? []} />
          <h2 className="mt-7 text-lg font-semibold">Timeline</h2>
          <FilterChips
            legend="Show in history"
            options={filters}
            value={filter}
            onChange={(value) =>
              setParams(value === 'all' ? {} : { show: value }, { replace: true })
            }
          />
          {shown.length === 0 && (
            <p className="text-muted">No {filterLabel.toLowerCase()} recorded yet.</p>
          )}
          <Timeline entries={shown} vehicle={vehicle} />
        </>
      )}
    </Page>
  )
}
