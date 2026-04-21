import { today } from '../../lib/dates'
import { createBackup, recordBackup } from './createBackup'

/** Makes a backup and hands it to the browser to save. */
export async function downloadBackup(): Promise<void> {
  const url = URL.createObjectURL(await createBackup())
  const link = document.createElement('a')
  link.href = url
  link.download = `automotivepulse-${today()}.zip`
  link.click()
  // The browser needs the URL until it has finished saving, and does not say when that is.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  await recordBackup()
}
