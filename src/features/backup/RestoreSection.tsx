import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { dangerButton, secondaryButton } from '../../components/buttons'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { FilePicker } from '../../components/FilePicker'
import { db } from '../../db/db'
import { BackupPreview } from './BackupPreview'
import { BackupProblem, readBackup, type ReadyBackup, restoreBackup } from './restoreBackup'

export function RestoreSection() {
  const hasData = useLiveQuery(async () => (await db.vehicles.count()) > 0)
  const [reading, setReading] = useState(false)
  const [backup, setBackup] = useState<ReadyBackup | null>(null)
  const [problem, setProblem] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [restored, setRestored] = useState(false)

  async function choose(file: File) {
    setReading(true)
    setBackup(null)
    setProblem('')
    setRestored(false)
    try {
      setBackup(await readBackup(file))
    } catch (error) {
      console.error(error)
      setProblem(
        error instanceof BackupProblem
          ? error.message
          : 'The file could not be read. Please try again.',
      )
    }
    setReading(false)
  }

  async function restore(ready: ReadyBackup) {
    await restoreBackup(ready)
    setConfirming(false)
    setBackup(null)
    setRestored(true)
  }

  return (
    <section
      aria-labelledby="restore-heading"
      className="rounded-xl border border-line bg-surface p-5"
    >
      <h2 id="restore-heading" className="text-lg font-semibold">
        Restore
      </h2>
      <p className="mt-1 mb-4 max-w-prose text-muted">
        Choose a backup to see what is in it. Nothing changes until you confirm.
      </p>
      <FilePicker
        label={reading ? 'Checking…' : 'Choose backup file'}
        accept=".zip,application/zip"
        disabled={reading}
        onChoose={([file]) => file && void choose(file)}
      />
      {problem && (
        <p role="alert" className="mt-3 font-medium text-danger">
          {problem} Your data has not been changed.
        </p>
      )}
      <p role="status" className={restored ? 'mt-3 font-medium text-good' : ''}>
        {restored && 'Your backup has been restored.'}
      </p>

      {backup && (
        <>
          <BackupPreview file={backup.file} />
          {hasData && (
            <p className="mt-4 max-w-prose">
              Restoring replaces everything now in the app. If you may need it, download a backup
              above first.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" className={dangerButton} onClick={() => setConfirming(true)}>
              Restore this backup
            </button>
            <button type="button" className={secondaryButton} onClick={() => setBackup(null)}>
              Cancel
            </button>
          </div>
        </>
      )}
      {backup && confirming && (
        <ConfirmDialog
          title="Replace everything in the app?"
          text="All vehicles, checks, issues, reminders, photos and files now in the app will be replaced by the backup. This cannot be undone."
          confirmLabel="Replace everything"
          onConfirm={() => restore(backup)}
          onClose={() => setConfirming(false)}
        />
      )}
    </section>
  )
}
