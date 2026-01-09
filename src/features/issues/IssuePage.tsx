import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { secondaryButton } from '../../components/buttons'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Page } from '../../components/Page'
import type { IssueUpdate } from '../../db/types'
import { formatDate, formatDateTime } from '../../lib/dates'
import { IssueNotFound } from './IssueNotFound'
import { IssueUpdateForm } from './IssueUpdateForm'
import {
  deleteIssue,
  formatSystems,
  getIssue,
  SEVERITY_LABELS,
  STATUS_LABELS,
} from './issues'
import { severityText, statusText } from './styles'

export function IssuePage() {
  const { issueId = '' } = useParams()
  const navigate = useNavigate()
  const data = useLiveQuery(() => getIssue(issueId), [issueId])
  const [confirming, setConfirming] = useState(false)

  if (data === undefined) return null
  if (data === null) return <IssueNotFound />

  const { issue, vehicle, updates } = data

  async function remove() {
    await deleteIssue(issueId)
    await navigate('/issues', { replace: true })
  }

  return (
    <Page title={issue.title}>
      <div className="grid max-w-2xl gap-5">
        <p className="-mt-3 break-words text-muted">
          {vehicle.name} · Noticed {formatDate(issue.reportedOn)}
        </p>

        <section className="rounded-xl border border-line bg-surface px-5">
          <h2 className="sr-only">Details</h2>
          <dl className="divide-y divide-line">
            <div className="flex justify-between gap-6 py-3.5">
              <dt className="text-muted">Status</dt>
              <dd className={statusText[issue.status]}>
                {STATUS_LABELS[issue.status]}
                {issue.resolvedOn && ` on ${formatDate(issue.resolvedOn)}`}
              </dd>
            </div>
            <div className="flex justify-between gap-6 py-3.5">
              <dt className="text-muted">Severity</dt>
              <dd className={severityText[issue.severity]}>{SEVERITY_LABELS[issue.severity]}</dd>
            </div>
            <div className="flex justify-between gap-6 py-3.5">
              <dt className="text-muted">Systems</dt>
              <dd className="text-right">{formatSystems(issue.systems)}</dd>
            </div>
            {issue.description && (
              <div className="py-3.5">
                <dt className="text-muted">Description</dt>
                <dd className="mt-1 break-words whitespace-pre-line">{issue.description}</dd>
              </div>
            )}
          </dl>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link to={`/issues/${issue.id}/edit`} className={secondaryButton}>
            Edit issue
          </Link>
          <button
            type="button"
            className={`${secondaryButton} text-danger`}
            onClick={() => setConfirming(true)}
          >
            Delete issue
          </button>
        </div>

        <IssueUpdateForm key={updates.length} issue={issue} />

        <section>
          <h2 className="mb-3 font-medium">Update history</h2>
          <ol className="divide-y divide-line rounded-xl border border-line bg-surface px-5">
            {updates.map((update) => (
              <li key={update.id} className="py-3.5">
                <p className="font-medium">{describeUpdate(update)}</p>
                {update.note && (
                  <p className="mt-0.5 break-words whitespace-pre-line">{update.note}</p>
                )}
                <p className="mt-0.5 text-sm text-muted">{formatDateTime(update.createdAt)}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {confirming && (
        <ConfirmDialog
          title={`Delete “${issue.title}”?`}
          text="Its update history and photos will be deleted too. This cannot be undone."
          confirmLabel="Delete issue"
          onConfirm={remove}
          onClose={() => setConfirming(false)}
        />
      )}
    </Page>
  )
}

function describeUpdate({ fromStatus, toStatus }: IssueUpdate): string {
  if (fromStatus === null) return 'Issue reported'
  if (fromStatus === toStatus) return 'Note added'
  return `${STATUS_LABELS[fromStatus]} → ${STATUS_LABELS[toStatus]}`
}
