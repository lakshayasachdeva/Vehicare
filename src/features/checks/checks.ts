import { Dexie } from 'dexie'
import { db } from '../../db/db'
import {
  type Condition,
  type Inspection,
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
    const vehicle = await db.vehicles.get(vehicleId)
    if (!vehicle) throw new Error('This vehicle no longer exists')
    await db.inspections.add({ ...input, id, vehicleId, createdAt: now, updatedAt: now })
    if (input.odometer > vehicle.odometer) {
      await db.vehicles.update(vehicleId, { odometer: input.odometer, updatedAt: now })
    }
  })
  return id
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
