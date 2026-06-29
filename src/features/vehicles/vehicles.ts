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

/** Adds a vehicle. The first one becomes selected; later ones leave the selection alone. */
export async function addVehicle(input: VehicleInput): Promise<string> {
  const now = new Date().toISOString()
  const id = crypto.randomUUID()
  await db.transaction('rw', db.vehicles, db.settings, async () => {
    const selected = await getSelectedVehicle()
    await db.vehicles.add({ ...input, id, createdAt: now, updatedAt: now })
    await selectVehicle(selected?.id ?? id)
  })
  return id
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
    await db.reminders.where({ vehicleId: id }).delete()
    const selected = await getSelectedVehicle()
    await db.vehicles.delete(id)
    if (selected?.id === id) {
      const [next] = await listVehicles()
      if (next) await selectVehicle(next.id)
      else await db.settings.delete('selectedVehicleId')
    }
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

export async function selectVehicle(id: string): Promise<void> {
  await db.settings.put({ key: 'selectedVehicleId', value: id })
}

/** The vehicle the app is showing, or null when there are none. */
export async function getSelectedVehicle(): Promise<Vehicle | null> {
  const setting = await db.settings.get('selectedVehicleId')
  const selected = setting && (await db.vehicles.get(setting.value))
  // Vehicles added before selection existed have no setting, so use the first by name.
  return selected ?? (await listVehicles())[0] ?? null
}

export function formatOdometer({ odometer, odometerUnit }: Vehicle): string {
  return `${odometer.toLocaleString()} ${odometerUnit}`
}
