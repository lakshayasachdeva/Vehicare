import { EmptyState } from '../../components/EmptyState'
import { Page } from '../../components/Page'

export function DashboardPage() {
  return (
    <Page title="Dashboard">
      <EmptyState
        title="No vehicle selected"
        text="Your vehicle's latest check, unresolved issues and recent activity will appear here."
      />
    </Page>
  )
}
