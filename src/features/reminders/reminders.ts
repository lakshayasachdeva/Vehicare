import { db } from '../../db/db'
import type { LocalDate, Reminder, Vehicle } from '../../db/types'
import { addMonths, formatDate, today, toLocalDate } from '../../lib/dates'

export type ReminderInput = Pick<
  Reminder,
  'title' | 'dueOn' | 'dueOdometer' | 'repeatMonths' | 'repeatDistance'
>
export type ReminderState = 'overdue' | 'soon' | 'later' | 'done'

export const STATE_LABELS: Record<ReminderState, string> = {
  overdue: 'Overdue',
  soon: 'Due soon',
  later: 'Upcoming',
  done: 'Done',
}

/** How close a reminder must be to count as due soon. The distance is in the vehicle's unit. */
const SOON_DAYS = 14
const SOON_DISTANCE = 500

export async function addReminder(vehicleId: string, input: ReminderInput): Promise<string> {
  const now = new Date().toISOString()
  const id = crypto.randomUUID()
  await db.transaction('rw', db.reminders, db.vehicles, async () => {
    if (!(await db.vehicles.get(vehicleId))) throw new Error('This vehicle no longer exists')
    await db.reminders.add({ ...input, id, vehicleId, doneOn: null, createdAt: now, updatedAt: now })
  })
  return id
}

/** Changes a reminder. One that was done becomes active again. */
export async function updateReminder(id: string, input: ReminderInput): Promise<void> {
  const updated = await db.reminders.update(id, {
    ...input,
    doneOn: null,
    updatedAt: new Date().toISOString(),
  })
  if (!updated) throw new Error('This reminder no longer exists')
}

export async function deleteReminder(id: string): Promise<void> {
  await db.reminders.delete(id)
}

/** Finishes a reminder, or moves it to its next date and distance if it repeats. */
export async function completeReminder(id: string): Promise<void> {
  await db.transaction('rw', db.reminders, db.vehicles, async () => {
    const found = await getReminder(id)
    if (!found) throw new Error('This reminder no longer exists')
    const { reminder, vehicle } = found
    await db.reminders.update(id, {
      ...nextDue(reminder, vehicle.odometer, today()),
      updatedAt: new Date().toISOString(),
    })
  })
}

function nextDue(
  { dueOn, dueOdometer, repeatMonths, repeatDistance }: Reminder,
  odometer: number,
  now: LocalDate,
): Partial<Reminder> {
  if (!repeatMonths && !repeatDistance) return { doneOn: now }
  // Insurance renewed early still runs from its old end date. Work that also depends
  // on distance, such as a service, starts again from the day it was done.
  const from = dueOdometer === null && dueOn && dueOn > now ? dueOn : now
  return {
    dueOn: repeatMonths ? addMonths(from, repeatMonths) : null,
    dueOdometer: repeatDistance ? odometer + repeatDistance : null,
  }
}

/** A reminder with the vehicle it belongs to, or null if there is none with this id. */
export async function getReminder(
  id: string,
): Promise<{ reminder: Reminder; vehicle: Vehicle } | null> {
  const reminder = await db.reminders.get(id)
  const vehicle = reminder && (await db.vehicles.get(reminder.vehicleId))
  return vehicle ? { reminder, vehicle } : null
}

/** A vehicle's reminders, most urgent first and finished ones last. */
export async function listReminders(vehicle: Vehicle): Promise<Reminder[]> {
  const reminders = await db.reminders.where({ vehicleId: vehicle.id }).toArray()
  const order: ReminderState[] = ['overdue', 'soon', 'later', 'done']
  const rank = (reminder: Reminder) => order.indexOf(reminderState(reminder, vehicle.odometer))
  return reminders.sort(
    (a, b) =>
      rank(a) - rank(b) ||
      // Newest first among finished ones, soonest first among the rest.
      (b.doneOn ?? '').localeCompare(a.doneOn ?? '') ||
      (a.dueOn ?? '9999').localeCompare(b.dueOn ?? '9999') ||
      (a.dueOdometer ?? Infinity) - (b.dueOdometer ?? Infinity) ||
      a.title.localeCompare(b.title),
  )
}

/** Decided by whichever comes first, the date or the distance. */
export function reminderState(
  { dueOn, dueOdometer, doneOn }: Reminder,
  odometer: number,
  now: Date = new Date(),
): ReminderState {
  if (doneOn) return 'done'
  const date = toLocalDate(now)
  const soon = toLocalDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + SOON_DAYS))
  if ((dueOn && dueOn < date) || (dueOdometer !== null && dueOdometer < odometer)) return 'overdue'
  if ((dueOn && dueOn <= soon) || (dueOdometer !== null && dueOdometer - odometer <= SOON_DISTANCE))
    return 'soon'
  return 'later'
}

/** For example "12 Jul 2026 or 50,000 km". */
export function describeDue({ dueOn, dueOdometer }: Reminder, { odometerUnit }: Vehicle): string {
  return [
    dueOn && formatDate(dueOn),
    dueOdometer !== null && `${dueOdometer.toLocaleString()} ${odometerUnit}`,
  ]
    .filter(Boolean)
    .join(' or ')
}

/** For example "Repeats every 6 months or 10,000 km", or nothing if it does not repeat. */
export function describeRepeat(
  { repeatMonths, repeatDistance }: Reminder,
  { odometerUnit }: Vehicle,
): string {
  const parts = [
    repeatMonths && (repeatMonths === 1 ? 'month' : `${repeatMonths} months`),
    repeatDistance && `${repeatDistance.toLocaleString()} ${odometerUnit}`,
  ].filter(Boolean)
  return parts.length > 0 ? `Repeats every ${parts.join(' or ')}` : ''
}
