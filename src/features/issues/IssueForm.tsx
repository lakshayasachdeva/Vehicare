import { type FormEvent, useState } from 'react'
import { Link } from 'react-router'
import { primaryButton, secondaryButton } from '../../components/buttons'
import { Chip } from '../../components/Chip'
import { Field, inputClass } from '../../components/Field'
import type { Issue, IssueSystem, Severity } from '../../db/types'
import { today } from '../../lib/dates'
import { ISSUE_SYSTEM_LABELS, type IssueInput, SEVERITY_LABELS } from './issues'

const severityColors = { low: 'neutral', moderate: 'warning', critical: 'danger' } as const

export function IssueForm({
  issue,
  cancelTo,
  onSave,
}: {
  /** The issue being edited. Leave out to report a new one. */
  issue?: Issue
  cancelTo: string
  onSave: (input: IssueInput) => Promise<void>
}) {
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const data = new FormData(event.currentTarget)
    const text = (name: string) => String(data.get(name) ?? '').trim()
    const systems = data.getAll('systems') as IssueSystem[]
    if (systems.length === 0) {
      setProblem('Choose at least one system. Use Other if none of them fit.')
      return
    }

    setSaving(true)
    setProblem('')
    try {
      await onSave({
        title: text('title'),
        description: text('description'),
        systems,
        severity: text('severity') as Severity,
        reportedOn: text('reportedOn'),
      })
    } catch (error) {
      console.error(error)
      setProblem(
        'The issue could not be saved. Your device may be out of storage. Your entries are still here, so you can try again.',
      )
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      autoComplete="off"
      className="grid max-w-2xl gap-5 rounded-xl border border-line bg-surface p-5"
    >
      <Field label="What is wrong?">
        <input
          name="title"
          className={inputClass}
          required
          pattern=".*\S.*"
          title="Enter some text"
          maxLength={100}
          placeholder="Squeal when braking"
          defaultValue={issue?.title}
        />
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Systems affected</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(ISSUE_SYSTEM_LABELS).map(([system, label]) => (
            <Chip
              key={system}
              type="checkbox"
              name="systems"
              value={system}
              label={label}
              defaultChecked={issue?.systems.includes(system as IssueSystem)}
              onChange={() => setProblem('')}
            />
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Severity</legend>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(SEVERITY_LABELS).map(([severity, label]) => (
            <Chip
              key={severity}
              type="radio"
              name="severity"
              value={severity}
              label={label}
              color={severityColors[severity as Severity]}
              defaultChecked={issue?.severity === severity}
              required
            />
          ))}
        </div>
      </fieldset>
      <Field label="Date noticed">
        <input
          name="reportedOn"
          type="date"
          className={inputClass}
          required
          min="1950-01-01"
          // An issue cannot be noticed after it was resolved.
          max={issue?.resolvedOn ?? today()}
          defaultValue={issue?.reportedOn ?? today()}
        />
      </Field>
      <Field label="Description" optional>
        <textarea
          name="description"
          rows={4}
          maxLength={2000}
          placeholder="When does it happen, and what does it feel or sound like?"
          className={`${inputClass} py-2.5`}
          defaultValue={issue?.description}
        />
      </Field>

      {problem && (
        <p role="alert" className="font-medium text-danger">
          {problem}
        </p>
      )}

      <div className="flex gap-3">
        <button type="submit" className={primaryButton} disabled={saving}>
          Save issue
        </button>
        <Link to={cancelTo} className={secondaryButton}>
          Cancel
        </Link>
      </div>
    </form>
  )
}
