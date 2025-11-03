import { EmptyState } from '../../components/EmptyState'
import { Page } from '../../components/Page'

export function VehiclesPage() {
  return (
    <Page title="My vehicles">
      <EmptyState
        title="No vehicles yet"
        text="The vehicles you own will be listed here."
      />
    </Page>
  )
}
