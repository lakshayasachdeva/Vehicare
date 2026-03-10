import { Field, inputClass } from '../../components/Field'
import type { Inspection } from '../../db/types'
import { formatDate } from '../../lib/dates'

export function CheckSelect({
  label,
  checks,
  value,
  onChange,
}: {
  label: string
  checks: Inspection[]
  value: string
  onChange: (id: string) => void
}) {
  return (
    <Field label={label}>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      >
        {checks.map((check) => (
          <option key={check.id} value={check.id}>
            {formatDate(check.date)} · {check.odometer.toLocaleString()}
          </option>
        ))}
      </select>
    </Field>
  )
}
