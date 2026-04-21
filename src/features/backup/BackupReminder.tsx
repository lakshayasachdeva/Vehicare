import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { shouldRemind } from './reminder'

export function BackupReminder() {
  const due = useLiveQuery(shouldRemind)
  if (!due) return null
  return (
    <p className="text-sm text-muted">
      You have not made a backup in the last 30 days.{' '}
      <Link to="/settings" className="font-medium text-accent underline underline-offset-2">
        Back up now
      </Link>
    </p>
  )
}
