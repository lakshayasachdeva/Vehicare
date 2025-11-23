import { Link } from 'react-router'
import { primaryButton } from '../../components/buttons'
import { EmptyState } from '../../components/EmptyState'
import { Page } from '../../components/Page'

export function VehicleNotFound() {
  return (
    <Page title="Vehicle not found">
      <EmptyState
        title="This vehicle is not on this device"
        text="It may have been deleted, or added in a different browser."
        action={
          <Link to="/vehicles" className={primaryButton}>
            See my vehicles
          </Link>
        }
      />
    </Page>
  )
}
