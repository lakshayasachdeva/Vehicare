import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import { Page } from '../../components/Page'
import { NoVehicles } from '../vehicles/NoVehicles'
import { getSelectedVehicle } from '../vehicles/vehicles'
import { ReminderForm } from './ReminderForm'
import { addReminder, type ReminderInput } from './reminders'

export function NewReminderPage() {
  const navigate = useNavigate()
  const vehicle = useLiveQuery(getSelectedVehicle)

  async function save(vehicleId: string, input: ReminderInput) {
    await addReminder(vehicleId, input)
    // Replace the form, so Back does not return to it and invite a duplicate.
    await navigate('/reminders', { replace: true })
  }

  return (
    <Page title="Add a reminder">
      {vehicle === null && <NoVehicles />}
      {vehicle && (
        // The key starts a fresh form when the vehicle is switched, so a reminder
        // is never saved against a vehicle it was not written for.
        <ReminderForm
          key={vehicle.id}
          vehicle={vehicle}
          onSave={(input) => save(vehicle.id, input)}
        />
      )}
    </Page>
  )
}
