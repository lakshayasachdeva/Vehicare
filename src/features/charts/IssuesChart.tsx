import type { Issue } from '../../db/types'
import { ChartCard } from './ChartCard'
import { issuesBySystem } from './chartData'

/** Every number is printed beside its bar, so this one needs no details on hover. */
export function IssuesChart({ issues }: { issues: Issue[] }) {
  const systems = issuesBySystem(issues)
  const most = systems[0]?.count ?? 1
  return (
    <ChartCard
      title="Issues by system"
      text="All reported issues, including resolved ones. An issue can affect several systems."
    >
      {systems.length === 0 ? (
        <p className="text-muted">No issues recorded.</p>
      ) : (
        <ul className="grid gap-3">
          {systems.map(({ label, count }) => (
            <li key={label} className="grid grid-cols-[4.5rem_1fr] items-center gap-3 text-sm">
              <span className="text-muted">{label}</span>
              {/* The gap on the right leaves room for the number beside the longest bar. */}
              <span className="flex items-center gap-2 pr-8">
                <span
                  className="h-4 shrink-0 rounded-r-sm bg-accent"
                  style={{ width: `${(count / most) * 100}%` }}
                />
                <span className="font-semibold tabular-nums">{count}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </ChartCard>
  )
}
