import { createHashRouter } from 'react-router'
import { EmptyState } from '../components/EmptyState'
import { Page } from '../components/Page'
import { ChartsPage } from '../features/charts/ChartsPage'
import { ChecksPage } from '../features/checks/ChecksPage'
import { CheckPage } from '../features/checks/CheckPage'
import { CompareChecksPage } from '../features/checks/CompareChecksPage'
import { EditCheckPage } from '../features/checks/EditCheckPage'
import { NewCheckPage } from '../features/checks/NewCheckPage'
import { DashboardPage } from '../features/dashboard/DashboardPage'
import { HistoryPage } from '../features/history/HistoryPage'
import { EditIssuePage } from '../features/issues/EditIssuePage'
import { IssuePage } from '../features/issues/IssuePage'
import { IssuesPage } from '../features/issues/IssuesPage'
import { NewIssuePage } from '../features/issues/NewIssuePage'
import { NewReminderPage } from '../features/reminders/NewReminderPage'
import { ReminderPage } from '../features/reminders/ReminderPage'
import { RemindersPage } from '../features/reminders/RemindersPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { EditVehiclePage } from '../features/vehicles/EditVehiclePage'
import { NewVehiclePage } from '../features/vehicles/NewVehiclePage'
import { VehiclePage } from '../features/vehicles/VehiclePage'
import { VehiclesPage } from '../features/vehicles/VehiclesPage'
import { AppShell } from './AppShell'

function NotFoundPage() {
  return (
    <Page title="Page not found">
      <EmptyState title="Nothing here" text="Use the menu to get back to your vehicles." />
    </Page>
  )
}

// Hash URLs work on any static host without rewrite rules.
export const router = createHashRouter([
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/checks', element: <ChecksPage /> },
      { path: '/checks/new', element: <NewCheckPage /> },
      { path: '/checks/compare', element: <CompareChecksPage /> },
      { path: '/checks/:checkId', element: <CheckPage /> },
      { path: '/checks/:checkId/edit', element: <EditCheckPage /> },
      { path: '/issues', element: <IssuesPage /> },
      { path: '/issues/new', element: <NewIssuePage /> },
      { path: '/issues/:issueId', element: <IssuePage /> },
      { path: '/issues/:issueId/edit', element: <EditIssuePage /> },
      { path: '/reminders', element: <RemindersPage /> },
      { path: '/reminders/new', element: <NewReminderPage /> },
      { path: '/reminders/:reminderId', element: <ReminderPage /> },
      { path: '/history', element: <HistoryPage /> },
      { path: '/charts', element: <ChartsPage /> },
      { path: '/vehicles', element: <VehiclesPage /> },
      { path: '/vehicles/new', element: <NewVehiclePage /> },
      { path: '/vehicles/:vehicleId', element: <VehiclePage /> },
      { path: '/vehicles/:vehicleId/edit', element: <EditVehiclePage /> },
      { path: '/settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
])
