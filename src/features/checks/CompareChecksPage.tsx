import { useLiveQuery } from 'dexie-react-hooks'
import { useSearchParams } from 'react-router'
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

  return (
    <Page title="Compare checks">
      {data?.vehicle === null && <NoVehicles />}
      {data?.vehicle && <Comparison vehicle={data.vehicle} checks={data.checks} />}
    </Page>
  )
}

function Comparison({ vehicle, checks }: { vehicle: Vehicle; checks: Inspection[] }) {
  // The choice lives in the URL, so it survives a refresh. It starts with the latest two.
  const [params, setParams] = useSearchParams()
  const beforeId = params.get('from') ?? checks[1]!.id
  const afterId = params.get('to') ?? checks[0]!.id
  const before = checks.find((check) => check.id === beforeId)!
  const after = checks.find((check) => check.id === afterId)!
  const changes = compareSystems(before, after)

  const choose = (from: string, to: string) => setParams({ from, to }, { replace: true })

  return (
    <div className="grid max-w-2xl gap-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <CheckSelect
          label="Earlier check"
          checks={checks.filter((check) => check.id !== afterId)}
          value={beforeId}
          onChange={(id) => choose(id, afterId)}
        />
        <CheckSelect
          label="Later check"
          checks={checks.filter((check) => check.id !== beforeId)}
          value={afterId}
          onChange={(id) => choose(beforeId, id)}
        />
      </div>
      <section aria-label="Summary">
        <h2 className="mb-2 font-medium">Summary</h2>
        <ComparisonSummary before={before} after={after} changes={changes} vehicle={vehicle} />
      </section>
      <section aria-label="Systems">
        <h2 className="mb-2 font-medium">Systems</h2>
        <SystemComparison changes={changes} />
      </section>
      <section aria-label="Overall notes">
        <h2 className="mb-2 font-medium">Overall notes</h2>
        <NotesComparison before={before} after={after} />
      </section>
      <section aria-label="Recurring problems">
        <h2 className="font-medium">Recurring problems</h2>
        <p className="mb-2 text-sm text-muted">From all {checks.length} checks of {vehicle.name}.</p>
        <RecurringProblems problems={recurringProblems(checks)} />
      </section>
    </div>
  )
}
