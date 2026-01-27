import { db } from '../../db/db'
import type { Attachment } from '../../db/types'

/** The vehicle, check or issue that an attachment belongs to. */
export type AttachmentOwner = Pick<Attachment, 'vehicleId' | 'ownerType' | 'ownerId'>

const ownerTables = {
  vehicle: db.vehicles,
  inspection: db.inspections,
  issue: db.issues,
}

/** A photo or PDF that has been checked and is ready to store. */
export interface PreparedFile {
  name: string
  blob: Blob
  thumbnail: Blob | null
}

const describeFile = ({ name, blob, thumbnail }: PreparedFile) => ({
  name,
  mimeType: blob.type,
  size: blob.size,
  thumbnail,
})

export async function addAttachment(
  owner: AttachmentOwner,
  file: PreparedFile,
): Promise<string> {
  const id = crypto.randomUUID()
  const ownerTable = ownerTables[owner.ownerType]
  await db.transaction('rw', ownerTable, db.attachments, db.attachmentData, async () => {
    if (!(await ownerTable.get(owner.ownerId))) throw new Error('This record no longer exists')
    await db.attachments.add({
      ...owner,
      id,
      ...describeFile(file),
      caption: '',
      createdAt: new Date().toISOString(),
    })
    await db.attachmentData.add({ id, blob: file.blob })
  })
  return id
}

/** Swaps the contents, keeping the caption and the place in the list. */
export async function replaceAttachment(id: string, file: PreparedFile): Promise<void> {
  await db.transaction('rw', db.attachments, db.attachmentData, async () => {
    if (!(await db.attachments.get(id))) throw new Error('This attachment no longer exists')
    await db.attachments.update(id, describeFile(file))
    await db.attachmentData.put({ id, blob: file.blob })
  })
}

export async function setCaption(id: string, caption: string): Promise<void> {
  await db.transaction('rw', db.attachments, async () => {
    if (!(await db.attachments.get(id))) throw new Error('This attachment no longer exists')
    await db.attachments.update(id, { caption })
  })
}

/** A record's attachments, oldest first, without their full contents. */
export async function listAttachments(
  ownerType: Attachment['ownerType'],
  ownerId: string,
): Promise<Attachment[]> {
  const attachments = await db.attachments.where({ ownerType, ownerId }).toArray()
  return attachments.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export async function getAttachmentBlob(id: string): Promise<Blob | null> {
  return (await db.attachmentData.get(id))?.blob ?? null
}

export async function deleteAttachment(id: string): Promise<void> {
  await db.transaction('rw', db.attachments, db.attachmentData, async () => {
    await db.attachmentData.delete(id)
    await db.attachments.delete(id)
  })
}

export function isPdf(attachment: Attachment): boolean {
  return attachment.mimeType === 'application/pdf'
}
