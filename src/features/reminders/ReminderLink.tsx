import { Link } from 'react-router'
import { Icon } from '../../components/Icon'
import type { Reminder, Vehicle } from '../../db/types'
import { formatDate } from '../../lib/dates'
import {
  describeDue,
  describeRepeat,
  type ReminderState,
  reminderState,
  STATE_LABELS,
} from './reminders'

const stateText: Record<ReminderState, string> = {
  overdue: 'font-medium text-danger',
  soon: 'font-medium text-warning',
  later: 'text-muted',
  done: 'font-medium text-good',
}

/** A reminder's main details, linking to the page where it can be done or changed. */
export function ReminderLink({ reminder, vehicle }: { reminder: Reminder; vehicle: Vehicle }) {
  const state = reminderState(reminder, vehicle.odometer)
  const repeat = describeRepeat(reminder, vehicle)
  return (
    <Link
      to={`/reminders/${reminder.id}`}
      className="flex gap-3 py-4 pr-3 pl-5 hover:bg-canvas active:bg-canvas"
    >
      <div className="mr-auto min-w-0">
        <p className="font-medium break-words">{reminder.title}</p>
        <p className="text-sm text-muted tabular-nums">
          {reminder.doneOn ? formatDate(reminder.doneOn) : describeDue(reminder, vehicle)}
        </p>
        {repeat && <p className="text-sm text-muted tabular-nums">{repeat}</p>}
      </div>
      <p className={`shrink-0 text-sm ${stateText[state]}`}>{STATE_LABELS[state]}</p>
      <span className="self-center text-muted">
        <Icon name="chevron" />
      </span>
    </Link>
  )
}
