import { SYSTEM_LABELS } from './checks'
import type { RecurringProblem } from './compare'

export function RecurringProblems({ problems }: { problems: RecurringProblem[] }) {
  if (problems.length === 0) {
    return <p className="text-muted">No system has had a problem in more than one check.</p>
  }
  return (
    <ul className="divide-y divide-line rounded-xl border border-line bg-surface px-5">
      {problems.map(({ system, found, checked }) => (
        <li key={system} className="flex justify-between gap-6 py-3.5">
          <h3>{SYSTEM_LABELS[system]}</h3>
          <p className="text-right text-muted">
            Problem in {found} of {checked} checks
          </p>
        </li>
      ))}
    </ul>
  )
}
