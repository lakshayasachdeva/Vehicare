import 'fake-indexeddb/auto'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { db } from '../../db/db'
import { addVehicle } from '../vehicles/vehicles'
import {
  addIssueUpdate,
  deleteIssue,
  editIssue,
  getIssue,
  type IssueInput,
  listIssues,
  reportIssue,
} from './issues'

const input: IssueInput = {
  title: 'Squeal when braking',
  description: 'Worse in the rain',
  systems: ['brakes', 'other'],
  severity: 'moderate',
  reportedOn: '2025-01-05',
}

const setNow = (day: number) => vi.setSystemTime(new Date(2025, 0, day, 12))

let vehicleId: string
beforeEach(async () => {
  // Only the clock is faked, because the database needs real timers.
  vi.useFakeTimers({ toFake: ['Date'] })
  setNow(5)
  await Promise.all(db.tables.map((table) => table.clear()))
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

test('a new issue is open and starts its own history', async () => {
  const id = await reportIssue(vehicleId, input)
  const saved = await getIssue(id)
  expect(saved?.issue).toMatchObject({ ...input, vehicleId, status: 'open', resolvedOn: null })
  expect(saved?.updates).toMatchObject([{ fromStatus: null, toStatus: 'open', vehicleId }])
})

test('saves nothing for a vehicle that was deleted', async () => {
  await expect(reportIssue('missing', input)).rejects.toThrow('no longer exists')
  expect(await db.issues.count()).toBe(0)
  expect(await db.issueUpdates.count()).toBe(0)
})

test('records every status change and keeps the resolved date in step', async () => {
  const id = await reportIssue(vehicleId, input)
  const resolvedOn = async () => (await getIssue(id))?.issue.resolvedOn

  setNow(6)
  await addIssueUpdate(id, { status: 'investigating', note: 'Booked in' })
  expect(await resolvedOn()).toBeNull()
  setNow(7)
  await addIssueUpdate(id, { status: 'resolved', note: '' })
  expect(await resolvedOn()).toBe('2025-01-07')
  setNow(8)
  await addIssueUpdate(id, { status: 'resolved', note: 'Still quiet' })
  expect(await resolvedOn()).toBe('2025-01-07')
  setNow(9)
  await addIssueUpdate(id, { status: 'open', note: 'It is back' })
  expect(await resolvedOn()).toBeNull()

  const saved = await getIssue(id)
  expect(saved?.issue.status).toBe('open')
  expect(saved?.updates.map((u) => [u.fromStatus, u.toStatus, u.note])).toEqual([
    ['resolved', 'open', 'It is back'],
    ['resolved', 'resolved', 'Still quiet'],
    ['investigating', 'resolved', ''],
    ['open', 'investigating', 'Booked in'],
    [null, 'open', ''],
  ])
})

test('refuses an update that changes nothing', async () => {
  const id = await reportIssue(vehicleId, input)
  await expect(addIssueUpdate(id, { status: 'open', note: '' })).rejects.toThrow('nothing to save')
  expect((await getIssue(id))?.updates).toHaveLength(1)
})

test('editing details leaves the status and history alone', async () => {
  const id = await reportIssue(vehicleId, input)
  await addIssueUpdate(id, { status: 'resolved', note: '' })
  const changed: IssueInput = { ...input, title: 'Brake noise', severity: 'critical' }
  await editIssue(id, changed)

  const saved = await getIssue(id)
  expect(saved?.issue).toMatchObject({ ...changed, status: 'resolved', resolvedOn: '2025-01-05' })
  expect(saved?.updates).toHaveLength(2)
  await expect(editIssue('missing', input)).rejects.toThrow('no longer exists')
})

test('lists only this vehicle\'s issues, most recently reported first', async () => {
  for (const reportedOn of ['2025-01-02', '2025-01-04', '2024-12-31']) {
    await reportIssue(vehicleId, { ...input, reportedOn })
  }
  const other = await addVehicle({
    name: 'Other',
    make: 'Honda',
    model: 'Jazz',
    year: null,
    registration: '',
    fuelType: 'petrol',
    odometer: 1,
    odometerUnit: 'km',
  })
  await reportIssue(other, input)

  const dates = (await listIssues(vehicleId)).map((issue) => issue.reportedOn)
  expect(dates).toEqual(['2025-01-04', '2025-01-02', '2024-12-31'])
})

test('deleting an issue removes its history and attachments and nothing else', async () => {
  const gone = await reportIssue(vehicleId, input)
  const kept = await reportIssue(vehicleId, input)
  for (const ownerId of [gone, kept]) {
    await db.attachments.add({
      id: `file-${ownerId}`,
      vehicleId,
      ownerType: 'issue',
      ownerId,
      name: 'photo.jpg',
      mimeType: 'image/jpeg',
      size: 1,
      caption: '',
      thumbnail: null,
      createdAt: '2025-01-05T00:00:00.000Z',
    })
    await db.attachmentData.add({ id: `file-${ownerId}`, blob: new Blob(['x']) })
  }

  await deleteIssue(gone)

  expect(await getIssue(gone)).toBeNull()
  expect((await getIssue(kept))?.updates).toHaveLength(1)
  expect(await db.issueUpdates.count()).toBe(1)
  expect(await db.attachments.toCollection().primaryKeys()).toEqual([`file-${kept}`])
  expect(await db.attachmentData.toCollection().primaryKeys()).toEqual([`file-${kept}`])
})
