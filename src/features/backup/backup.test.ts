import 'fake-indexeddb/auto'
import { strFromU8, strToU8, type Unzipped, unzipSync, zipSync } from 'fflate'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { db } from '../../db/db'
import type { Inspection } from '../../db/types'
import { addAttachment, setCaption } from '../attachments/attachments'
import { addCheck } from '../checks/checks'
import { addIssueUpdate, reportIssue } from '../issues/issues'
import { addReminder } from '../reminders/reminders'
import { addVehicle, listVehicles } from '../vehicles/vehicles'
import { createBackup, recordBackup } from './createBackup'
import { getLastBackup, isBackupDue } from './reminder'
import { readBackup, restoreBackup } from './restoreBackup'

const good = { condition: 'good', note: '' } as const
const results: Inspection['results'] = {
  engine: good,
  cooling: good,
  battery: good,
  tyres: good,
  brakes: { condition: 'critical', note: 'Grinding' },
  lights: good,
  fluids: good,
}

async function fillDatabase() {
  const vehicleId = await addVehicle({
    name: 'Daily',
    make: 'Honda',
    model: 'City',
    year: null,
    registration: 'TEST 123',
    fuelType: 'petrol',
    odometer: 42000,
    odometerUnit: 'km',
  })
  const checkId = await addCheck(vehicleId, {
    date: '2025-01-05',
    odometer: 42100,
    notes: 'Ünïcode ✓',
    results,
  })
  const issueId = await reportIssue(vehicleId, {
    title: 'Squeal',
    description: '',
    systems: ['brakes', 'other'],
    severity: 'low',
    reportedOn: '2025-01-05',
  })
  await addIssueUpdate(issueId, { status: 'resolved', note: 'New pads' })
  await addReminder(vehicleId, {
    title: 'Service',
    dueOn: '2025-07-05',
    dueOdometer: 50000,
    repeatMonths: 6,
    repeatDistance: null,
  })
  const photoId = await addAttachment(
    { vehicleId, ownerType: 'inspection', ownerId: checkId },
    {
      name: 'pads.jpg',
      blob: new Blob([new Uint8Array([0, 255, 1, 254])], { type: 'image/jpeg' }),
      thumbnail: new Blob(['small'], { type: 'image/jpeg' }),
    },
  )
  await setCaption(photoId, 'Worn pads')
  await addAttachment(
    { vehicleId, ownerType: 'issue', ownerId: issueId },
    {
      name: 'invoice.pdf',
      blob: new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
      thumbnail: null,
    },
  )
}

const bytes = async (blob: Blob | null) =>
  blob && { type: blob.type, data: [...new Uint8Array(await blob.arrayBuffer())] }

/** Everything in the database, with file contents as plain numbers so they can be compared. */
async function snapshot() {
  return {
    vehicles: await db.vehicles.toArray(),
    inspections: await db.inspections.toArray(),
    issues: await db.issues.toArray(),
    issueUpdates: await db.issueUpdates.toArray(),
    reminders: await db.reminders.toArray(),
    attachments: await Promise.all(
      (await db.attachments.toArray()).map(async (entry) => ({
        ...entry,
        thumbnail: await bytes(entry.thumbnail),
      })),
    ),
    contents: await Promise.all(
      (await db.attachmentData.toArray()).map(async ({ id, blob }) => [id, await bytes(blob)]),
    ),
    selected: await db.settings.get('selectedVehicleId'),
  }
}

/** Rebuilds a backup after changing its files or its data.json. */
async function tamper(
  backup: Blob,
  change: (file: any, entries: Unzipped) => void,
): Promise<Blob> {
  const entries = unzipSync(new Uint8Array(await backup.arrayBuffer()))
  const file = JSON.parse(strFromU8(entries['data.json']!))
  change(file, entries)
  if (entries['data.json']) entries['data.json'] = strToU8(JSON.stringify(file))
  return new Blob([zipSync(entries) as Uint8Array<ArrayBuffer>])
}

beforeEach(async () => {
  await Promise.all(db.tables.map((table) => table.clear()))
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => vi.restoreAllMocks())

test('a restored backup matches the original exactly', async () => {
  await fillDatabase()
  const original = await snapshot()
  const backup = await createBackup()

  await Promise.all(db.tables.map((table) => table.clear()))
  await fillDatabase()
  await addVehicle({ ...original.vehicles[0]!, name: 'Added later' })
  await restoreBackup(await readBackup(backup))

  expect(await snapshot()).toEqual(original)
  expect(original.attachments).toHaveLength(2)
})

test('restores a backup made before the app had reminders', async () => {
  await fillDatabase()
  const original = await snapshot()
  const backup = await tamper(await createBackup(), (file) => {
    file.schemaVersion = 2
    delete file.data.reminders
  })
  await restoreBackup(await readBackup(backup))
  expect(await snapshot()).toEqual({ ...original, reminders: [] })
})

test('keeps the current data when a restore fails part-way', async () => {
  await fillDatabase()
  const backup = await readBackup(await createBackup())
  await addVehicle({ ...(await listVehicles())[0]!, name: 'Added later' })
  const before = await snapshot()

  // The last table to be written fails, after all the others have been replaced.
  vi.spyOn(db.attachmentData, 'bulkAdd').mockRejectedValue(new Error('disk full'))
  await expect(restoreBackup(backup)).rejects.toThrow('disk full')
  expect(await snapshot()).toEqual(before)
})

test.each<[string, (file: any, entries: Unzipped) => void, string]>([
  ['without data.json', (_, entries) => delete entries['data.json'], 'not a VehiCare'],
  ['from another app', (file) => (file.app = 'other'), 'not a VehiCare'],
  ['in a newer format', (file) => (file.formatVersion = 99), 'newer version'],
  ['from a newer database', (file) => (file.schemaVersion = 99), 'newer version'],
  ['without its date', (file) => delete file.createdAt, 'date is missing'],
  ['with an unreadable date', (file) => (file.createdAt = 'soon'), 'date is missing'],
  ['without its data', (file) => delete file.data, 'incomplete'],
  ['with a missing table', (file) => delete file.data.issues, 'incomplete'],
  ['with a missing field', (file) => delete file.data.vehicles[0].name, 'incomplete'],
  ['with an unknown fuel', (file) => (file.data.vehicles[0].fuelType = 'coal'), 'incomplete'],
  ['with a bad date', (file) => (file.data.inspections[0].date = 'soon'), 'incomplete'],
  ['with a missing result', (file) => delete file.data.inspections[0].results.tyres, 'incomplete'],
  ['with a repeated id', (file) => file.data.issues.push(file.data.issues[0]), 'incomplete'],
  ['with a stray check', (file) => (file.data.inspections[0].vehicleId = 'gone'), 'incomplete'],
  ['with a stray reminder', (file) => (file.data.reminders[0].vehicleId = 'gone'), 'incomplete'],
  ['with a stray photo', (file) => (file.data.attachments[0].ownerId = 'gone'), 'incomplete'],
  [
    'with a missing photo',
    (file, entries) => delete entries[`attachments/${file.data.attachments[0].id}`],
    'photos or files are missing',
  ],
  [
    'with a cut-off photo',
    (file, entries) => (entries[`attachments/${file.data.attachments[0].id}`] = new Uint8Array(1)),
    'photos or files are missing',
  ],
])('refuses a backup %s', async (_, change, message) => {
  await fillDatabase()
  await expect(readBackup(await tamper(await createBackup(), change))).rejects.toThrow(message)
})

test('refuses a file that is not a zip', async () => {
  await expect(readBackup(new Blob(['hello']))).rejects.toThrow('not a VehiCare')
  await expect(readBackup(new Blob([]))).rejects.toThrow('not a VehiCare')
})

test('remembers when the last backup was made', async () => {
  expect(await getLastBackup()).toBeNull()
  await recordBackup()
  expect(Date.parse((await getLastBackup())!)).toBeCloseTo(Date.now(), -4)
})

test.each([
  ['never, with no vehicles', null, null, false],
  ['never, with a new vehicle', null, '2025-03-20T00:00:00Z', false],
  ['never, with an old vehicle', null, '2025-01-01T00:00:00Z', true],
  ['recently', '2025-03-02T00:00:01Z', '2025-01-01T00:00:00Z', false],
  ['more than 30 days ago', '2025-03-01T00:00:00Z', '2025-01-01T00:00:00Z', true],
])('reminder when last backed up %s', (_, last, first, due) => {
  expect(isBackupDue(last, first, new Date('2025-04-01T00:00:00Z'))).toBe(due)
})
