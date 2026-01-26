import { useLiveQuery } from 'dexie-react-hooks'
import { type ChangeEvent, useState } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Icon } from '../../components/Icon'
import type { Attachment } from '../../db/types'
import {
  addAttachment,
  type AttachmentOwner,
  deleteAttachment,
  listAttachments,
} from './attachments'
import { FileViewer } from './FileViewer'
import { explainProblem, formatSize, prepareFile } from './files'
import { PhotoThumbnail } from './PhotoThumbnail'
import { PhotoViewer } from './PhotoViewer'

/** The photos and PDFs of one vehicle, check or issue. Key it when the owner can change. */
export function AttachmentSection({ vehicleId, ownerType, ownerId }: AttachmentOwner) {
  const attachments =
    useLiveQuery(() => listAttachments(ownerType, ownerId), [ownerType, ownerId]) ?? []
  const pdfs = attachments.filter(isPdf)
  const photos = attachments.filter((attachment) => !isPdf(attachment))
  const [adding, setAdding] = useState(false)
  const [problems, setProblems] = useState<string[]>([])
  const [viewing, setViewing] = useState<Attachment | null>(null)
  const [confirming, setConfirming] = useState(false)

  async function add(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])]
    // Clear the picker, or choosing the same file again would not count as a change.
    event.target.value = ''
    setAdding(true)
    setProblems([])
    // One at a time, so several large photos do not fill the memory of a phone.
    for (const file of files) {
      try {
        await addAttachment({ vehicleId, ownerType, ownerId }, await prepareFile(file))
      } catch (error) {
        console.error(error)
        const problem = `${file.name} could not be added. ${explainProblem(error)}`
        setProblems((current) => [...current, problem])
      }
    }
    setAdding(false)
  }

  async function remove(attachment: Attachment) {
    await deleteAttachment(attachment.id)
    setConfirming(false)
    setViewing(null)
  }

  return (
    <section
      aria-label="Photos and files"
      className="max-w-2xl rounded-xl border border-line bg-surface px-5 py-4"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-medium">Photos and files</h2>
        <label
          className={`relative flex min-h-11 items-center rounded-lg border border-line px-4 font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${adding ? 'opacity-60' : 'cursor-pointer hover:bg-canvas'}`}
        >
          <input
            type="file"
            accept="image/*,application/pdf"
            multiple
            disabled={adding}
            onChange={add}
            className="sr-only"
          />
          {adding ? 'Adding…' : 'Add files'}
        </label>
      </div>
      {problems.length > 0 && (
        <div role="alert" className="mt-3 grid gap-2 font-medium break-words text-danger">
          {problems.map((problem, index) => (
            <p key={index}>{problem}</p>
          ))}
        </div>
      )}
      {photos.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {photos.map((photo) => (
            <li key={photo.id}>
              <PhotoThumbnail photo={photo} onOpen={() => setViewing(photo)} />
            </li>
          ))}
        </ul>
      )}
      {pdfs.length > 0 && (
        <ul className="mt-3 grid gap-2">
          {pdfs.map((pdf) => (
            <li key={pdf.id}>
              <button
                type="button"
                onClick={() => setViewing(pdf)}
                className="flex min-h-11 w-full items-center gap-3 rounded-lg border border-line px-3 py-2 text-left hover:bg-canvas"
              >
                <Icon name="file" />
                <span className="min-w-0 flex-1 break-words">{pdf.name}</span>
                <span className="shrink-0 text-sm text-muted">{formatSize(pdf.size)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {viewing && !isPdf(viewing) && (
        <PhotoViewer
          photo={viewing}
          onDelete={() => setConfirming(true)}
          onClose={() => setViewing(null)}
        />
      )}
      {viewing && isPdf(viewing) && (
        <FileViewer
          file={viewing}
          onDelete={() => setConfirming(true)}
          onClose={() => setViewing(null)}
        />
      )}
      {viewing && confirming && (
        <ConfirmDialog
          title={`Delete this ${isPdf(viewing) ? 'file' : 'photo'}?`}
          text="It will be removed from this device. This cannot be undone."
          confirmLabel={`Delete ${isPdf(viewing) ? 'file' : 'photo'}`}
          onConfirm={() => remove(viewing)}
          onClose={() => setConfirming(false)}
        />
      )}
    </section>
  )
}

function isPdf(attachment: Attachment): boolean {
  return attachment.mimeType === 'application/pdf'
}
