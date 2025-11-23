import { type FormEvent, useState } from 'react'
import { Link } from 'react-router'
import { primaryButton, secondaryButton } from '../../components/buttons'
import { Field, inputClass } from '../../components/Field'
import type { FuelType, OdometerUnit, Vehicle } from '../../db/types'
import { FUEL_LABELS, type VehicleInput } from './vehicles'

/** Rejects values made only of spaces, which `required` alone would accept. */
const notBlank = { required: true, pattern: '.*\\S.*', title: 'Enter some text' }

function readForm(form: HTMLFormElement): VehicleInput {
  const data = new FormData(form)
  const text = (name: string) => String(data.get(name) ?? '').trim()
  return {
    name: text('name'),
    make: text('make'),
    model: text('model'),
    year: text('year') ? Number(text('year')) : null,
    registration: text('registration'),
    fuelType: text('fuelType') as FuelType,
    odometer: Number(text('odometer')),
    odometerUnit: text('odometerUnit') as OdometerUnit,
  }
}

export function VehicleForm({
  vehicle,
  cancelTo,
  onSave,
}: {
  /** The vehicle being edited. Leave out to add a new one. */
  vehicle?: Vehicle
  cancelTo: string
  onSave: (input: VehicleInput) => Promise<void>
}) {
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const input = readForm(event.currentTarget)
    setSaving(true)
    setFailed(false)
    try {
      await onSave(input)
    } catch (error) {
      console.error(error)
      setFailed(true)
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
        <Field label="Vehicle name">
          <input
            name="name"
            className={inputClass}
            maxLength={60}
            placeholder="What you call it"
            defaultValue={vehicle?.name}
            {...notBlank}
          />
        </Field>
      </div>
      <Field label="Make">
        <input
          name="make"
          className={inputClass}
          maxLength={60}
          defaultValue={vehicle?.make}
          {...notBlank}
        />
      </Field>
      <Field label="Model">
        <input
          name="model"
          className={inputClass}
          maxLength={60}
          defaultValue={vehicle?.model}
          {...notBlank}
        />
      </Field>
      <Field label="Year" optional>
        <input
          name="year"
          type="number"
          inputMode="numeric"
          className={inputClass}
          min={1900}
          max={new Date().getFullYear() + 1}
          defaultValue={vehicle?.year ?? undefined}
        />
      </Field>
      <Field label="Registration" optional>
        <input
          name="registration"
          className={inputClass}
          maxLength={30}
          autoCapitalize="characters"
          defaultValue={vehicle?.registration}
        />
      </Field>
      <Field label="Fuel type">
        <select name="fuelType" className={inputClass} required defaultValue={vehicle?.fuelType ?? ''}>
          <option value="" disabled>
            Choose fuel type
          </option>
          {Object.entries(FUEL_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-[1fr_auto] gap-3">
        <Field label="Current odometer">
          <input
            name="odometer"
            type="number"
            inputMode="numeric"
            className={inputClass}
            required
            min={0}
            max={9999999}
            defaultValue={vehicle?.odometer}
          />
        </Field>
        <Field label="Unit">
          <select
            name="odometerUnit"
            className={inputClass}
            defaultValue={vehicle?.odometerUnit ?? 'km'}
          >
            <option value="km">km</option>
            <option value="mi">miles</option>
          </select>
        </Field>
      </div>

      {failed && (
        <p role="alert" className="font-medium sm:col-span-2">
          The vehicle could not be saved. Your device may be out of storage. Your entries are still
          here, so you can try again.
        </p>
      )}

      <div className="flex gap-3 sm:col-span-2">
        <button type="submit" className={primaryButton} disabled={saving}>
          Save vehicle
        </button>
        <Link to={cancelTo} className={secondaryButton}>
          Cancel
        </Link>
      </div>
    </form>
  )
}
