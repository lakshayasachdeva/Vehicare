import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { primaryButton, secondaryButton } from '../../components/buttons'
import { EmptyState } from '../../components/EmptyState'
import { Page } from '../../components/Page'
import { NoVehicles } from '../vehicles/NoVehicles'
import { getSelectedVehicle } from '../vehicles/vehicles'
import { CheckLink } from './CheckLink'
import { listChecks } from './checks'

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
          <div className="mb-5 flex flex-wrap gap-3">
            <Link to="/checks/new" className={primaryButton}>
              Start a check
            </Link>
            {checks.length > 1 && (
              <Link to="/checks/compare" className={secondaryButton}>
                Compare checks
              </Link>
            )}
          </div>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {checks.map((check) => (
              <li key={check.id}>
                <CheckLink check={check} vehicle={vehicle} />
              </li>
            ))}
          </ul>
        </>
      )}
    </Page>
  )
}
