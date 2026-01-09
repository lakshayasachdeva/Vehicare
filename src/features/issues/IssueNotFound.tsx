import { Link } from 'react-router'
import { primaryButton } from '../../components/buttons'
import { EmptyState } from '../../components/EmptyState'
import { Page } from '../../components/Page'

export function IssueNotFound() {
  return (
    <Page title="Issue not found">
      <EmptyState
        title="This issue is not on this device"
        text="It may have been deleted, or recorded in a different browser."
        action={
          <Link to="/issues" className={primaryButton}>
            See my issues
          </Link>
        }
      />
    </Page>
  )
}
