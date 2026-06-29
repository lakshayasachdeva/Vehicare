import { useLiveQuery } from 'dexie-react-hooks'
import { useMatch, useNavigate } from 'react-router'
import { getSelectedVehicle, listVehicles, selectVehicle } from './vehicles'

export function VehicleSwitcher() {
  const navigate = useNavigate()
  const openVehicleId = useMatch('/vehicles/:vehicleId')?.params.vehicleId
  const openCheckId = useMatch('/checks/:checkId/*')?.params.checkId
  const openIssueId = useMatch('/issues/:issueId/*')?.params.issueId
  const openReminderId = useMatch('/reminders/:reminderId')?.params.reminderId
  const data = useLiveQuery(async () => ({
    vehicles: await listVehicles(),
    selected: await getSelectedVehicle(),
  }))

  if (!data?.selected) return null

  async function change(id: string) {
    await selectVehicle(id)
    // On a profile, follow the switch so the page and the header agree.
    if (openVehicleId && openVehicleId !== 'new') await navigate(`/vehicles/${id}`)
    // Saved records belong to one vehicle, so go to the new vehicle's list.
    if (openCheckId && openCheckId !== 'new') await navigate('/checks')
    if (openIssueId && openIssueId !== 'new') await navigate('/issues')
    if (openReminderId && openReminderId !== 'new') await navigate('/reminders')
  }

  return (
    <select
      aria-label="Selected vehicle"
      value={data.selected.id}
      onChange={(event) => void change(event.target.value)}
      className="min-h-11 min-w-0 truncate rounded-lg border border-line bg-canvas px-3 text-base font-medium max-sm:mr-auto max-sm:max-w-full sm:max-w-56"
    >
      {data.vehicles.map((vehicle) => (
        <option key={vehicle.id} value={vehicle.id}>
          {vehicle.name}
        </option>
      ))}
    </select>
  )
}
