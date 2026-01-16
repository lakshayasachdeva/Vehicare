import { Link } from 'react-router'
import { Icon } from '../../components/Icon'
import type { Vehicle } from '../../db/types'
import { summariseResults } from '../checks/checks'
import { describeUpdate, SEVERITY_LABELS, STATUS_LABELS } from '../issues/issues'
import { severityText, statusText } from '../issues/styles'
import type { HistoryEntry } from './history'

/** One thing that happened to a vehicle, linking to its full record. */
export function HistoryEntryLink({ entry, vehicle }: { entry: HistoryEntry; vehicle: Vehicle }) {
  const isCheck = entry.kind === 'check'
  return (
    <Link
      to={isCheck ? `/checks/${entry.check.id}` : `/issues/${entry.issue.id}`}
      className="flex gap-4 px-5 py-4 hover:bg-canvas"
    >
      <span className="text-muted">
        <Icon name={isCheck ? 'checks' : 'issues'} />
      </span>
      <div className="min-w-0 flex-1">
        <Details entry={entry} vehicle={vehicle} />
      </div>
    </Link>
  )
}

function Details({ entry, vehicle }: { entry: HistoryEntry; vehicle: Vehicle }) {
  if (entry.kind === 'check') {
    const { check } = entry
    return (
      <>
        <h3 className="font-medium">Health check</h3>
        <p className="text-sm text-muted">{summariseResults(check.results)}</p>
        <p className="text-sm text-muted tabular-nums">
          {check.odometer.toLocaleString()} {vehicle.odometerUnit}
        </p>
      </>
    )
  }

  const { issue } = entry
  if (entry.kind === 'issue-reported') {
    return (
      <>
        <h3 className="font-medium">Issue reported</h3>
        <p className="break-words">{issue.title}</p>
        <p className="text-sm text-muted">
          <span className={severityText[issue.severity]}>{SEVERITY_LABELS[issue.severity]}</span>
          {' · Now '}
          <span className={statusText[issue.status]}>
            {STATUS_LABELS[issue.status].toLowerCase()}
          </span>
        </p>
      </>
    )
  }

  return (
    <>
      <h3 className="font-medium">{describeUpdate(entry.update)}</h3>
      <p className="break-words">{issue.title}</p>
      {entry.update.note && (
        <p className="text-sm break-words whitespace-pre-line text-muted">{entry.update.note}</p>
      )}
    </>
  )
}
