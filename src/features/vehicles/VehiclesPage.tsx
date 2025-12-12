import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { primaryButton } from '../../components/buttons'
import { Page } from '../../components/Page'
import { NoVehicles } from './NoVehicles'
import { VehicleLink } from './VehicleLink'
import { listVehicles } from './vehicles'

export function VehiclesPage() {
  // Undefined until the first read finishes; showing nothing avoids a flash of the empty state.
  const vehicles = useLiveQuery(listVehicles)

  return (
    <Page title="My vehicles">
      {vehicles?.length === 0 && <NoVehicles />}
      {vehicles && vehicles.length > 0 && (
        <>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {vehicles.map((vehicle) => (
              <li key={vehicle.id}>
                <VehicleLink vehicle={vehicle} />
              </li>
            ))}
          </ul>
          <Link to="/vehicles/new" className={`${primaryButton} mt-5`}>
            Add vehicle
          </Link>
        </>
      )}
    </Page>
  )
}
