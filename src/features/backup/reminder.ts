import { db } from '../../db/db'
import type { Timestamp } from '../../db/types'

const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000

/** Due 30 days after the last backup or, without one, after the first vehicle was added. */
export function isBackupDue(
  lastBackupAt: Timestamp | null,
  firstVehicleAt: Timestamp | null,
  now: Date,
): boolean {
  const since = lastBackupAt ?? firstVehicleAt
  return since !== null && now.getTime() - Date.parse(since) > THIRTY_DAYS
}

export async function getLastBackup(): Promise<Timestamp | null> {
  return (await db.settings.get('lastBackupAt'))?.value ?? null
}

export async function shouldRemind(): Promise<boolean> {
  const added = (await db.vehicles.toArray()).map((vehicle) => vehicle.createdAt).sort()
  return isBackupDue(await getLastBackup(), added[0] ?? null, new Date())
}
