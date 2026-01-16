import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { db } from '../../db/db'
import type { Inspection } from '../../db/types'
import { addCheck } from '../checks/checks'
import { addIssueUpdate, deleteIssue, type IssueInput, reportIssue } from '../issues/issues'
import { addVehicle, type VehicleInput } from '../vehicles/vehicles'
import { groupByDay, listHistory } from './history'

const good = { condition: 'good', note: '' } as const
const results: Inspection['results'] = {
  engine: good,
  cooling: good,
  battery: good,
  tyres: good,
  brakes: good,
  lights: good,
  fluids: good,
}
const check = (date: string) => ({ date, odometer: 1, notes: '', results })

const issue = (reportedOn: string): IssueInput => ({
  title: 'Squeal',
  description: '',
  systems: ['brakes'],
  severity: 'low',
  reportedOn,
})

const vehicle: VehicleInput = {
  name: 'Daily',
  make: 'Honda',
  model: 'City',
  year: null,
  registration: '',
  fuelType: 'petrol',
  odometer: 42000,
  odometerUnit: 'km',
}

const setNow = (day: number, hour = 12, minute = 0) =>
  vi.setSystemTime(new Date(2025, 0, day, hour, minute))

let vehicleId: string
beforeEach(async () => {
  // Only the clock is faked, because the database needs real timers.
  vi.useFakeTimers({ toFake: ['Date'] })
  setNow(1)
  await Promise.all(db.tables.map((table) => table.clear()))
  vehicleId = await addVehicle(vehicle)
})
afterEach(() => vi.useRealTimers())

const summary = async () =>
  (await listHistory(vehicleId)).map((entry) => [entry.date, entry.kind])

test('orders by the day things happened, then by when they were recorded', async () => {
  setNow(10)
  const id = await reportIssue(vehicleId, issue('2025-01-04'))
  setNow(10, 13)
  await addCheck(vehicleId, check('2025-01-10'))
  setNow(10, 14)
  await addIssueUpdate(id, { status: 'resolved', note: '' })
  setNow(11)
  // Recorded last, but for the earliest day.
  await addCheck(vehicleId, check('2025-01-02'))

  expect(await summary()).toEqual([
    ['2025-01-10', 'issue-updated'],
    ['2025-01-10', 'check'],
    ['2025-01-04', 'issue-reported'],
    ['2025-01-02', 'check'],
  ])
})

test.each([
  ['just after midnight', 0, 30],
  ['just before midnight', 23, 30],
])('dates an update made %s by the local calendar', async (_, hour, minute) => {
  const id = await reportIssue(vehicleId, issue('2025-01-01'))
  setNow(5, hour, minute)
  await addIssueUpdate(id, { status: 'open', note: 'Louder now' })
  expect((await summary())[0]).toEqual(['2025-01-05', 'issue-updated'])
})

test('leaves out other vehicles and deleted issues', async () => {
  const other = await addVehicle({ ...vehicle, name: 'Other' })
  await addCheck(other, check('2025-01-01'))
  await reportIssue(other, issue('2025-01-01'))
  const gone = await reportIssue(vehicleId, issue('2025-01-01'))
  await addIssueUpdate(gone, { status: 'resolved', note: '' })
  await deleteIssue(gone)
  expect(await listHistory(vehicleId)).toEqual([])
})

test('groups consecutive entries into days', async () => {
  await addCheck(vehicleId, check('2025-01-03'))
  await reportIssue(vehicleId, issue('2025-01-03'))
  await addCheck(vehicleId, check('2025-01-02'))
  const days = groupByDay(await listHistory(vehicleId))
  expect(days.map((day) => [day.date, day.entries.length])).toEqual([
    ['2025-01-03', 2],
    ['2025-01-02', 1],
  ])
  expect(groupByDay([])).toEqual([])
})
