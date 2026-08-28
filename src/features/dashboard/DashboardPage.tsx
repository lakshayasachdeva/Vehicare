import { useLiveQuery } from 'dexie-react-hooks'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Page } from '../../components/Page'
import { BackupReminder } from '../backup/BackupReminder'
import { ConditionChart } from '../charts/ConditionChart'
import { OdometerChart } from '../charts/OdometerChart'
import { CheckLink } from '../checks/CheckLink'
import { listChecks } from '../checks/checks'
import { listHistory } from '../history/history'
import { Timeline } from '../history/Timeline'
import { IssueLink } from '../issues/IssueLink'
import { listIssues, unresolvedIssues } from '../issues/issues'
import { ReminderLink } from '../reminders/ReminderLink'
import { listReminders } from '../reminders/reminders'
import { NoVehicles } from '../vehicles/NoVehicles'
import { VehicleLink } from '../vehicles/VehicleLink'
import { getSelectedVehicle } from '../vehicles/vehicles'

const card = 'overflow-hidden card'

export function DashboardPage() {
  const data = useLiveQuery(async () => {
    const vehicle = await getSelectedVehicle()
    if (!vehicle) return { vehicle }
    const checks = await listChecks(vehicle.id)
    return {
      vehicle,
      reminders: (await listReminders(vehicle)).filter((reminder) => !reminder.doneOn),
      checks,
      unresolved: unresolvedIssues(await listIssues(vehicle.id)),
      activity: (await listHistory(vehicle.id)).slice(0, 5),
    }
  })

  if (!data) return <Page title="Dashboard">{null}</Page>
  if (!data.vehicle) {
    return (
      <Page title="Dashboard">
        <NoVehicles />
      </Page>
    )
  }

  const { vehicle, reminders, checks, unresolved, activity } = data
  const [latestCheck] = checks
  const critical = unresolved.filter((issue) => issue.severity === 'critical').length

  return (
    <Page title="Dashboard">
      <div className="grid gap-7">
        <div className="hero on-black overflow-hidden rounded-xl border border-line shadow-md">
          <VehicleLink vehicle={vehicle} />
        </div>
        <BackupReminder />

        <div className="grid items-start gap-7 lg:grid-cols-2">
          <Section
            title="Reminders"
            link={
              reminders.length > 0
                ? { to: '/reminders', label: 'See all reminders' }
                : { to: '/reminders/new', label: 'Add a reminder' }
            }
          >
            {reminders.length > 0 ? (
              <ul className={`${card} divide-y divide-line`}>
                {reminders.slice(0, 3).map((reminder) => (
                  <li key={reminder.id}>
                    <ReminderLink reminder={reminder} vehicle={vehicle} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">Nothing is due.</p>
            )}
          </Section>
          <div className="grid gap-7">
            <Section title="Latest check" link={{ to: '/checks/new', label: 'Start a check' }}>
              {latestCheck ? (
                <div className={card}>
                  <CheckLink check={latestCheck} vehicle={vehicle} />
                </div>
              ) : (
                <p className="text-muted">No health checks yet.</p>
              )}
            </Section>

            <Section title="Issues" link={{ to: '/issues', label: 'See all issues' }}>
              <dl className="grid grid-cols-2 gap-3">
                <Count label="Unresolved" value={unresolved.length} />
                <Count label="Critical" value={critical} urgent={critical > 0} />
              </dl>
              {unresolved.length > 0 && (
                <ul className={`${card} mt-3 divide-y divide-line`}>
                  {unresolved.slice(0, 3).map((issue) => (
                    <li key={issue.id}>
                      <IssueLink issue={issue} />
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>
        </div>

        {checks.length > 0 && (
          <Section title="Trends" link={{ to: '/charts', label: 'See all charts' }}>
            <div className="grid items-start gap-3 lg:grid-cols-2 lg:gap-7">
              <ConditionChart checks={checks} limit={12} />
              <OdometerChart checks={checks} vehicle={vehicle} limit={12} />
            </div>
          </Section>
        )}

        {activity.length > 0 && (
          <Section title="Recent activity" link={{ to: '/history', label: 'See full history' }}>
            <Timeline entries={activity} vehicle={vehicle} />
          </Section>
        )}
      </div>
    </Page>
  )
}

function Section({
  title,
  link,
  children,
}: {
  title: string
  link: { to: string; label: string }
  children: ReactNode
}) {
  return (
    <section aria-label={title}>
      <div className="mb-1 flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Link
          to={link.to}
          className="flex min-h-11 items-center text-sm font-medium text-accent hover:underline"
        >
          {link.label}
        </Link>
      </div>
      {children}
    </section>
  )
}

function Count({
  label,
  value,
  urgent = false,
}: {
  label: string
  value: number
  urgent?: boolean
}) {
  return (
    <div className={`${card} flex flex-col-reverse px-5 py-3.5`}>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`text-3xl font-bold tabular-nums ${urgent ? 'text-danger' : ''}`}>
        {value}
      </dd>
    </div>
  )
}
