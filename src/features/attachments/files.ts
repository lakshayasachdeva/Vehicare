import type { Attachment } from '../../db/types'
import { isPdf, type PreparedFile } from './attachments'
import { preparePhoto } from './images'

const MAX_PDF_SIZE = 10 * 1024 * 1024

/** A problem with a file that the user can act on. The message is shown to them. */
export class FileProblem extends Error {}

/** Turns a chosen photo or PDF into what gets stored, or throws a FileProblem. */
export async function prepareFile(file: File): Promise<PreparedFile> {
  if (file.type.startsWith('image/')) {
    const { photo, thumbnail } = await preparePhoto(file).catch((error: unknown) => {
      console.error(error)
      throw new FileProblem(
        'It is damaged or in a format this browser cannot read. Try a JPEG or PNG photo.',
      )
    })
    return { name: file.name, blob: photo, thumbnail }
  }

  if (file.type !== 'application/pdf') throw new FileProblem('Choose a photo or a PDF.')
  if (file.size > MAX_PDF_SIZE) throw new FileProblem('PDFs can be up to 10 MB.')
  if (!(await looksLikePdf(file))) throw new FileProblem('It is damaged or not really a PDF.')
  // Copied, so the stored PDF does not depend on the original file staying where it is.
  const blob = new Blob([await file.arrayBuffer()], { type: 'application/pdf' })
  return { name: file.name, blob, thumbnail: null }
}

/** Like prepareFile, but a photo can only be replaced by a photo, and a PDF by a PDF. */
export async function prepareReplacement(
  attachment: Attachment,
  file: File,
): Promise<PreparedFile> {
  if (isPdf(attachment) && file.type !== 'application/pdf') throw new FileProblem('Choose a PDF.')
  if (!isPdf(attachment) && !file.type.startsWith('image/')) {
    throw new FileProblem('Choose a photo.')
  }
  return prepareFile(file)
}

/** PDF readers accept the marker anywhere in the first 1024 bytes. */
async function looksLikePdf(file: Blob): Promise<boolean> {
  return (await file.slice(0, 1024).text()).includes('%PDF-')
}

/** Why a file could not be added, in words for the user. */
export function explainProblem(error: unknown): string {
  if (error instanceof FileProblem) return error.message
  if (isStorageFull(error)) {
    return 'There is not enough storage left. Free up some space on this device, then try again.'
  }
  return 'Something went wrong. Please try again.'
}

/** Dexie can report a full disk directly, or as the cause of a cancelled transaction. */
function isStorageFull(error: unknown): boolean {
  if (!(error instanceof Object)) return false
  if ('name' in error && error.name === 'QuotaExceededError') return true
  return 'inner' in error && isStorageFull(error.inner)
}

export function formatSize(bytes: number): string {
  const kilobytes = bytes / 1024
  return kilobytes < 1024
    ? `${Math.max(1, Math.round(kilobytes))} KB`
    : `${(kilobytes / 1024).toFixed(1)} MB`
}
