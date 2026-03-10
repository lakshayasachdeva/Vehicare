import type { Inspection, VehicleSystem } from '../../db/types'
import { CONDITION_LABELS, SYSTEM_LABELS } from './checks'
import { CHANGE_LABELS, type SystemChange } from './compare'
import { changeBackground, changeText, conditionText } from './styles'

export function SystemComparison({ changes }: { changes: SystemChange[] }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
      {changes.map(({ system, before, after, change }) => (
        <li key={system} className={`px-5 py-3.5 ${changeBackground[change]}`}>
          <div className="flex justify-between gap-4">
            <h3 className="font-medium">{SYSTEM_LABELS[system]}</h3>
            <p className={changeText[change]}>{CHANGE_LABELS[change]}</p>
          </div>
          <dl className="mt-1.5 grid grid-cols-2 gap-4">
            <Side label="Earlier" result={before} />
            <Side label="Later" result={after} />
          </dl>
        </li>
      ))}
    </ul>
  )
}

function Side({ label, result }: { label: string; result: Inspection['results'][VehicleSystem] }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd>
        <p className={conditionText[result.condition]}>{CONDITION_LABELS[result.condition]}</p>
        {result.note && <p className="text-sm break-words">{result.note}</p>}
      </dd>
    </div>
  )
}
