import 'fake-indexeddb/auto'
import { Dexie } from 'dexie'
import { afterEach, expect, test } from 'vitest'
import { AppDatabase } from './db'
import type { Attachment, Issue, Vehicle } from './types'

const NAME = 'test-db'
const now = '2025-01-01T00:00:00.000Z'

const vehicle: Vehicle = {
  id: 'v1',
  name: 'Daily',
  make: 'Honda',
  model: 'City',
  year: 2019,
  registration: 'TEST 123',
  fuelType: 'petrol',
  odometer: 42000,
  odometerUnit: 'km',
  createdAt: now,
  updatedAt: now,
}

const issue = (id: string, fields: Partial<Issue>): Issue => ({
  id,
  vehicleId: 'v1',
  title: id,
  description: '',
  systems: ['brakes'],
  severity: 'low',
  status: 'open',
  reportedOn: '2025-01-01',
  resolvedOn: null,
  createdAt: now,
  updatedAt: now,
  ...fields,
})

let db: AppDatabase
afterEach(async () => {
  db.close()
  await Dexie.delete(NAME)
})

test('keeps records after the database is closed and reopened', async () => {
  db = new AppDatabase(NAME)
  await db.vehicles.add(vehicle)
  db.close()

  db = new AppDatabase(NAME)
  expect(await db.vehicles.get('v1')).toEqual(vehicle)
})

test('finds issues by vehicle and status, and orders them by date', async () => {
  db = new AppDatabase(NAME)
  await db.issues.bulkAdd([
    issue('newer', { reportedOn: '2025-03-01' }),
    issue('older', { reportedOn: '2025-02-01' }),
    issue('fixed', { status: 'resolved' }),
    issue('other-car', { vehicleId: 'v2' }),
  ])

  const open = await db.issues.where({ vehicleId: 'v1', status: 'open' }).primaryKeys()
  expect(open.sort()).toEqual(['newer', 'older'])

  const byDate = await db.issues
    .where('[vehicleId+reportedOn]')
    .between(['v1', Dexie.minKey], ['v1', Dexie.maxKey])
    .primaryKeys()
  expect(byDate).toEqual(['fixed', 'older', 'newer'])
})

test('a failed transaction leaves nothing behind', async () => {
  db = new AppDatabase(NAME)
  await expect(
    db.transaction('rw', db.vehicles, async () => {
      await db.vehicles.add(vehicle)
      throw new Error('stop')
    }),
  ).rejects.toThrow('stop')
  expect(await db.vehicles.count()).toBe(0)
})

test('upgrades data from version 1 without losing anything', async () => {
  const old = new Dexie(NAME)
  old.version(1).stores({
    vehicles: 'id, name',
    inspections: 'id, vehicleId, [vehicleId+date]',
    issues: 'id, vehicleId, [vehicleId+status], [vehicleId+reportedOn]',
    issueUpdates: 'id, issueId, [vehicleId+createdAt]',
    attachments: 'id, vehicleId, [ownerType+ownerId]',
    attachmentData: 'id',
    settings: 'key',
  })
  const photo: Omit<Attachment, 'caption' | 'thumbnail'> = {
    id: 'a1',
    vehicleId: 'v1',
    ownerType: 'vehicle',
    ownerId: 'v1',
    name: 'front.jpg',
    mimeType: 'image/jpeg',
    size: 4,
    createdAt: now,
  }
  await old.table('vehicles').add(vehicle)
  await old.table('attachments').add({ ...photo, thumbnail: new Blob(['small']) })
  await old.table('attachmentData').add({ id: 'a1', blob: new Blob(['full']) })
  old.close()

  db = new AppDatabase(NAME)
  expect(await db.vehicles.get('v1')).toEqual(vehicle)
  const upgraded = await db.attachments.where({ ownerType: 'vehicle', ownerId: 'v1' }).first()
  expect(upgraded).toMatchObject({ ...photo, caption: '' })
  expect(await upgraded?.thumbnail?.text()).toBe('small')
  expect(await (await db.attachmentData.get('a1'))?.blob.text()).toBe('full')
})

test('upgrades from version 2, keeping captions and adding room for reminders', async () => {
  const old = new Dexie(NAME)
  old.version(2).stores({
    vehicles: 'id, name',
    attachments: 'id, vehicleId, [ownerType+ownerId]',
    settings: 'key',
  })
  await old.table('vehicles').add(vehicle)
  await old.table('attachments').add({ id: 'a1', vehicleId: 'v1', caption: 'Front' })
  old.close()

  db = new AppDatabase(NAME)
  expect(await db.vehicles.get('v1')).toEqual(vehicle)
  expect((await db.attachments.get('a1'))?.caption).toBe('Front')
  expect(await db.reminders.where({ vehicleId: 'v1' }).count()).toBe(0)
})
