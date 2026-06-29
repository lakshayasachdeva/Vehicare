import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { db } from '../../db/db'
import type { Reminder } from '../../db/types'
import { addVehicle, getVehicle } from '../vehicles/vehicles'
import {
  addReminder,
  completeReminder,
  describeDue,
  describeRepeat,
  listReminders,
  type ReminderInput,
  reminderState,
  updateReminder,
} from './reminders'

const once: ReminderInput = {
  title: 'Service',
  dueOn: null,
  dueOdometer: null,
  repeatMonths: null,
  repeatDistance: null,
}
let vehicleId: string

beforeEach(async () => {
  await Promise.all(db.tables.map((table) => table.clear()))
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2025, 5, 15, 23, 30) })
  vehicleId = await addVehicle({
    name: 'Daily',
    make: 'Honda',
    model: 'City',
    year: null,
    registration: '',
    fuelType: 'petrol',
    odometer: 42000,
    odometerUnit: 'km',
  })
})
afterEach(() => vi.useRealTimers())

const add = (input: Partial<ReminderInput>) => addReminder(vehicleId, { ...once, ...input })
const complete = async (input: Partial<ReminderInput>) => {
  const id = await add(input)
  await completeReminder(id)
  return db.reminders.get(id)
}

test.each<[string | null, number | null, string]>([
  ['2025-06-14', null, 'overdue'],
  ['2025-06-15', null, 'soon'],
  ['2025-06-29', null, 'soon'],
  ['2025-06-30', null, 'later'],
  [null, 41999, 'overdue'],
  [null, 42000, 'soon'],
  [null, 42500, 'soon'],
  [null, 42501, 'later'],
  ['2026-01-01', 41000, 'overdue'],
  ['2025-06-01', 90000, 'overdue'],
  ['2025-06-20', 90000, 'soon'],
])('due on %s or at %s is %s', (dueOn, dueOdometer, state) => {
  const reminder = { ...once, dueOn, dueOdometer, doneOn: null } as Reminder
  expect(reminderState(reminder, 42000)).toBe(state)
  expect(reminderState({ ...reminder, doneOn: '2025-06-15' }, 42000)).toBe('done')
})

test('lists the most urgent first, only for the chosen vehicle', async () => {
  await add({ title: 'Later', dueOn: '2025-12-01' })
  await add({ title: 'Soon by distance', dueOdometer: 42100 })
  await add({ title: 'Soon by date', dueOn: '2025-06-20' })
  await add({ title: 'Overdue', dueOn: '2025-06-01' })
  await complete({ title: 'Finished', dueOn: '2025-05-01' })
  await db.reminders.add({ ...(await db.reminders.toArray())[0]!, id: 'x', vehicleId: 'other' })

  const titles = (await listReminders((await getVehicle(vehicleId))!)).map(({ title }) => title)
  expect(titles).toEqual(['Overdue', 'Soon by date', 'Soon by distance', 'Later', 'Finished'])
})

test('a reminder that does not repeat is finished, until it is saved again', async () => {
  const done = await complete({ dueOn: '2025-06-10' })
  expect(done).toMatchObject({ doneOn: '2025-06-15', dueOn: '2025-06-10' })
  await updateReminder(done!.id, { ...once, dueOn: '2025-09-01' })
  expect(await db.reminders.get(done!.id)).toMatchObject({ doneOn: null, dueOn: '2025-09-01' })
})

test('a service starts again from the day and distance it was done', async () => {
  const service = { dueOn: '2025-08-01', dueOdometer: 50000, repeatMonths: 6, repeatDistance: 10000 }
  expect(await complete(service)).toMatchObject({
    doneOn: null,
    dueOn: '2025-12-15',
    dueOdometer: 52000,
  })
})

test('a renewal by date keeps its date when early, and starts from today when late', async () => {
  expect(await complete({ dueOn: '2025-07-10', repeatMonths: 12 })).toMatchObject({
    dueOn: '2026-07-10',
    doneOn: null,
  })
  expect(await complete({ dueOn: '2025-05-10', repeatMonths: 12 })).toMatchObject({
    dueOn: '2026-06-15',
  })
})

test('describes when it is due and how it repeats', async () => {
  const vehicle = (await getVehicle(vehicleId))!
  const reminder = { ...once, dueOdometer: 50000, repeatMonths: 1, repeatDistance: 500 } as Reminder
  expect(describeDue(reminder, vehicle)).toBe(`${(50000).toLocaleString()} km`)
  expect(describeRepeat(reminder, vehicle)).toBe('Repeats every month or 500 km')
  expect(describeRepeat(once as Reminder, vehicle)).toBe('')
})

test('refuses a reminder for a vehicle that no longer exists', async () => {
  await expect(addReminder('gone', once)).rejects.toThrow('no longer exists')
  expect(await db.reminders.count()).toBe(0)
})
