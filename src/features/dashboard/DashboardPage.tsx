import { useLiveQuery } from 'dexie-react-hooks'
import { Page } from '../../components/Page'
import { NoVehicles } from '../vehicles/NoVehicles'
import { VehicleLink } from '../vehicles/VehicleLink'
import { getSelectedVehicle } from '../vehicles/vehicles'

export function DashboardPage() {
  const vehicle = useLiveQuery(getSelectedVehicle)

  return (
    <Page title="Dashboard">
      {vehicle === null && <NoVehicles />}
      {vehicle && (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <VehicleLink vehicle={vehicle} />
        </div>
      )}
    </Page>
  )
}
