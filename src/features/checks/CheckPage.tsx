import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { primaryButton, secondaryButton } from '../../components/buttons'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Page } from '../../components/Page'
import { VEHICLE_SYSTEMS } from '../../db/types'
import { formatDate } from '../../lib/dates'
import { AttachmentSection } from '../attachments/AttachmentSection'
import { CheckNotFound } from './CheckNotFound'
import { CONDITION_LABELS, deleteCheck, getCheck, SYSTEM_LABELS } from './checks'
import { conditionText } from './styles'

export function CheckPage() {
  const { checkId = '' } = useParams()
  const navigate = useNavigate()
  const data = useLiveQuery(() => getCheck(checkId), [checkId])
  const [confirming, setConfirming] = useState(false)

  if (data === undefined) return null
  if (data === null) return <CheckNotFound />

  const { check, vehicle } = data
  const date = formatDate(check.date)

  async function remove() {
    await deleteCheck(checkId)
    await navigate('/checks', { replace: true })
  }

  return (
    <Page title={`Check on ${date}`}>
      <p className="-mt-3 mb-5 break-words text-muted">
        {vehicle.name} · {check.odometer.toLocaleString()} {vehicle.odometerUnit}
      </p>
      <ul className="max-w-2xl divide-y divide-line rounded-xl border border-line bg-surface px-5">
        {VEHICLE_SYSTEMS.map((system) => {
          const { condition, note } = check.results[system]
          return (
            <li key={system} className="py-3.5">
              <div className="flex justify-between gap-6">
                <h2>{SYSTEM_LABELS[system]}</h2>
                <p className={conditionText[condition]}>{CONDITION_LABELS[condition]}</p>
              </div>
              {note && <p className="mt-1 text-sm break-words text-muted">{note}</p>}
            </li>
          )
        })}
      </ul>
      {check.notes && (
        <section className="mt-5 max-w-2xl rounded-xl border border-line bg-surface px-5 py-4">
          <h2 className="text-lg font-semibold">Overall notes</h2>
          <p className="mt-1 break-words whitespace-pre-line text-muted">{check.notes}</p>
        </section>
      )}
      <div className="mt-5">
        <AttachmentSection key={check.id} vehicleId={vehicle.id} ownerType="inspection" ownerId={check.id} />
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link to={`/checks/${check.id}/edit`} className={primaryButton}>
          Edit check
        </Link>
        <button
          type="button"
          className={`${secondaryButton} text-danger`}
          onClick={() => setConfirming(true)}
        >
          Delete check
        </button>
      </div>

      {confirming && (
        <ConfirmDialog
          title={`Delete the check on ${date}?`}
          text="Its results, notes, photos and files will be deleted. This cannot be undone."
          confirmLabel="Delete check"
          onConfirm={remove}
          onClose={() => setConfirming(false)}
        />
      )}
    </Page>
  )
}
