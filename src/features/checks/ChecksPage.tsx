import { EmptyState } from '../../components/EmptyState'
import { Page } from '../../components/Page'

export function ChecksPage() {
  return (
    <Page title="Health checks">
      <EmptyState
        title="No health checks yet"
        text="Inspections of your vehicle's systems will be listed here."
      />
    </Page>
  )
}
