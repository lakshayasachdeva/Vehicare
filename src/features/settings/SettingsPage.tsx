import { Page } from '../../components/Page'
import { BackupSection } from '../backup/BackupSection'
import { RestoreSection } from '../backup/RestoreSection'
import { ThemeSection } from './ThemeSection'

export function SettingsPage() {
  return (
    <Page title="Settings">
      <div className="grid max-w-2xl gap-5">
        <ThemeSection />
        <BackupSection />
        <RestoreSection />
        <dl className="divide-y divide-line rounded-xl border border-line bg-surface px-5">
          <div className="flex justify-between gap-4 py-4">
            <dt>Version</dt>
            <dd className="text-muted">{__APP_VERSION__}</dd>
          </div>
          <div className="py-4">
            <dt>Your data</dt>
            <dd className="mt-1 max-w-prose text-muted">
              Everything you record stays in this browser, on this device.
            </dd>
          </div>
        </dl>
      </div>
    </Page>
  )
}
