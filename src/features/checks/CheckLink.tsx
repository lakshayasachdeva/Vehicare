import { Link } from 'react-router'
import type { Inspection, Vehicle } from '../../db/types'
import { formatDate } from '../../lib/dates'
import { summariseResults } from './checks'

/** A check's main details, linking to the full record. */
export function CheckLink({ check, vehicle }: { check: Inspection; vehicle: Vehicle }) {
  return (
    <Link
      to={`/checks/${check.id}`}
      className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-4 hover:bg-canvas"
    >
      <div>
        <p className="font-medium">{formatDate(check.date)}</p>
        <p className="text-sm text-muted">{summariseResults(check.results)}</p>
      </div>
      <p className="tabular-nums">
        {check.odometer.toLocaleString()} {vehicle.odometerUnit}
      </p>
    </Link>
  )
}
