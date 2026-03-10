import type { ReactNode } from 'react'
import type { Inspection, Vehicle } from '../../db/types'
import { daysBetween, type SystemChange } from './compare'

/** What changed between two checks, apart from the individual systems. */
export function ComparisonSummary({
  before,
  after,
  changes,
  vehicle,
}: {
  before: Inspection
  after: Inspection
  changes: SystemChange[]
  vehicle: Vehicle
}) {
  const count = (change: SystemChange['change']) =>
    changes.filter((entry) => entry.change === change).length
  const days = daysBetween(before.date, after.date)
  const distance = after.odometer - before.odometer

  return (
    <dl className="divide-y divide-line rounded-xl border border-line bg-surface px-5">
      <Row label="Systems">
        {count('improved')} improved · {count('worse')} worse
      </Row>
      <Row label="Time between">
        {days} {days === 1 ? 'day' : 'days'}
      </Row>
      <Row label="Odometer">
        {before.odometer.toLocaleString()} → {after.odometer.toLocaleString()}{' '}
        {vehicle.odometerUnit}
      </Row>
      <Row label="Distance driven">
        {distance.toLocaleString()} {vehicle.odometerUnit}
      </Row>
    </dl>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-6 py-3.5">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right tabular-nums">{children}</dd>
    </div>
  )
}
