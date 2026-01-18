import { Dexie } from 'dexie'
import { db } from '../../db/db'
import type {
  Issue,
  IssueStatus,
  IssueSystem,
  IssueUpdate,
  Severity,
  Vehicle,
} from '../../db/types'
import { today } from '../../lib/dates'
import { SYSTEM_LABELS } from '../checks/checks'

export type IssueInput = Pick<
  Issue,
  'title' | 'description' | 'systems' | 'severity' | 'reportedOn'
>

export const ISSUE_SYSTEM_LABELS: Record<IssueSystem, string> = { ...SYSTEM_LABELS, other: 'Other' }

export const SEVERITY_LABELS: Record<Severity, string> = {
  low: 'Low',
  moderate: 'Moderate',
  critical: 'Critical',
}

export const STATUS_LABELS: Record<IssueStatus, string> = {
  open: 'Open',
  investigating: 'Investigating',
  resolved: 'Resolved',
}

/** Saves a new open issue together with the first entry in its history. */
export async function reportIssue(vehicleId: string, input: IssueInput): Promise<string> {
  const now = new Date().toISOString()
  const id = crypto.randomUUID()
  await db.transaction('rw', db.vehicles, db.issues, db.issueUpdates, async () => {
    if (!(await db.vehicles.get(vehicleId))) throw new Error('This vehicle no longer exists')
    await db.issues.add({
      ...input,
      id,
      vehicleId,
      status: 'open',
      resolvedOn: null,
      createdAt: now,
      updatedAt: now,
    })
    await db.issueUpdates.add({
      id: crypto.randomUUID(),
      issueId: id,
      vehicleId,
      createdAt: now,
      note: '',
      fromStatus: null,
      toStatus: 'open',
    })
  })
  return id
}

/** Corrects an issue's details. Its status only changes through addIssueUpdate. */
export async function editIssue(id: string, input: IssueInput): Promise<void> {
  const updated = await db.issues.update(id, { ...input, updatedAt: new Date().toISOString() })
  if (!updated) throw new Error('This issue no longer exists')
}

/** Adds a note, a status change or both to an issue's history. */
export async function addIssueUpdate(
  issueId: string,
  { status, note }: { status: IssueStatus; note: string },
): Promise<void> {
  const now = new Date().toISOString()
  await db.transaction('rw', db.issues, db.issueUpdates, async () => {
    const issue = await db.issues.get(issueId)
    if (!issue) throw new Error('This issue no longer exists')
    if (status === issue.status && !note) throw new Error('There is nothing to save')

    await db.issueUpdates.add({
      id: crypto.randomUUID(),
      issueId,
      vehicleId: issue.vehicleId,
      createdAt: now,
      note,
      fromStatus: issue.status,
      toStatus: status,
    })
    await db.issues.update(issueId, {
      status,
      // A note on a resolved issue keeps the original date; reopening clears it.
      resolvedOn: status === 'resolved' ? (issue.resolvedOn ?? today()) : null,
      updatedAt: now,
    })
  })
}

/** Deletes an issue with its history and attachments, or nothing at all. */
export async function deleteIssue(id: string): Promise<void> {
  await db.transaction(
    'rw',
    db.issues,
    db.issueUpdates,
    db.attachments,
    db.attachmentData,
    async () => {
      const attachmentIds = await db.attachments
        .where({ ownerType: 'issue', ownerId: id })
        .primaryKeys()
      await db.attachmentData.bulkDelete(attachmentIds)
      await db.attachments.bulkDelete(attachmentIds)
      await db.issueUpdates.where({ issueId: id }).delete()
      await db.issues.delete(id)
    },
  )
}

/** An issue with its vehicle and its history, newest first, or null if there is none. */
export async function getIssue(
  id: string,
): Promise<{ issue: Issue; vehicle: Vehicle; updates: IssueUpdate[] } | null> {
  const issue = await db.issues.get(id)
  const vehicle = issue && (await db.vehicles.get(issue.vehicleId))
  if (!vehicle) return null
  const updates = await db.issueUpdates.where({ issueId: id }).toArray()
  updates.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return { issue, vehicle, updates }
}

/** A vehicle's issues, most recently reported first. */
export async function listIssues(vehicleId: string): Promise<Issue[]> {
  const issues = await db.issues
    .where('[vehicleId+reportedOn]')
    .between([vehicleId, Dexie.minKey], [vehicleId, Dexie.maxKey])
    .toArray()
  return issues.sort(
    (a, b) => b.reportedOn.localeCompare(a.reportedOn) || b.createdAt.localeCompare(a.createdAt),
  )
}

const severityOrder: Severity[] = ['critical', 'moderate', 'low']

/** Open and investigating issues, most severe first and otherwise in the order given. */
export function unresolvedIssues(issues: Issue[]): Issue[] {
  return issues
    .filter((issue) => issue.status !== 'resolved')
    .sort((a, b) => severityOrder.indexOf(a.severity) - severityOrder.indexOf(b.severity))
}

export function formatSystems(systems: IssueSystem[]): string {
  return systems.map((system) => ISSUE_SYSTEM_LABELS[system]).join(', ')
}

export function describeUpdate({ fromStatus, toStatus }: IssueUpdate): string {
  if (fromStatus === null) return 'Issue reported'
  if (fromStatus === toStatus) return 'Note added'
  return `${STATUS_LABELS[fromStatus]} → ${STATUS_LABELS[toStatus]}`
}
