import { db } from '../../db/db'
import type { FuelType, Vehicle } from '../../db/types'

export type VehicleInput = Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>

export const FUEL_LABELS: Record<FuelType, string> = {
  petrol: 'Petrol',
  diesel: 'Diesel',
  cng: 'CNG',
  lpg: 'LPG',
  hybrid: 'Hybrid',
  electric: 'Electric',
  other: 'Other',
}

export async function addVehicle(input: VehicleInput): Promise<string> {
  const now = new Date().toISOString()
  return db.vehicles.add({
    ...input,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  })
}

/** All vehicles by name, ignoring case. */
export async function listVehicles(): Promise<Vehicle[]> {
  const vehicles = await db.vehicles.toArray()
  return vehicles.sort((a, b) => a.name.localeCompare(b.name))
}
