import 'fake-indexeddb/auto'
import { beforeEach, expect, test } from 'vitest'
import { db } from '../../db/db'
import { addVehicle, listVehicles, type VehicleInput } from './vehicles'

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

beforeEach(() => db.vehicles.clear())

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
