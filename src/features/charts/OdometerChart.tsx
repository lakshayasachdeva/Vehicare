import type { Inspection, Vehicle } from '../../db/types'
import { formatDate } from '../../lib/dates'
import { ChartCard } from './ChartCard'
import { axisTicks, datePositions, recentChecks } from './chartData'
import { Plot } from './Plot'

/** The reading at each check, spaced by date. */
export function OdometerChart({
  checks,
  vehicle,
  limit,
}: {
  checks: Inspection[]
  vehicle: Vehicle
  limit: number
}) {
  const shown = recentChecks(checks, limit)
  const format = (reading: number) => `${reading.toLocaleString()} ${vehicle.odometerUnit}`
  const first = shown[0]!
  const last = shown.at(-1)!

  if (first.date === last.date) {
    return (
      <ChartCard title="Odometer" text="The reading at each check">
        <p className="text-muted">Record checks on two different days to see this chart.</p>
      </ChartCard>
    )
  }

  const ticks = axisTicks(shown.map((check) => check.odometer))
  const low = ticks[0]!
  const height = (reading: number) => ((reading - low) / (ticks.at(-1)! - low)) * 100
  const positions = datePositions(shown.map((check) => check.date))
  const points = shown.map((check, index) => ({
    id: check.id,
    x: positions[index]!,
    y: height(check.odometer),
    title: formatDate(check.date),
    rows: [{ label: 'on the odometer', value: format(check.odometer) }],
  }))

  return (
    <ChartCard
      title="Odometer"
      text={`${format(last.odometer)} on ${formatDate(last.date)}`}
      table={{
        columns: ['Date', 'Reading'],
        rows: shown.map((check) => ({
          id: check.id,
          cells: [formatDate(check.date), format(check.odometer)],
        })),
      }}
    >
      <div className="grid grid-cols-[auto_1fr] gap-x-3 pr-1.5">
        <div className="relative text-right text-xs text-muted tabular-nums" aria-hidden="true">
          {/* Out of sight, but as wide as the longest label, so the column fits it. */}
          <span className="invisible">{ticks.at(-1)!.toLocaleString()}</span>
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2 leading-none"
              style={{ bottom: `${height(tick)}%` }}
            >
              {tick.toLocaleString()}
            </span>
          ))}
        </div>
        <Plot label="Odometer reading at each check" points={points}>
          {(activeId) => (
            <>
              {ticks.map((tick) => (
                <div
                  key={tick}
                  className="absolute inset-x-0 h-px bg-line"
                  style={{ bottom: `${height(tick)}%` }}
                />
              ))}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 size-full overflow-visible"
                aria-hidden="true"
              >
                <polyline
                  points={points.map(({ x, y }) => `${x},${100 - y}`).join(' ')}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              {points.map(({ id, x, y }) => (
                <span
                  key={id}
                  className={`absolute size-2 -translate-x-1/2 translate-y-1/2 rounded-full bg-accent ring-2 ring-surface ${activeId === id ? 'scale-150' : ''}`}
                  style={{ left: `${x}%`, bottom: `${y}%` }}
                />
              ))}
            </>
          )}
        </Plot>
        <div className="col-start-2 mt-2 flex justify-between text-xs text-muted">
          <span>{formatDate(first.date)}</span>
          <span>{formatDate(last.date)}</span>
        </div>
      </div>
    </ChartCard>
  )
}
