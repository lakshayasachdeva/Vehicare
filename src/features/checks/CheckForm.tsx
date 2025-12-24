import { type FormEvent, useState } from 'react'
import { Link } from 'react-router'
import { primaryButton, secondaryButton } from '../../components/buttons'
import { Field, inputClass } from '../../components/Field'
import { type Condition, type Inspection, type Vehicle, VEHICLE_SYSTEMS } from '../../db/types'
import { today } from '../../lib/dates'
import type { CheckInput } from './checks'
import { ConditionPicker } from './ConditionPicker'

type Conditions = Record<keyof Inspection['results'], Condition>

const startingConditions = (check?: Inspection) =>
  Object.fromEntries(
    VEHICLE_SYSTEMS.map((system) => [system, check?.results[system].condition ?? 'not-checked']),
  ) as Conditions

export function CheckForm({
  vehicle,
  check,
  cancelTo,
  onSave,
}: {
  vehicle: Vehicle
  /** The check being edited. Leave out to record a new one. */
  check?: Inspection
  cancelTo: string
  onSave: (input: CheckInput) => Promise<void>
}) {
  const [conditions, setConditions] = useState(() => startingConditions(check))
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    if (Object.values(conditions).every((condition) => condition === 'not-checked')) {
      setProblem('Record the condition of at least one system before saving.')
      return
    }

    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? '').trim()
    const results = Object.fromEntries(
      VEHICLE_SYSTEMS.map((system) => [
        system,
        { condition: conditions[system], note: text(`${system}-note`) },
      ]),
    ) as Inspection['results']

    setSaving(true)
    setProblem('')
    try {
      await onSave({
        date: text('date'),
        odometer: Number(text('odometer')),
        notes: text('notes'),
        results,
      })
    } catch (error) {
      console.error(error)
      setProblem(
        'The check could not be saved. Your device may be out of storage. Your entries are still here, so you can try again.',
      )
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      autoComplete="off"
      className="max-w-2xl rounded-xl border border-line bg-surface p-5"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Date">
          <input
            name="date"
            type="date"
            className={inputClass}
            required
            min="1950-01-01"
            max={today()}
            defaultValue={check?.date ?? today()}
          />
        </Field>
        <Field label={`Odometer (${vehicle.odometerUnit})`}>
          <input
            name="odometer"
            type="number"
            inputMode="numeric"
            className={inputClass}
            required
            min={0}
            max={9999999}
            defaultValue={check?.odometer ?? vehicle.odometer}
          />
        </Field>
      </div>

      <div className="mt-2 divide-y divide-line">
        {VEHICLE_SYSTEMS.map((system) => (
          <ConditionPicker
            key={system}
            system={system}
            condition={conditions[system]}
            note={check?.results[system].note}
            onChange={(condition) => {
              setConditions((current) => ({ ...current, [system]: condition }))
              setProblem('')
            }}
          />
        ))}
      </div>

      <Field label="Overall notes" optional>
        <textarea
          name="notes"
          rows={3}
          maxLength={2000}
          className={`${inputClass} py-2.5`}
          defaultValue={check?.notes}
        />
      </Field>

      {problem && (
        <p role="alert" className="mt-5 font-medium text-danger">
          {problem}
        </p>
      )}

      <div className="mt-5 flex gap-3">
        <button type="submit" className={primaryButton} disabled={saving}>
          Save check
        </button>
        <Link to={cancelTo} className={secondaryButton}>
          Cancel
        </Link>
      </div>
    </form>
  )
}
