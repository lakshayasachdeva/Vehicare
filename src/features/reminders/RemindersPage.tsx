import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { primaryButton } from '../../components/buttons'
import { EmptyState } from '../../components/EmptyState'
import { Page } from '../../components/Page'
import type { Reminder, Vehicle } from '../../db/types'
import { NoVehicles } from '../vehicles/NoVehicles'
import { getSelectedVehicle } from '../vehicles/vehicles'
import { ReminderLink } from './ReminderLink'
import { listReminders } from './reminders'

export function RemindersPage() {
  const data = useLiveQuery(async () => {
    const vehicle = await getSelectedVehicle()
    return { vehicle, reminders: vehicle ? await listReminders(vehicle) : [] }
  })
  const vehicle = data?.vehicle
  const reminders = data?.reminders ?? []
  const active = reminders.filter((reminder) => !reminder.doneOn)
  const done = reminders.filter((reminder) => reminder.doneOn)
  const add = (
    <Link to="/reminders/new" className={primaryButton}>
      Add a reminder
    </Link>
  )

  return (
    <Page title="Reminders">
      {vehicle === null && <NoVehicles />}
      {vehicle && reminders.length === 0 && (
        <EmptyState
          title="No reminders yet"
          text={`Keep track of when ${vehicle.name} needs a service, new insurance or a PUC certificate. Reminders appear in the app, not as phone notifications.`}
          action={add}
        />
      )}
      {vehicle && reminders.length > 0 && (
        <div className="grid gap-5">
          <div>{add}</div>
          {active.length > 0 ? (
            <ReminderList reminders={active} vehicle={vehicle} />
          ) : (
            <p className="text-muted">Nothing is due.</p>
          )}
          {done.length > 0 && (
            <section aria-label="Done">
              <h2 className="mb-2 text-lg font-semibold">Done</h2>
              <ReminderList reminders={done} vehicle={vehicle} />
            </section>
          )}
        </div>
      )}
    </Page>
  )
}

function ReminderList({ reminders, vehicle }: { reminders: Reminder[]; vehicle: Vehicle }) {
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
      {reminders.map((reminder) => (
        <li key={reminder.id}>
          <ReminderLink reminder={reminder} vehicle={vehicle} />
        </li>
      ))}
    </ul>
  )
}
