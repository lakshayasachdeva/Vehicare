import { strFromU8, type Unzipped, unzipSync } from 'fflate'
import { db } from '../../db/db'
import type { Attachment, AttachmentData } from '../../db/types'
import { type BackupFile, contentsPath, FORMAT_VERSION, thumbnailPath } from './format'
import { isBackupData, isTimestamp } from './validate'

/** A reason a file cannot be restored. The message is shown to the user. */
export class BackupProblem extends Error {}

/** A backup that has been checked completely and is ready to restore. */
export interface ReadyBackup {
  file: BackupFile
  attachments: Attachment[]
  contents: AttachmentData[]
}

/** Reads and checks a whole backup without touching the database. */
export async function readBackup(source: Blob): Promise<ReadyBackup> {
  let entries: Unzipped
  let file: BackupFile
  try {
    entries = unzipSync(new Uint8Array(await source.arrayBuffer()))
    file = JSON.parse(strFromU8(entries['data.json']!))
  } catch (error) {
    console.error(error)
    throw new BackupProblem('This is not a VehiCare backup, or it is damaged.')
  }

  if (file?.app !== 'automotivepulse') {
    throw new BackupProblem('This is not a VehiCare backup.')
  }
  if (file.formatVersion > FORMAT_VERSION || file.schemaVersion > db.verno) {
    throw new BackupProblem(
      'This backup was made by a newer version of the app. Update the app, then try again.',
    )
  }
  if (!isTimestamp(file.createdAt)) {
    throw new BackupProblem('This backup is damaged. Its date is missing or cannot be read.')
  }
  // Backups made before the app had reminders do not mention them.
  if (file.schemaVersion < 3) file = { ...file, data: { ...file.data, reminders: [] } }
  if (!isBackupData(file.data)) {
    throw new BackupProblem('This backup is damaged. Some of its records are incomplete.')
  }

  const attachments: Attachment[] = []
  const contents: AttachmentData[] = []
  for (const { hasThumbnail, ...record } of file.data.attachments) {
    const full = entries[contentsPath(record.id)]
    const thumbnail = entries[thumbnailPath(record.id)]
    if (full?.length !== record.size || (hasThumbnail && !thumbnail)) {
      throw new BackupProblem('This backup is damaged. Some of its photos or files are missing.')
    }
    contents.push({
      id: record.id,
      blob: new Blob([full as Uint8Array<ArrayBuffer>], { type: record.mimeType }),
    })
    attachments.push({
      ...record,
      thumbnail: thumbnail
        ? new Blob([thumbnail as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' })
        : null,
    })
  }
  return { file, attachments, contents }
}

/** Replaces everything in the database. If any part fails, the current data is kept. */
export async function restoreBackup({ file, attachments, contents }: ReadyBackup): Promise<void> {
  const { data } = file
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((table) => table.clear()))
    await db.vehicles.bulkAdd(data.vehicles)
    await db.inspections.bulkAdd(data.inspections)
    await db.issues.bulkAdd(data.issues)
    await db.issueUpdates.bulkAdd(data.issueUpdates)
    await db.reminders.bulkAdd(data.reminders)
    await db.attachments.bulkAdd(attachments)
    await db.attachmentData.bulkAdd(contents)
    if (data.selectedVehicleId) {
      await db.settings.put({ key: 'selectedVehicleId', value: data.selectedVehicleId })
    }
    // What is on the device now matches this backup, so it counts as backed up on that day.
    await db.settings.put({ key: 'lastBackupAt', value: file.createdAt })
  })
}
