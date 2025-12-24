import { inputClass } from '../../components/Field'
import type { Condition, VehicleSystem } from '../../db/types'
import { CONDITION_LABELS, SYSTEM_LABELS } from './checks'

const selectedStyle: Record<Condition, string> = {
  good: 'has-checked:border-good has-checked:bg-good/10 has-checked:text-good',
  'needs-attention':
    'has-checked:border-warning has-checked:bg-warning/10 has-checked:text-warning',
  critical: 'has-checked:border-danger has-checked:bg-danger/10 has-checked:text-danger',
  'not-checked': 'has-checked:border-muted has-checked:bg-muted/10 has-checked:text-ink',
}

const conditions = Object.keys(CONDITION_LABELS) as Condition[]

/** One system's condition, with a note once it has been checked. */
export function ConditionPicker({
  system,
  condition,
  note,
  onChange,
}: {
  system: VehicleSystem
  condition: Condition
  /** The saved note to start from. */
  note?: string
  onChange: (condition: Condition) => void
}) {
  const label = SYSTEM_LABELS[system]
  return (
    <fieldset className="py-5">
      <legend className="float-left mb-2 w-full font-medium">{label}</legend>
      <div className="clear-both grid grid-cols-2 gap-2 sm:grid-cols-4">
        {conditions.map((option) => (
          <label
            key={option}
            className={`relative flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-line px-2 text-center text-sm text-muted has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${selectedStyle[option]}`}
          >
            <input
              type="radio"
              name={`${system}-condition`}
              value={option}
              checked={condition === option}
              onChange={() => onChange(option)}
              className="sr-only"
            />
            {CONDITION_LABELS[option]}
          </label>
        ))}
      </div>
      {condition !== 'not-checked' && (
        <input
          name={`${system}-note`}
          aria-label={`${label} note`}
          placeholder="What did you notice? (optional)"
          maxLength={300}
          defaultValue={note}
          className={`${inputClass} mt-2`}
        />
      )}
    </fieldset>
  )
}
