import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { primaryButton } from '../../components/buttons'
import { EmptyState } from '../../components/EmptyState'
import { Page } from '../../components/Page'
import { listChecks } from '../checks/checks'
import { listIssues } from '../issues/issues'
import { NoVehicles } from '../vehicles/NoVehicles'
import { getSelectedVehicle } from '../vehicles/vehicles'
import { ConditionChart } from './ConditionChart'
import { IssuesChart } from './IssuesChart'
import { OdometerChart } from './OdometerChart'

/** As many bars as still fit side by side on a small phone. */
const LIMIT = 24

export function ChartsPage() {
  const data = useLiveQuery(async () => {
    const vehicle = await getSelectedVehicle()
    if (!vehicle) return { vehicle }
    return {
      vehicle,
      checks: await listChecks(vehicle.id),
      issues: await listIssues(vehicle.id),
    }
  })
  if (!data) return <Page title="Charts">{null}</Page>
  if (!data.vehicle) {
    return (
      <Page title="Charts">
        <NoVehicles />
      </Page>
    )
  }

  const { vehicle, checks, issues } = data
  return (
    <Page title="Charts">
      {checks.length === 0 && issues.length === 0 ? (
        <EmptyState
          title="Nothing to show yet"
          text={`Charts for ${vehicle.name} will appear here once you record a health check.`}
          action={
            <Link to="/checks/new" className={primaryButton}>
              Start a check
            </Link>
          }
        />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          {checks.length > 0 && (
            <>
              <ConditionChart checks={checks} limit={LIMIT} />
              <OdometerChart checks={checks} vehicle={vehicle} limit={LIMIT} />
            </>
          )}
          <IssuesChart issues={issues} />
          {checks.length > LIMIT && (
            <p className="text-sm text-muted lg:col-span-2">
              The charts of checks show the latest {LIMIT} of {checks.length}.
            </p>
          )}
        </div>
      )}
    </Page>
  )
}
