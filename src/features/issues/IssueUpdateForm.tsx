import { type FormEvent, useState } from 'react'
import { primaryButton } from '../../components/buttons'
import { Chip } from '../../components/Chip'
import { Field, inputClass } from '../../components/Field'
import type { Issue, IssueStatus } from '../../db/types'
import { addIssueUpdate, STATUS_LABELS } from './issues'

/** Adds to an issue's history. Give it a new key after each update to clear it. */
export function IssueUpdateForm({ issue }: { issue: Issue }) {
  const [saving, setSaving] = useState(false)
  const [problem, setProblem] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const data = new FormData(event.currentTarget)
    const status = data.get('status') as IssueStatus
    const note = String(data.get('note') ?? '').trim()
    if (status === issue.status && !note) {
      setProblem('Write a note or choose a different status first.')
      return
    }

    setSaving(true)
    setProblem('')
    try {
      await addIssueUpdate(issue.id, { status, note })
    } catch (error) {
      console.error(error)
      setProblem('The update could not be saved. Your note is still here, so you can try again.')
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={submit}
      onChange={() => setProblem('')}
      autoComplete="off"
      className="grid gap-4 rounded-xl border border-line bg-surface p-5"
    >
      <h2 className="text-lg font-semibold">Add an update</h2>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Status</legend>
        <div className="flex flex-wrap gap-2">
          {Object.entries(STATUS_LABELS).map(([status, label]) => (
            <Chip
              key={status}
              type="radio"
              name="status"
              value={status}
              label={label}
              color={status === 'resolved' ? 'good' : 'accent'}
              defaultChecked={issue.status === status}
            />
          ))}
        </div>
      </fieldset>
      <Field label="Note" optional>
        <textarea
          name="note"
          rows={2}
          maxLength={2000}
          placeholder="What did you find or do?"
          className={`${inputClass} py-2.5`}
        />
      </Field>
      {problem && (
        <p role="alert" className="font-medium text-danger">
          {problem}
        </p>
      )}
      <div>
        <button type="submit" className={primaryButton} disabled={saving}>
          Save update
        </button>
      </div>
    </form>
  )
}
