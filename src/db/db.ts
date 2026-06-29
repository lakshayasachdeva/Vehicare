import { Dexie, type Table } from 'dexie'
import type {
  Attachment,
  AttachmentData,
  Inspection,
  Issue,
  IssueUpdate,
  Reminder,
  Setting,
  Vehicle,
} from './types'

export class AppDatabase extends Dexie {
  vehicles!: Table<Vehicle, string>
  inspections!: Table<Inspection, string>
  issues!: Table<Issue, string>
  issueUpdates!: Table<IssueUpdate, string>
  attachments!: Table<Attachment, string>
  attachmentData!: Table<AttachmentData, string>
  reminders!: Table<Reminder, string>
  settings!: Table<Setting, Setting['key']>

  // The app's first name. Renaming the database would leave everyone's records behind.
  constructor(name = 'automotivepulse') {
    super(name)

    // Never edit a released version. Add this.version(n + 1) with an upgrade()
    // and test it against data written by the previous version.
    this.version(1).stores({
      vehicles: 'id, name',
      inspections: 'id, vehicleId, [vehicleId+date]',
      issues: 'id, vehicleId, [vehicleId+status], [vehicleId+reportedOn]',
      issueUpdates: 'id, issueId, [vehicleId+createdAt]',
      attachments: 'id, vehicleId, [ownerType+ownerId]',
      attachmentData: 'id',
      settings: 'key',
    })

    // Adds captions. The indexes are unchanged, so only existing records need updating.
    this.version(2).upgrade((transaction) =>
      transaction
        .table<Attachment>('attachments')
        .toCollection()
        .modify({ caption: '' }),
    )

    // Adds reminders. Existing tables carry over as they are.
    this.version(3).stores({ reminders: 'id, vehicleId' })
  }
}

export const db = new AppDatabase()
