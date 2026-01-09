import { Chip } from '../../components/Chip'
import { inputClass } from '../../components/Field'
import type { Condition, VehicleSystem } from '../../db/types'
import { CONDITION_LABELS, SYSTEM_LABELS } from './checks'

const conditionColors = {
  good: 'good',
  'needs-attention': 'warning',
  critical: 'danger',
  'not-checked': 'neutral',
} as const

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
          <Chip
            key={option}
            type="radio"
            name={`${system}-condition`}
            value={option}
            label={CONDITION_LABELS[option]}
            color={conditionColors[option]}
            checked={condition === option}
            onChange={() => onChange(option)}
          />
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
