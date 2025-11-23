import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { db } from '../../db/db'
import {
  addVehicle,
  deleteVehicle,
  getVehicle,
  listVehicles,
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
    thumbnail: null,
    createdAt: at,
  })
  await db.attachmentData.add({ id: `file-${vehicleId}`, blob: new Blob(['x']) })
}

test('deleting a vehicle removes all its records and no one else\'s', async () => {
  const gone = await addVehicle(input)
  const kept = await addVehicle({ ...input, name: 'Kept' })
  await addRecordsFor(gone)
  await addRecordsFor(kept)
  await db.settings.put({ key: 'selectedVehicleId', value: gone })

  await deleteVehicle(gone)

  expect(await db.vehicles.toCollection().primaryKeys()).toEqual([kept])
  expect(await db.inspections.toCollection().primaryKeys()).toEqual([`check-${kept}`])
  expect(await db.issues.toCollection().primaryKeys()).toEqual([`issue-${kept}`])
  expect(await db.issueUpdates.toCollection().primaryKeys()).toEqual([`update-${kept}`])
  expect(await db.attachments.toCollection().primaryKeys()).toEqual([`file-${kept}`])
  expect(await db.attachmentData.toCollection().primaryKeys()).toEqual([`file-${kept}`])
  expect(await db.settings.count()).toBe(0)
})
