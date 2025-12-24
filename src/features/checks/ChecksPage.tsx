import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { primaryButton } from '../../components/buttons'
import { EmptyState } from '../../components/EmptyState'
import { Page } from '../../components/Page'
import { formatDate } from '../../lib/dates'
import { NoVehicles } from '../vehicles/NoVehicles'
import { getSelectedVehicle } from '../vehicles/vehicles'
import { CONDITION_LABELS, countConditions, listChecks } from './checks'

export function ChecksPage() {
  const data = useLiveQuery(async () => {
    const vehicle = await getSelectedVehicle()
    return { vehicle, checks: vehicle ? await listChecks(vehicle.id) : [] }
  })
  const vehicle = data?.vehicle
  const checks = data?.checks ?? []

  return (
    <Page title="Health checks">
      {vehicle === null && <NoVehicles />}
      {vehicle && checks.length === 0 && (
        <EmptyState
          title="No health checks yet"
          text={`Look over ${vehicle.name} and record the condition of each system.`}
          action={
            <Link to="/checks/new" className={primaryButton}>
              Start a check
            </Link>
          }
        />
      )}
      {vehicle && checks.length > 0 && (
        <>
          <Link to="/checks/new" className={`${primaryButton} mb-5`}>
            Start a check
          </Link>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {checks.map((check) => (
              <li key={check.id}>
                <Link
                  to={`/checks/${check.id}`}
                  className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-4 hover:bg-canvas"
                >
                  <div>
                    <h2 className="font-medium">{formatDate(check.date)}</h2>
                    <p className="text-sm text-muted">
                      {countConditions(check.results)
                        .map(
                          ({ condition, count }) =>
                            `${count} ${CONDITION_LABELS[condition].toLowerCase()}`,
                        )
                        .join(' · ')}
                    </p>
                  </div>
                  <p className="tabular-nums">
                    {check.odometer.toLocaleString()} {vehicle.odometerUnit}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </Page>
  )
}
