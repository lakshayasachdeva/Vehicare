import { EmptyState } from '../../components/EmptyState'
import { Page } from '../../components/Page'

export function HistoryPage() {
  return (
    <Page title="Vehicle history">
      <EmptyState
        title="No history yet"
        text="Checks and issues will appear here in date order."
      />
    </Page>
  )
}
