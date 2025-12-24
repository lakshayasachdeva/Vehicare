import { Link } from 'react-router'
import { primaryButton } from '../../components/buttons'
import { EmptyState } from '../../components/EmptyState'
import { Page } from '../../components/Page'

export function CheckNotFound() {
  return (
    <Page title="Check not found">
      <EmptyState
        title="This check is not on this device"
        text="It may have been deleted, or recorded in a different browser."
        action={
          <Link to="/checks" className={primaryButton}>
            See health checks
          </Link>
        }
      />
    </Page>
  )
}
