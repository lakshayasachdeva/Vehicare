import { Link } from 'react-router'
import { primaryButton } from '../../components/buttons'
import { EmptyState } from '../../components/EmptyState'

export function NoVehicles() {
  return (
    <EmptyState
      title="No vehicles yet"
      text="Add a vehicle to start keeping its health journal."
      action={
        <Link to="/vehicles/new" className={primaryButton}>
          Add your first vehicle
        </Link>
      }
    />
  )
}
