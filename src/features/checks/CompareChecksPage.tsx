import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useSearchParams } from 'react-router'
import { primaryButton } from '../../components/buttons'
import { EmptyState } from '../../components/EmptyState'
import { Page } from '../../components/Page'
import type { Inspection, Vehicle } from '../../db/types'
import { NoVehicles } from '../vehicles/NoVehicles'
import { getSelectedVehicle } from '../vehicles/vehicles'
import { listChecks } from './checks'
import { CheckSelect } from './CheckSelect'
import { compareSystems, recurringProblems } from './compare'
import { ComparisonSummary } from './ComparisonSummary'
import { NotesComparison } from './NotesComparison'
import { RecurringProblems } from './RecurringProblems'
import { SystemComparison } from './SystemComparison'

export function CompareChecksPage() {
  const data = useLiveQuery(async () => {
    const vehicle = await getSelectedVehicle()
    return { vehicle, checks: vehicle ? await listChecks(vehicle.id) : [] }
  })

  const vehicle = data?.vehicle
  const checks = data?.checks ?? []

  return (
    <Page title="Compare checks">
      {vehicle === null && <NoVehicles />}
      {vehicle && checks.length < 2 && (
        <EmptyState
          title="Two checks are needed"
          text={`Record another health check for ${vehicle.name} to see what has changed.`}
          action={
            <Link to="/checks/new" className={primaryButton}>
              Start a check
            </Link>
          }
        />
      )}
      {vehicle && checks.length >= 2 && <Comparison vehicle={vehicle} checks={checks} />}
    </Page>
  )
}

/** Expects at least two checks, newest first. */
function Comparison({ vehicle, checks }: { vehicle: Vehicle; checks: Inspection[] }) {
  // The choice lives in the URL, so it survives a refresh. It starts with the latest two.
  const [params, setParams] = useSearchParams()
  const chosen = (name: string) => checks.find((check) => check.id === params.get(name))
  // A chosen check may have been deleted since, so fall back to the newest one that is free.
  const to = chosen('to') ?? checks.find((check) => check !== chosen('from'))!
  const from = [chosen('from'), ...checks].find((check) => check && check !== to)!
  // They can be chosen either way round, so go by their place in the list, newest first.
  const [after, before] = checks.indexOf(from) < checks.indexOf(to) ? [from, to] : [to, from]
  const changes = compareSystems(before, after)

  const choose = (from: string, to: string) => setParams({ from, to }, { replace: true })

  return (
    <div className="grid max-w-2xl gap-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <CheckSelect
          label="Earlier check"
          checks={checks.filter((check) => check.id !== after.id)}
          value={before.id}
          onChange={(id) => choose(id, after.id)}
        />
        <CheckSelect
          label="Later check"
          checks={checks.filter((check) => check.id !== before.id)}
          value={after.id}
          onChange={(id) => choose(before.id, id)}
        />
      </div>
      <section aria-label="Summary">
        <h2 className="mb-2 text-lg font-semibold">Summary</h2>
        <ComparisonSummary before={before} after={after} changes={changes} vehicle={vehicle} />
      </section>
      <section aria-label="Systems">
        <h2 className="mb-2 text-lg font-semibold">Systems</h2>
        <SystemComparison changes={changes} />
      </section>
      <section aria-label="Overall notes">
        <h2 className="mb-2 text-lg font-semibold">Overall notes</h2>
        <NotesComparison before={before} after={after} />
      </section>
      <section aria-label="Recurring problems">
        <h2 className="text-lg font-semibold">Recurring problems</h2>
        <p className="mb-2 text-sm text-muted">From all {checks.length} checks of {vehicle.name}.</p>
        <RecurringProblems problems={recurringProblems(checks)} />
      </section>
    </div>
  )
}
