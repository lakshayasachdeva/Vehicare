import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useParams } from 'react-router'
import { Page } from '../../components/Page'
import { VehicleForm } from './VehicleForm'
import { VehicleNotFound } from './VehicleNotFound'
import { getVehicle, updateVehicle, type VehicleInput } from './vehicles'

export function EditVehiclePage() {
  const { vehicleId = '' } = useParams()
  const navigate = useNavigate()
  const vehicle = useLiveQuery(() => getVehicle(vehicleId), [vehicleId])

  if (vehicle === undefined) return null
  if (vehicle === null) return <VehicleNotFound />

  const profile = `/vehicles/${vehicleId}`

  async function save(input: VehicleInput) {
    await updateVehicle(vehicleId, input)
    await navigate(profile, { replace: true })
  }

  return (
    <Page title="Edit vehicle">
      <VehicleForm key={vehicleId} vehicle={vehicle} cancelTo={profile} onSave={save} />
    </Page>
  )
}
