import { type FormEvent, useId, useState } from 'react'
import { Link } from 'react-router'
import { primaryButton, secondaryButton } from '../../components/buttons'
import { Field, inputClass } from '../../components/Field'
import type { Reminder, Vehicle } from '../../db/types'
import type { ReminderInput } from './reminders'

const suggestions = ['Service', 'Insurance renewal', 'PUC certificate', 'Health check']

export function ReminderForm({
  reminder,
  vehicle,
  onSave,
}: {
  /** The reminder being edited. Leave out to add a new one. */
  reminder?: Reminder
  vehicle: Vehicle
  onSave: (input: ReminderInput) => Promise<void>
}) {
  const suggestionsId = useId()
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? '').trim()
    const number = (name: string) => (text(name) ? Number(text(name)) : null)
    const input: ReminderInput = {
      title: text('title'),
      dueOn: text('dueOn') || null,
      dueOdometer: number('dueOdometer'),
      repeatMonths: number('repeatMonths'),
      repeatDistance: number('repeatDistance'),
    }
    if (!input.dueOn && input.dueOdometer === null) {
      setProblem('Enter a due date, an odometer reading, or both.')
      return
    }
    if (
      (input.repeatMonths && !input.dueOn) ||
      (input.repeatDistance && input.dueOdometer === null)
    ) {
      setProblem('To repeat by months, enter a due date. To repeat by distance, enter a reading.')
      return
    }

    setSaving(true)
    setProblem('')
    try {
      await onSave(input)
    } catch (error) {
      console.error(error)
      setProblem(
        'The reminder could not be saved. Your device may be out of storage. Your entries are still here, so you can try again.',
      )
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      autoComplete="off"
      className="grid max-w-2xl gap-5 rounded-xl border border-line bg-surface p-5 sm:grid-cols-2"
    >
      <div className="sm:col-span-2">
        <Field label="What is due?">
          <input
            name="title"
            className={inputClass}
            required
            pattern=".*\S.*"
            title="Enter some text"
            maxLength={100}
            placeholder="Service"
            list={suggestionsId}
            defaultValue={reminder?.title}
          />
        </Field>
        <datalist id={suggestionsId}>
          {suggestions.map((suggestion) => (
            <option key={suggestion} value={suggestion} />
          ))}
        </datalist>
      </div>
      <p className="text-sm text-muted sm:col-span-2">
        Enter a date, a reading, or both. With both, it is due when the first one is reached.{' '}
        {vehicle.name} is at {vehicle.odometer.toLocaleString()} {vehicle.odometerUnit}.
      </p>
      <Field label="Due date">
        <input
          name="dueOn"
          type="date"
          className={inputClass}
          min="1950-01-01"
          max="2099-12-31"
          defaultValue={reminder?.dueOn ?? ''}
        />
      </Field>
      <Field label="Repeat every (months)" optional>
        <input
          name="repeatMonths"
          type="number"
          inputMode="numeric"
          className={inputClass}
          min={1}
          max={120}
          defaultValue={reminder?.repeatMonths ?? ''}
        />
      </Field>
      <Field label={`Due at (${vehicle.odometerUnit})`}>
        <input
          name="dueOdometer"
          type="number"
          inputMode="numeric"
          className={inputClass}
          min={0}
          max={9999999}
          defaultValue={reminder?.dueOdometer ?? ''}
        />
      </Field>
      <Field label={`Repeat every (${vehicle.odometerUnit})`} optional>
        <input
          name="repeatDistance"
          type="number"
          inputMode="numeric"
          className={inputClass}
          min={1}
          max={999999}
          defaultValue={reminder?.repeatDistance ?? ''}
        />
      </Field>

      {problem && (
        <p role="alert" className="font-medium text-danger sm:col-span-2">
          {problem}
        </p>
      )}

      <div className="flex gap-3 sm:col-span-2">
        <button type="submit" className={primaryButton} disabled={saving}>
          Save reminder
        </button>
        <Link to="/reminders" className={secondaryButton}>
          Cancel
        </Link>
      </div>
    </form>
  )
}
