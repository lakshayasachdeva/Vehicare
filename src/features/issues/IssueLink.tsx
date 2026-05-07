import { Link } from 'react-router'
import { Icon } from '../../components/Icon'
import type { Issue } from '../../db/types'
import { formatDate } from '../../lib/dates'
import { formatSystems, SEVERITY_LABELS, STATUS_LABELS } from './issues'
import { severityText, statusText } from './styles'

/** An issue's main details, linking to the full record. */
export function IssueLink({ issue }: { issue: Issue }) {
  return (
    <Link
      to={`/issues/${issue.id}`}
      className="flex gap-3 py-4 pr-3 pl-5 hover:bg-canvas active:bg-canvas"
    >
      <div className="mr-auto min-w-0">
        <p className="font-medium break-words">{issue.title}</p>
        <p className="text-sm text-muted">{formatSystems(issue.systems)}</p>
        <p className="text-sm text-muted">{formatDate(issue.reportedOn)}</p>
      </div>
      <div className="shrink-0 text-right text-sm">
        <p className={statusText[issue.status]}>{STATUS_LABELS[issue.status]}</p>
        <p className={severityText[issue.severity]}>{SEVERITY_LABELS[issue.severity]}</p>
      </div>
      <span className="self-center text-muted">
        <Icon name="chevron" />
      </span>
    </Link>
  )
}
