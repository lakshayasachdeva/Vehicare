import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { primaryButton, secondaryButton } from '../../components/buttons'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Page } from '../../components/Page'
import { AttachmentSection } from '../attachments/AttachmentSection'
import { VehicleNotFound } from './VehicleNotFound'
import { deleteVehicle, formatOdometer, FUEL_LABELS, getVehicle } from './vehicles'

export function VehiclePage() {
  const { vehicleId = '' } = useParams()
  const navigate = useNavigate()
  const vehicle = useLiveQuery(() => getVehicle(vehicleId), [vehicleId])
  const [confirming, setConfirming] = useState(false)

  if (vehicle === undefined) return null
  if (vehicle === null) return <VehicleNotFound />

  async function remove() {
    await deleteVehicle(vehicleId)
    await navigate('/vehicles', { replace: true })
  }

  const details = [
    ['Make', vehicle.make],
    ['Model', vehicle.model],
    ['Year', vehicle.year ?? 'Not added'],
    ['Registration', vehicle.registration || 'Not added'],
    ['Fuel type', FUEL_LABELS[vehicle.fuelType]],
    ['Odometer', formatOdometer(vehicle)],
  ]

  return (
    <Page title={vehicle.name}>
      <dl className="max-w-2xl divide-y divide-line rounded-xl border border-line bg-surface px-5">
        {details.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 py-3.5">
            <dt className="text-muted">{label}</dt>
            <dd className="min-w-0 text-right break-words tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5">
        <AttachmentSection
          key={vehicle.id}
          vehicleId={vehicle.id}
          ownerType="vehicle"
          ownerId={vehicle.id}
        />
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link to={`/vehicles/${vehicle.id}/edit`} className={primaryButton}>
          Edit vehicle
        </Link>
        <button
          type="button"
          className={`${secondaryButton} text-danger`}
          onClick={() => setConfirming(true)}
        >
          Delete vehicle
        </button>
      </div>

      {confirming && (
        <ConfirmDialog
          title={`Delete ${vehicle.name}?`}
          text="Its health checks, issues, reminders, history, photos and files will be deleted too. This cannot be undone."
          confirmLabel="Delete vehicle"
          onConfirm={remove}
          onClose={() => setConfirming(false)}
        />
      )}
    </Page>
  )
}
