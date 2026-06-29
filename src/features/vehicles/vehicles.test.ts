import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { db } from '../../db/db'
import {
  addVehicle,
  deleteVehicle,
  getSelectedVehicle,
  getVehicle,
  listVehicles,
  selectVehicle,
  updateVehicle,
  type VehicleInput,
} from './vehicles'

const input: VehicleInput = {
  name: 'Daily',
  make: 'Honda',
  model: 'City',
  year: 2019,
  registration: 'TEST 123',
  fuelType: 'petrol',
  odometer: 42000,
  odometerUnit: 'km',
}

beforeEach(() => Promise.all(db.tables.map((table) => table.clear())))

test('saves every field and stamps the record', async () => {
  const id = await addVehicle(input)
  const saved = await db.vehicles.get(id)

  expect(saved).toMatchObject(input)
  expect(saved?.createdAt).toBe(saved?.updatedAt)
})

test('gives vehicles with identical details separate records', async () => {
  expect(await addVehicle(input)).not.toBe(await addVehicle(input))
  expect(await listVehicles()).toHaveLength(2)
})

test('lists vehicles by name, ignoring case', async () => {
  for (const name of ['Weekend', 'city car', 'Bike']) await addVehicle({ ...input, name })
  expect((await listVehicles()).map((vehicle) => vehicle.name)).toEqual([
    'Bike',
    'city car',
    'Weekend',
  ])
})

test('updates details and can clear optional ones', async () => {
  const id = await addVehicle(input)
  const before = await getVehicle(id)
  await updateVehicle(id, { ...input, name: 'Old faithful', year: null, odometer: 41000 })

  expect(await getVehicle(id)).toMatchObject({
    name: 'Old faithful',
    year: null,
    odometer: 41000,
    createdAt: before?.createdAt,
  })
})

test('refuses to update a vehicle that was deleted', async () => {
  await expect(updateVehicle('missing', input)).rejects.toThrow('no longer exists')
  expect(await listVehicles()).toEqual([])
})

/** One record in every table that can belong to a vehicle. */
async function addRecordsFor(vehicleId: string) {
  const at = '2025-01-01T00:00:00.000Z'
  const result = { condition: 'good', note: '' } as const
  await db.inspections.add({
    id: `check-${vehicleId}`,
    vehicleId,
    date: '2025-01-01',
    odometer: 1,
    notes: '',
    results: {
      engine: result,
      cooling: result,
      battery: result,
      tyres: result,
      brakes: result,
      lights: result,
      fluids: result,
    },
    createdAt: at,
    updatedAt: at,
  })
  await db.issues.add({
    id: `issue-${vehicleId}`,
    vehicleId,
    title: 'Squeal',
    description: '',
    systems: ['brakes'],
    severity: 'low',
    status: 'open',
    reportedOn: '2025-01-01',
    resolvedOn: null,
    createdAt: at,
    updatedAt: at,
  })
  await db.issueUpdates.add({
    id: `update-${vehicleId}`,
    issueId: `issue-${vehicleId}`,
    vehicleId,
    createdAt: at,
    note: '',
    fromStatus: null,
    toStatus: 'open',
  })
  await db.attachments.add({
    id: `file-${vehicleId}`,
    vehicleId,
    ownerType: 'issue',
    ownerId: `issue-${vehicleId}`,
    name: 'photo.jpg',
    mimeType: 'image/jpeg',
    size: 1,
    caption: '',
    thumbnail: null,
    createdAt: at,
  })
  await db.reminders.add({
    id: `reminder-${vehicleId}`,
    vehicleId,
    title: 'Service',
    dueOn: '2025-06-01',
    dueOdometer: null,
    repeatMonths: null,
    repeatDistance: null,
    doneOn: null,
    createdAt: at,
    updatedAt: at,
  })
  await db.attachmentData.add({ id: `file-${vehicleId}`, blob: new Blob(['x']) })
}

test('deleting a vehicle removes all its records and no one else\'s', async () => {
  const gone = await addVehicle(input)
  const kept = await addVehicle({ ...input, name: 'Kept' })
  await addRecordsFor(gone)
  await addRecordsFor(kept)

  await deleteVehicle(gone)

  expect(await db.vehicles.toCollection().primaryKeys()).toEqual([kept])
  expect(await db.inspections.toCollection().primaryKeys()).toEqual([`check-${kept}`])
  expect(await db.issues.toCollection().primaryKeys()).toEqual([`issue-${kept}`])
  expect(await db.reminders.toCollection().primaryKeys()).toEqual([`reminder-${kept}`])
  expect(await db.issueUpdates.toCollection().primaryKeys()).toEqual([`update-${kept}`])
  expect(await db.attachments.toCollection().primaryKeys()).toEqual([`file-${kept}`])
  expect(await db.attachmentData.toCollection().primaryKeys()).toEqual([`file-${kept}`])
})

test('selects the first vehicle, and keeps it selected when more are added', async () => {
  expect(await getSelectedVehicle()).toBeNull()
  const first = await addVehicle({ ...input, name: 'Zed' })
  await addVehicle({ ...input, name: 'Alpha' })
  expect((await getSelectedVehicle())?.id).toBe(first)
})

test('keeps the shown vehicle for data saved before selection existed', async () => {
  const shown = await addVehicle({ ...input, name: 'Beta' })
  await db.settings.clear()
  await addVehicle({ ...input, name: 'Alpha' })
  expect((await getSelectedVehicle())?.id).toBe(shown)
})

test('deleting vehicles moves the selection only when it has to', async () => {
  const a = await addVehicle({ ...input, name: 'A' })
  const b = await addVehicle({ ...input, name: 'B' })
  const c = await addVehicle({ ...input, name: 'C' })
  await selectVehicle(c)

  await deleteVehicle(a)
  expect((await getSelectedVehicle())?.id).toBe(c)
  await deleteVehicle(c)
  expect((await getSelectedVehicle())?.id).toBe(b)
  await deleteVehicle(b)
  expect(await getSelectedVehicle()).toBeNull()
  expect(await db.settings.count()).toBe(0)
})
