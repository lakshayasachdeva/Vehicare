import { Link } from 'react-router'
import { Icon } from '../../components/Icon'
import type { Inspection, Vehicle } from '../../db/types'
import { formatDate } from '../../lib/dates'
import { summariseResults } from './checks'

/** A check's main details, linking to the full record. */
export function CheckLink({ check, vehicle }: { check: Inspection; vehicle: Vehicle }) {
  return (
    <Link
      to={`/checks/${check.id}`}
      className="flex gap-3 py-4 pr-3 pl-5 hover:bg-canvas active:bg-canvas"
    >
      <div className="min-w-0 flex-1">
        <p className="font-medium">{formatDate(check.date)}</p>
        <p className="text-sm text-muted">{summariseResults(check.results)}</p>
        <p className="text-sm text-muted tabular-nums">
          {check.odometer.toLocaleString()} {vehicle.odometerUnit}
        </p>
      </div>
      <span className="self-center text-muted">
        <Icon name="chevron" />
      </span>
    </Link>
  )
}
