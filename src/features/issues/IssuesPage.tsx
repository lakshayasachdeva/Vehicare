import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useSearchParams } from 'react-router'
import { primaryButton } from '../../components/buttons'
import { EmptyState } from '../../components/EmptyState'
import { FilterChips } from '../../components/FilterChips'
import { Page } from '../../components/Page'
import { NoVehicles } from '../vehicles/NoVehicles'
import { getSelectedVehicle } from '../vehicles/vehicles'
import { IssueLink } from './IssueLink'
import { listIssues, STATUS_LABELS } from './issues'

const filters = Object.entries({ all: 'All', ...STATUS_LABELS })

export function IssuesPage() {
  // The filter lives in the URL, so Back from an issue returns to the same list.
  const [params, setParams] = useSearchParams()
  const requested = params.get('status')
  const [filter, filterLabel] = filters.find(([value]) => value === requested) ?? filters[0]!

  const data = useLiveQuery(async () => {
    const vehicle = await getSelectedVehicle()
    return { vehicle, issues: vehicle ? await listIssues(vehicle.id) : [] }
  })
  const vehicle = data?.vehicle
  const issues = data?.issues ?? []
  const shown = issues.filter((issue) => filter === 'all' || issue.status === filter)

  return (
    <Page title="My issues">
      {vehicle === null && <NoVehicles />}
      {vehicle && issues.length === 0 && (
        <EmptyState
          title="No issues recorded"
          text={`Noticed something unusual with ${vehicle.name}? Write it down and track it until it is fixed.`}
          action={
            <Link to="/issues/new" className={primaryButton}>
              Report an issue
            </Link>
          }
        />
      )}
      {vehicle && issues.length > 0 && (
        <>
          <Link to="/issues/new" className={primaryButton}>
            Report an issue
          </Link>
          <FilterChips
            legend="Show issues by status"
            options={filters}
            value={filter}
            onChange={(value) =>
              setParams(value === 'all' ? {} : { status: value }, { replace: true })
            }
          />
          {shown.length === 0 ? (
            <p className="text-muted">No {filterLabel.toLowerCase()} issues.</p>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {shown.map((issue) => (
                <li key={issue.id}>
                  <IssueLink issue={issue} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Page>
  )
}
