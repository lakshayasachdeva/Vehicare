import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate, useParams } from 'react-router'
import { Page } from '../../components/Page'
import { IssueForm } from './IssueForm'
import { IssueNotFound } from './IssueNotFound'
import { editIssue, getIssue, type IssueInput } from './issues'

export function EditIssuePage() {
  const { issueId = '' } = useParams()
  const navigate = useNavigate()
  const data = useLiveQuery(() => getIssue(issueId), [issueId])

  if (data === undefined) return null
  if (data === null) return <IssueNotFound />

  const details = `/issues/${issueId}`

  async function save(input: IssueInput) {
    await editIssue(issueId, input)
    await navigate(details, { replace: true })
  }

  return (
    <Page title="Edit issue">
      <IssueForm key={issueId} issue={data.issue} cancelTo={details} onSave={save} />
    </Page>
  )
}
