import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useParams } from 'react-router'
import { Page } from '../../components/Page'
import { CheckForm } from './CheckForm'
import { CheckNotFound } from './CheckNotFound'
import { type CheckInput, getCheck, updateCheck } from './checks'

export function EditCheckPage() {
  const { checkId = '' } = useParams()
  const navigate = useNavigate()
  const data = useLiveQuery(() => getCheck(checkId), [checkId])

  if (data === undefined) return null
  if (data === null) return <CheckNotFound />

  const details = `/checks/${checkId}`

  async function save(input: CheckInput) {
    await updateCheck(checkId, input)
    await navigate(details, { replace: true })
  }

  return (
    <Page title="Edit health check">
      <CheckForm
        key={checkId}
        vehicle={data.vehicle}
        check={data.check}
        cancelTo={details}
        onSave={save}
      />
    </Page>
  )
}
