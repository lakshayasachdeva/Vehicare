import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { primaryButton, secondaryButton } from '../../components/buttons'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { EmptyState } from '../../components/EmptyState'
import { Page } from '../../components/Page'
import { formatDate } from '../../lib/dates'
import { ReminderForm } from './ReminderForm'
import {
  completeReminder,
  deleteReminder,
  describeRepeat,
  getReminder,
  type ReminderInput,
  updateReminder,
} from './reminders'

export function ReminderPage() {
  const { reminderId = '' } = useParams()
  const navigate = useNavigate()
  const data = useLiveQuery(() => getReminder(reminderId), [reminderId])
  const [confirming, setConfirming] = useState(false)
  const [failed, setFailed] = useState(false)

  if (data === undefined) return null
  if (data === null) {
    return (
      <Page title="Reminder not found">
        <EmptyState
          title="This reminder is not on this device"
          text="It may have been deleted, or added in a different browser."
          action={
            <Link to="/reminders" className={primaryButton}>
              See my reminders
            </Link>
          }
        />
      </Page>
    )
  }

  const { reminder, vehicle } = data
  const backToList = () => navigate('/reminders', { replace: true })

  async function save(input: ReminderInput) {
    await updateReminder(reminderId, input)
    await backToList()
  }

  async function markDone() {
    setFailed(false)
    try {
      await completeReminder(reminderId)
      await backToList()
    } catch (error) {
      console.error(error)
      setFailed(true)
    }
  }

  async function remove() {
    await deleteReminder(reminderId)
    await backToList()
  }

  return (
    <Page title={reminder.title}>
      <div className="grid gap-5">
        {reminder.doneOn ? (
          <p className="max-w-prose text-muted">
            Done on {formatDate(reminder.doneOn)}. To use it again, change when it is due and save.
          </p>
        ) : (
          <div>
            <button type="button" className={primaryButton} onClick={() => void markDone()}>
              Mark as done
            </button>
            {describeRepeat(reminder, vehicle) && (
              <p className="mt-2 text-sm text-muted">
                {describeRepeat(reminder, vehicle)}. The next one is set for you.
              </p>
            )}
            {failed && (
              <p role="alert" className="mt-2 font-medium text-danger">
                That did not work, and nothing was changed. Please try again.
              </p>
            )}
          </div>
        )}
        <ReminderForm key={reminder.id} reminder={reminder} vehicle={vehicle} onSave={save} />
        <div>
          <button
            type="button"
            className={`${secondaryButton} text-danger`}
            onClick={() => setConfirming(true)}
          >
            Delete reminder
          </button>
        </div>
      </div>

      {confirming && (
        <ConfirmDialog
          title={`Delete “${reminder.title}”?`}
          text="This cannot be undone."
          confirmLabel="Delete reminder"
          onConfirm={remove}
          onClose={() => setConfirming(false)}
        />
      )}
    </Page>
  )
}
