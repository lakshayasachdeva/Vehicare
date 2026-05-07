import { Link } from 'react-router'
import { Icon } from '../../components/Icon'
import type { Vehicle } from '../../db/types'
import { formatOdometer, FUEL_LABELS } from './vehicles'

/** A vehicle's main details, linking to its profile. */
export function VehicleLink({ vehicle }: { vehicle: Vehicle }) {
  const { name, make, model, year, registration, fuelType } = vehicle
  return (
    <Link
      to={`/vehicles/${vehicle.id}`}
      className="flex gap-3 py-4 pr-3 pl-5 hover:bg-canvas active:bg-canvas"
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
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
      </div>
      <span className="self-center text-muted">
        <Icon name="chevron" />
      </span>
    </Link>
  )
}
