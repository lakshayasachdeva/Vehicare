import { type Condition, type Inspection, VEHICLE_SYSTEMS } from '../../db/types'
import { formatDate } from '../../lib/dates'
import { CONDITION_LABELS } from '../checks/checks'
import { ChartCard } from './ChartCard'
import { countCondition, recentChecks } from './chartData'
import { Plot } from './Plot'

/** From the bottom of each bar to the top. */
const conditions: { condition: Condition; color: string }[] = [
  { condition: 'good', color: 'bg-chart-good' },
  { condition: 'needs-attention', color: 'bg-chart-warning' },
  { condition: 'critical', color: 'bg-chart-danger' },
  { condition: 'not-checked', color: 'bg-chart-none' },
]

/** One bar for each check, split by how many systems were in each condition. */
export function ConditionChart({ checks, limit }: { checks: Inspection[]; limit: number }) {
  const shown = recentChecks(checks, limit)
  const points = shown.map((check, index) => ({
    id: check.id,
    x: ((index + 0.5) / shown.length) * 100,
    title: formatDate(check.date),
    rows: conditions
      .map(({ condition, color }) => ({
        label: CONDITION_LABELS[condition],
        value: String(countCondition(check, condition)),
        color,
      }))
      .filter(({ value }) => value !== '0'),
  }))

  return (
    <ChartCard
      title="Condition at each check"
      text={`How the ${VEHICLE_SYSTEMS.length} systems were rated`}
      table={{
        columns: ['Date', ...conditions.map(({ condition }) => CONDITION_LABELS[condition])],
        rows: shown.map((check) => ({
          id: check.id,
          cells: [
            formatDate(check.date),
            ...conditions.map(({ condition }) => String(countCondition(check, condition))),
          ],
        })),
      }}
    >
      <Plot label="Condition at each check" points={points}>
        {(activeId) => (
          <div className="flex h-full border-b border-line">
            {shown.map((check) => (
              <div key={check.id} className="flex flex-1 justify-center px-px">
                <div
                  className={`flex w-full max-w-6 flex-col-reverse gap-0.5 overflow-hidden rounded-t-sm ${activeId && activeId !== check.id ? 'opacity-50' : ''}`}
                >
                  {conditions.map(({ condition, color }) => {
                    const count = countCondition(check, condition)
                    return count > 0 && <div key={condition} className={color} style={{ flex: count }} />
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </Plot>
      <div className="mt-2 flex justify-between text-xs text-muted">
        <span>{formatDate(shown[0]!.date)}</span>
        {shown.length > 1 && <span>{formatDate(shown.at(-1)!.date)}</span>}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        {conditions.map(({ condition, color }) => (
          <li key={condition} className="flex items-center gap-1.5">
            <span className={`size-2.5 rounded-xs ${color}`} />
            {CONDITION_LABELS[condition]}
          </li>
        ))}
      </ul>
    </ChartCard>
  )
}
