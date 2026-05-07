import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { primaryButton } from '../../components/buttons'
import { formatDateTime } from '../../lib/dates'
import { downloadBackup } from './downloadBackup'
import { getLastBackup } from './reminder'

export function BackupSection() {
  const lastBackup = useLiveQuery(getLastBackup)
  const [working, setWorking] = useState(false)
  const [failed, setFailed] = useState(false)

  async function backUp() {
    setWorking(true)
    setFailed(false)
    try {
      await downloadBackup()
    } catch (error) {
      console.error(error)
      setFailed(true)
    }
    setWorking(false)
  }

  return (
    <section
      aria-labelledby="backup-heading"
      className="rounded-xl border border-line bg-surface p-5"
    >
      <h2 id="backup-heading" className="text-lg font-semibold">
        Backup
      </h2>
      <p className="mt-1 max-w-prose text-muted">
        Save everything, including photos and files, to one file. The file is not encrypted, so keep
        it somewhere private.
      </p>
      {lastBackup !== undefined && (
        <p className="mt-3">
          {lastBackup ? `Last backup: ${formatDateTime(lastBackup)}` : 'You have no backup yet.'}
        </p>
      )}
      {failed && (
        <p role="alert" className="mt-3 font-medium text-danger">
          The backup could not be made. Please try again.
        </p>
      )}
      <button
        type="button"
        className={`${primaryButton} mt-4`}
        disabled={working}
        onClick={() => void backUp()}
      >
        {working ? 'Preparing…' : 'Download backup'}
      </button>
    </section>
  )
}
