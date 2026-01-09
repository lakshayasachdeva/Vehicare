import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router'
import { Page } from '../../components/Page'
import { NoVehicles } from '../vehicles/NoVehicles'
import { getSelectedVehicle } from '../vehicles/vehicles'
import { IssueForm } from './IssueForm'
import { type IssueInput, reportIssue } from './issues'

export function NewIssuePage() {
  const navigate = useNavigate()
  const vehicle = useLiveQuery(getSelectedVehicle)

  async function save(vehicleId: string, input: IssueInput) {
    await reportIssue(vehicleId, input)
    // Replace the form, so Back does not return to it and invite a duplicate.
    await navigate('/issues', { replace: true })
  }

  return (
    <Page title="Report an issue">
      {vehicle === null && <NoVehicles />}
      {vehicle && (
        // The key starts a fresh form when the vehicle is switched, so an issue
        // is never saved against a vehicle it was not written for.
        <IssueForm
          key={vehicle.id}
          cancelTo="/issues"
          onSave={(input) => save(vehicle.id, input)}
        />
      )}
    </Page>
  )
}
