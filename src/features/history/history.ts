import { Dexie } from 'dexie'
import { db } from '../../db/db'
import type { Inspection, Issue, IssueUpdate, LocalDate, Timestamp } from '../../db/types'
import { toLocalDate } from '../../lib/dates'
import { listChecks } from '../checks/checks'
import { listIssues } from '../issues/issues'

interface BaseEntry {
  id: string
  /** The day it happened, which can be earlier than the day it was recorded. */
  date: LocalDate
  recordedAt: Timestamp
}

export type HistoryEntry = BaseEntry &
  (
    | { kind: 'check'; check: Inspection }
    | { kind: 'issue-reported'; issue: Issue }
    | { kind: 'issue-updated'; issue: Issue; update: IssueUpdate }
  )

/** Everything recorded for a vehicle, newest first. Built from the records, never stored. */
export async function listHistory(vehicleId: string): Promise<HistoryEntry[]> {
  const checks = await listChecks(vehicleId)
  const issues = await listIssues(vehicleId)
  const updates = await db.issueUpdates
    .where('[vehicleId+createdAt]')
    .between([vehicleId, Dexie.minKey], [vehicleId, Dexie.maxKey])
    .toArray()
  const issuesById = new Map(issues.map((issue) => [issue.id, issue]))

  const entries: HistoryEntry[] = [
    ...checks.map((check) => ({
      kind: 'check' as const,
      id: check.id,
      date: check.date,
      recordedAt: check.createdAt,
      check,
    })),
    ...issues.map((issue) => ({
      kind: 'issue-reported' as const,
      id: issue.id,
      date: issue.reportedOn,
      recordedAt: issue.createdAt,
      issue,
    })),
    ...updates.flatMap((update) => {
      const issue = issuesById.get(update.issueId)
      // An issue's first update is the report itself, which is already listed above.
      if (!issue || update.fromStatus === null) return []
      return {
        kind: 'issue-updated' as const,
        id: update.id,
        date: toLocalDate(new Date(update.createdAt)),
        recordedAt: update.createdAt,
        issue,
        update,
      }
    }),
  ]
  return entries.sort(
    (a, b) => b.date.localeCompare(a.date) || b.recordedAt.localeCompare(a.recordedAt),
  )
}

/** Groups entries that are already in date order into days. */
export function groupByDay(
  entries: HistoryEntry[],
): { date: LocalDate; entries: HistoryEntry[] }[] {
  const days: { date: LocalDate; entries: HistoryEntry[] }[] = []
  for (const entry of entries) {
    const current = days.at(-1)
    if (current?.date === entry.date) current.entries.push(entry)
    else days.push({ date: entry.date, entries: [entry] })
  }
  return days
}
