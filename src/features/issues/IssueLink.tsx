import { Link } from 'react-router'
import type { Issue } from '../../db/types'
import { formatDate } from '../../lib/dates'
import { formatSystems, SEVERITY_LABELS, STATUS_LABELS } from './issues'
import { severityText, statusText } from './styles'

/** An issue's main details, linking to the full record. */
export function IssueLink({ issue }: { issue: Issue }) {
  return (
    <Link
      to={`/issues/${issue.id}`}
      className="flex justify-between gap-6 px-5 py-4 hover:bg-canvas"
    >
      <div className="min-w-0">
        <p className="font-medium break-words">{issue.title}</p>
        <p className="text-sm text-muted">{formatSystems(issue.systems)}</p>
        <p className="text-sm text-muted">{formatDate(issue.reportedOn)}</p>
      </div>
      <div className="shrink-0 text-right text-sm">
        <p className={statusText[issue.status]}>{STATUS_LABELS[issue.status]}</p>
        <p className={severityText[issue.severity]}>{SEVERITY_LABELS[issue.severity]}</p>
      </div>
    </Link>
  )
}
