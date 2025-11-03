import { EmptyState } from '../../components/EmptyState'
import { Page } from '../../components/Page'

export function IssuesPage() {
  return (
    <Page title="My issues">
      <EmptyState
        title="No issues recorded"
        text="Problems you notice, and what you did about them, will be listed here."
      />
    </Page>
  )
}
