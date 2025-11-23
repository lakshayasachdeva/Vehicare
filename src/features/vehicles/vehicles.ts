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

export async function updateVehicle(id: string, input: VehicleInput): Promise<void> {
  const updated = await db.vehicles.update(id, { ...input, updatedAt: new Date().toISOString() })
  if (!updated) throw new Error('This vehicle no longer exists')
}

/** Deletes a vehicle and every record that belongs to it, or nothing at all. */
export async function deleteVehicle(id: string): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    const attachmentIds = await db.attachments.where({ vehicleId: id }).primaryKeys()
    await db.attachmentData.bulkDelete(attachmentIds)
    await db.attachments.bulkDelete(attachmentIds)
    await db.issueUpdates.where({ vehicleId: id }).delete()
    await db.issues.where({ vehicleId: id }).delete()
    await db.inspections.where({ vehicleId: id }).delete()
    await db.settings.filter((s) => s.key === 'selectedVehicleId' && s.value === id).delete()
    await db.vehicles.delete(id)
  })
}

/** The vehicle, or null if there is none with this id. */
export async function getVehicle(id: string): Promise<Vehicle | null> {
  return (await db.vehicles.get(id)) ?? null
}

/** All vehicles by name, ignoring case. */
export async function listVehicles(): Promise<Vehicle[]> {
  const vehicles = await db.vehicles.toArray()
  return vehicles.sort((a, b) => a.name.localeCompare(b.name))
}

export function formatOdometer({ odometer, odometerUnit }: Vehicle): string {
  return `${odometer.toLocaleString()} ${odometerUnit}`
}
