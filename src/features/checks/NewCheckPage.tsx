import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import { Page } from '../../components/Page'
import { NoVehicles } from '../vehicles/NoVehicles'
import { getSelectedVehicle } from '../vehicles/vehicles'
import { CheckForm } from './CheckForm'
import { addCheck, type CheckInput } from './checks'

export function NewCheckPage() {
  const navigate = useNavigate()
  const vehicle = useLiveQuery(getSelectedVehicle)

  async function save(vehicleId: string, input: CheckInput) {
    await addCheck(vehicleId, input)
    // Replace the form, so Back does not return to it and invite a duplicate.
    await navigate('/checks', { replace: true })
  }

  return (
    <Page title="New health check">
      {vehicle === null && <NoVehicles />}
      {vehicle && (
        // The key starts a fresh form when the vehicle is switched, so one
        // vehicle's odometer and results are never saved against another.
        <CheckForm
          key={vehicle.id}
          vehicle={vehicle}
          cancelTo="/checks"
          onSave={(input) => save(vehicle.id, input)}
        />
      )}
    </Page>
  )
}
