import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { primaryButton } from '../../components/buttons'
import { EmptyState } from '../../components/EmptyState'
import { Page } from '../../components/Page'
import type { Vehicle } from '../../db/types'
import { formatOdometer, FUEL_LABELS, listVehicles } from './vehicles'

export function VehiclesPage() {
  // Undefined until the first read finishes; showing nothing avoids a flash of the empty state.
  const vehicles = useLiveQuery(listVehicles)

  return (
    <Page title="My vehicles">
      {vehicles?.length === 0 && (
        <EmptyState
          title="No vehicles yet"
          text="Add a vehicle to start keeping its health journal."
          action={
            <Link to="/vehicles/new" className={primaryButton}>
              Add your first vehicle
            </Link>
          }
        />
      )}
      {vehicles && vehicles.length > 0 && (
        <>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {vehicles.map((vehicle) => (
              <VehicleRow key={vehicle.id} vehicle={vehicle} />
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

function VehicleRow({ vehicle }: { vehicle: Vehicle }) {
  const { name, make, model, year, registration, fuelType } = vehicle
  return (
    <li>
      <Link
        to={`/vehicles/${vehicle.id}`}
        className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-4 hover:bg-canvas"
      >
        <div className="min-w-0">
          <h2 className="font-medium break-words">{name}</h2>
          <p className="text-sm break-words text-muted">
            {[year, make, model].filter(Boolean).join(' ')}
          </p>
          <p className="text-sm break-words text-muted">
            {[registration, FUEL_LABELS[fuelType]].filter(Boolean).join(' · ')}
          </p>
        </div>
        <p className="tabular-nums">{formatOdometer(vehicle)}</p>
      </Link>
    </li>
  )
}
