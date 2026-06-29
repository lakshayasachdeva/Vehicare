import type { Attachment, Inspection, Issue, IssueUpdate, Reminder, Vehicle } from '../../db/types'

/** Raise this when the layout of the file changes, not when the database does. */
export const FORMAT_VERSION = 1

/** Photo and PDF contents are stored beside data.json, so the thumbnail is left out here. */
export type AttachmentRecord = Omit<Attachment, 'thumbnail'> & { hasThumbnail: boolean }

export interface BackupData {
  vehicles: Vehicle[]
  inspections: Inspection[]
  issues: Issue[]
  issueUpdates: IssueUpdate[]
  reminders: Reminder[]
  attachments: AttachmentRecord[]
  selectedVehicleId: string | null
}

/** The contents of data.json. */
export interface BackupFile {
  /** The app's first name, kept so that older backups can still be restored. */
  app: 'automotivepulse'
  formatVersion: number
  schemaVersion: number
  createdAt: string
  data: BackupData
}

export const contentsPath = (id: string) => `attachments/${id}`
export const thumbnailPath = (id: string) => `thumbnails/${id}`
