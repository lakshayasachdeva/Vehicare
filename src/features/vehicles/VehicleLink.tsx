import { Link } from 'react-router'
import type { Vehicle } from '../../db/types'
import { formatOdometer, FUEL_LABELS } from './vehicles'

/** A vehicle's main details, linking to its profile. */
export function VehicleLink({ vehicle }: { vehicle: Vehicle }) {
  const { name, make, model, year, registration, fuelType } = vehicle
  return (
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
  )
}
