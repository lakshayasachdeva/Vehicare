import { formatDate } from '../../lib/dates'
import { CONDITION_LABELS, SYSTEM_LABELS } from '../checks/checks'
import { conditionText } from '../checks/styles'
import type { SystemHealth } from './overview'

export function HealthOverview({ systems }: { systems: SystemHealth[] }) {
  return (
    <ul className="grid gap-x-10 rounded-xl border border-line bg-surface px-5 py-1 md:grid-cols-2">
      {systems.map(({ system, condition, checkedOn, unresolvedIssues }) => (
        <li key={system} className="flex justify-between gap-4 border-line py-3 not-first:border-t md:nth-2:border-t-0">
          <div>
            <h3>{SYSTEM_LABELS[system]}</h3>
            {unresolvedIssues > 0 && (
              <p className="text-sm text-muted">
                {unresolvedIssues} unresolved {unresolvedIssues === 1 ? 'issue' : 'issues'}
              </p>
            )}
          </div>
          <div className="text-right">
            <p className={conditionText[condition]}>{CONDITION_LABELS[condition]}</p>
            {checkedOn && <p className="text-sm text-muted">{formatDate(checkedOn)}</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}
