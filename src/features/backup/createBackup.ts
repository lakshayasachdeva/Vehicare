import { strToU8, Zip, ZipDeflate, ZipPassThrough } from 'fflate'
import { db } from '../../db/db'
import { type BackupFile, contentsPath, FORMAT_VERSION, thumbnailPath } from './format'

/** Packs everything in the database into one zip file. */
export async function createBackup(): Promise<Blob> {
  const now = new Date().toISOString()
  // One transaction, so a change made meanwhile cannot leave the backup half old, half new.
  // The blobs read here are only references; their contents are loaded one by one below.
  const { file, thumbnails, contents } = await db.transaction('r', db.tables, async () => {
    const attachments = await db.attachments.toArray()
    const selected = await db.settings.get('selectedVehicleId')
    const file: BackupFile = {
      app: 'automotivepulse',
      formatVersion: FORMAT_VERSION,
      schemaVersion: db.verno,
      createdAt: now,
      data: {
        vehicles: await db.vehicles.toArray(),
        inspections: await db.inspections.toArray(),
        issues: await db.issues.toArray(),
        issueUpdates: await db.issueUpdates.toArray(),
        reminders: await db.reminders.toArray(),
        attachments: attachments.map(({ thumbnail, ...record }) => ({
          ...record,
          hasThumbnail: thumbnail !== null,
        })),
        selectedVehicleId: selected?.value ?? null,
      },
    }
    return { file, thumbnails: attachments, contents: await db.attachmentData.toArray() }
  })

  const parts: Blob[] = []
  let failure: Error | null = null
  const zip = new Zip((error, chunk) => {
    if (error) failure = error
    else parts.push(new Blob([chunk]))
  })

  const json = new ZipDeflate('data.json')
  zip.add(json)
  json.push(strToU8(JSON.stringify(file)), true)

  // Photos and PDFs are already compressed, so they are stored as they are.
  const store = async (path: string, blob: Blob) => {
    const entry = new ZipPassThrough(path)
    zip.add(entry)
    entry.push(new Uint8Array(await blob.arrayBuffer()), true)
  }
  for (const { id, thumbnail } of thumbnails) {
    if (thumbnail) await store(thumbnailPath(id), thumbnail)
  }
  for (const { id, blob } of contents) await store(contentsPath(id), blob)
  zip.end()

  if (failure) throw failure
  return new Blob(parts, { type: 'application/zip' })
}

export async function recordBackup(): Promise<void> {
  await db.settings.put({ key: 'lastBackupAt', value: new Date().toISOString() })
}
