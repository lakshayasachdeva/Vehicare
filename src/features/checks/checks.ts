import { Dexie } from 'dexie'
import { db } from '../../db/db'
import {
  type Condition,
  type Inspection,
  type Vehicle,
  VEHICLE_SYSTEMS,
  type VehicleSystem,
} from '../../db/types'

export type CheckInput = Pick<Inspection, 'date' | 'odometer' | 'notes' | 'results'>

export const SYSTEM_LABELS: Record<VehicleSystem, string> = {
  engine: 'Engine',
  cooling: 'Cooling',
  battery: 'Battery',
  tyres: 'Tyres',
  brakes: 'Brakes',
  lights: 'Lights',
  fluids: 'Fluids',
}

export const CONDITION_LABELS: Record<Condition, string> = {
  good: 'Good',
  'needs-attention': 'Needs attention',
  critical: 'Critical',
  'not-checked': 'Not checked',
}

/** Saves a check, and raises the vehicle's odometer if this reading is higher. */
export async function addCheck(vehicleId: string, input: CheckInput): Promise<string> {
  const now = new Date().toISOString()
  const id = crypto.randomUUID()
  await db.transaction('rw', db.inspections, db.vehicles, async () => {
    await raiseOdometer(vehicleId, input.odometer, now)
    await db.inspections.add({ ...input, id, vehicleId, createdAt: now, updatedAt: now })
  })
  return id
}

/** Changes a check. Like a new check, it can raise the vehicle's odometer but not lower it. */
export async function updateCheck(id: string, input: CheckInput): Promise<void> {
  const now = new Date().toISOString()
  await db.transaction('rw', db.inspections, db.vehicles, async () => {
    const check = await db.inspections.get(id)
    if (!check) throw new Error('This check no longer exists')
    await raiseOdometer(check.vehicleId, input.odometer, now)
    await db.inspections.update(id, { ...input, updatedAt: now })
  })
}

async function raiseOdometer(vehicleId: string, odometer: number, now: string): Promise<void> {
  const vehicle = await db.vehicles.get(vehicleId)
  if (!vehicle) throw new Error('This vehicle no longer exists')
  if (odometer > vehicle.odometer) {
    await db.vehicles.update(vehicleId, { odometer, updatedAt: now })
  }
}

/** Deletes a check and its attachments, or nothing at all. */
export async function deleteCheck(id: string): Promise<void> {
  await db.transaction('rw', db.inspections, db.attachments, db.attachmentData, async () => {
    const attachmentIds = await db.attachments
      .where({ ownerType: 'inspection', ownerId: id })
      .primaryKeys()
    await db.attachmentData.bulkDelete(attachmentIds)
    await db.attachments.bulkDelete(attachmentIds)
    await db.inspections.delete(id)
  })
}

/** A check with the vehicle it belongs to, or null if there is none with this id. */
export async function getCheck(
  id: string,
): Promise<{ check: Inspection; vehicle: Vehicle } | null> {
  const check = await db.inspections.get(id)
  const vehicle = check && (await db.vehicles.get(check.vehicleId))
  return vehicle ? { check, vehicle } : null
}

/** A vehicle's checks, newest first. */
export async function listChecks(vehicleId: string): Promise<Inspection[]> {
  const checks = await db.inspections
    .where('[vehicleId+date]')
    .between([vehicleId, Dexie.minKey], [vehicleId, Dexie.maxKey])
    .toArray()
  return checks.sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  )
}

/** How many systems are in each condition, worst first, leaving out empty groups. */
export function countConditions(
  results: Inspection['results'],
): { condition: Condition; count: number }[] {
  const order: Condition[] = ['critical', 'needs-attention', 'good', 'not-checked']
  return order
    .map((condition) => ({
      condition,
      count: VEHICLE_SYSTEMS.filter((system) => results[system].condition === condition).length,
    }))
    .filter(({ count }) => count > 0)
}

/** For example "1 critical · 6 good". */
export function summariseResults(results: Inspection['results']): string {
  return countConditions(results)
    .map(({ condition, count }) => `${count} ${CONDITION_LABELS[condition].toLowerCase()}`)
    .join(' · ')
}
