import { useNavigate } from 'react-router'
import { Page } from '../../components/Page'
import { VehicleForm } from './VehicleForm'
import { addVehicle, type VehicleInput } from './vehicles'

export function NewVehiclePage() {
  const navigate = useNavigate()

  async function save(input: VehicleInput) {
    await addVehicle(input)
    // Ask the browser not to clear this data when space runs low. It may refuse,
    // and the vehicle is saved either way, so do not wait for the answer.
    navigator.storage?.persist?.().catch(console.error)
    // Replace the form, so Back does not return to it and invite a duplicate.
    await navigate('/vehicles', { replace: true })
  }

  return (
    <Page title="Add vehicle">
      <VehicleForm cancelTo="/vehicles" onSave={save} />
    </Page>
  )
}
