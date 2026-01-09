import type { IssueStatus, Severity } from '../../db/types'

export const severityText: Record<Severity, string> = {
  low: 'text-ink',
  moderate: 'font-medium text-warning',
  critical: 'font-medium text-danger',
}

export const statusText: Record<IssueStatus, string> = {
  open: 'font-medium text-ink',
  investigating: 'font-medium text-accent',
  resolved: 'font-medium text-good',
}
