import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { db } from '../../db/db'
import type { Condition, Inspection } from '../../db/types'
import { addVehicle, getVehicle } from '../vehicles/vehicles'
import {
  addCheck,
  type CheckInput,
  countConditions,
  deleteCheck,
  getCheck,
  listChecks,
  updateCheck,
} from './checks'

const result = (condition: Condition) => ({ condition, note: '' })

const results: Inspection['results'] = {
  engine: result('good'),
  cooling: result('good'),
  battery: result('needs-attention'),
  tyres: result('good'),
  brakes: { condition: 'critical', note: 'Grinding' },
  lights: result('not-checked'),
  fluids: result('not-checked'),
}

const input: CheckInput = { date: '2025-01-05', odometer: 42000, notes: 'Cold start', results }

let vehicleId: string
beforeEach(async () => {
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

test('saves every field of a check', async () => {
  const id = await addCheck(vehicleId, input)
  expect(await db.inspections.get(id)).toMatchObject({ ...input, vehicleId })
})

test.each([
  ['raises', 43000, 43000],
  ['never lowers', 41000, 42000],
])('%s the vehicle odometer', async (_, reading, expected) => {
  const id = await addCheck(vehicleId, { ...input, odometer: reading })
  expect((await getVehicle(vehicleId))?.odometer).toBe(expected)
  expect((await db.inspections.get(id))?.odometer).toBe(reading)
})

test('saves nothing for a vehicle that was deleted', async () => {
  await expect(addCheck('missing', input)).rejects.toThrow('no longer exists')
  expect(await db.inspections.count()).toBe(0)
})

test('lists only this vehicle\'s checks, newest first', async () => {
  await addCheck(vehicleId, { ...input, date: '2025-01-05' })
  await addCheck(vehicleId, { ...input, date: '2025-03-01' })
  await addCheck(vehicleId, { ...input, date: '2024-12-31' })
  const [other] = await db.inspections.toArray()
  await db.inspections.add({ ...other!, id: 'other', vehicleId: 'other-car' })

  const dates = (await listChecks(vehicleId)).map((check) => check.date)
  expect(dates).toEqual(['2025-03-01', '2025-01-05', '2024-12-31'])
})

test('counts conditions worst first and skips empty ones', () => {
  expect(countConditions(results)).toEqual([
    { condition: 'critical', count: 1 },
    { condition: 'needs-attention', count: 1 },
    { condition: 'good', count: 3 },
    { condition: 'not-checked', count: 2 },
  ])
  const allGood = Object.fromEntries(
    Object.keys(results).map((system) => [system, result('good')]),
  ) as Inspection['results']
  expect(countConditions(allGood)).toEqual([{ condition: 'good', count: 7 }])
})

test('updates a check and raises the odometer, but never lowers it', async () => {
  const id = await addCheck(vehicleId, input)
  const changed: CheckInput = {
    date: '2025-01-06',
    odometer: 42500,
    notes: '',
    results: { ...results, brakes: result('good') },
  }

  await updateCheck(id, changed)
  expect(await getCheck(id)).toMatchObject({ check: changed, vehicle: { odometer: 42500 } })

  await updateCheck(id, { ...changed, odometer: 100 })
  expect(await getCheck(id)).toMatchObject({
    check: { odometer: 100 },
    vehicle: { odometer: 42500 },
  })
})

test('refuses to update a check that was deleted', async () => {
  await expect(updateCheck('missing', input)).rejects.toThrow('no longer exists')
  expect(await db.inspections.count()).toBe(0)
  expect(await getCheck('missing')).toBeNull()
})

test('deleting a check removes its attachments and nothing else', async () => {
  const gone = await addCheck(vehicleId, input)
  const kept = await addCheck(vehicleId, input)
  const files = [
    ['gone-file', 'inspection', gone],
    ['kept-file', 'inspection', kept],
    // Same owner id, different kind of owner.
    ['issue-file', 'issue', gone],
  ] as const
  for (const [id, ownerType, ownerId] of files) {
    await db.attachments.add({
      id,
      vehicleId,
      ownerType,
      ownerId,
      name: 'photo.jpg',
      mimeType: 'image/jpeg',
      size: 1,
      caption: '',
      thumbnail: null,
      createdAt: '2025-01-05T00:00:00.000Z',
    })
    await db.attachmentData.add({ id, blob: new Blob(['x']) })
  }

  await deleteCheck(gone)

  expect((await listChecks(vehicleId)).map((check) => check.id)).toEqual([kept])
  const left = ['issue-file', 'kept-file']
  expect(await db.attachments.toCollection().primaryKeys()).toEqual(left)
  expect(await db.attachmentData.toCollection().primaryKeys()).toEqual(left)
})
