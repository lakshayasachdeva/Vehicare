import { useLiveQuery } from 'dexie-react-hooks'
import { type ChangeEvent, useState } from 'react'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import type { Attachment } from '../../db/types'
import {
  addAttachment,
  type AttachmentOwner,
  deleteAttachment,
  listAttachments,
} from './attachments'
import { preparePhoto } from './images'
import { PhotoThumbnail } from './PhotoThumbnail'
import { PhotoViewer } from './PhotoViewer'

/** The photos of one vehicle, check or issue. Give it a key when the owner can change. */
export function Photos({ vehicleId, ownerType, ownerId }: AttachmentOwner) {
  const photos = useLiveQuery(() => listAttachments(ownerType, ownerId), [ownerType, ownerId])
  const [adding, setAdding] = useState(false)
  const [problem, setProblem] = useState('')
  const [viewing, setViewing] = useState<Attachment | null>(null)
  const [confirming, setConfirming] = useState(false)

  async function add(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])]
    // Clear the picker, or choosing the same file again would not count as a change.
    event.target.value = ''
    setAdding(true)
    setProblem('')
    // One at a time, so several large photos do not fill the memory of a phone.
    for (const file of files) {
      try {
        const { photo, thumbnail } = await preparePhoto(file)
        await addAttachment(
          { vehicleId, ownerType, ownerId },
          { name: file.name, blob: photo, thumbnail },
        )
      } catch (error) {
        console.error(error)
        setProblem(`${file.name} could not be added. Try a JPEG or PNG photo.`)
      }
    }
    setAdding(false)
  }

  async function remove(photo: Attachment) {
    await deleteAttachment(photo.id)
    setConfirming(false)
    setViewing(null)
  }

  return (
    <section
      aria-label="Photos"
      className="max-w-2xl rounded-xl border border-line bg-surface px-5 py-4"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-medium">Photos</h2>
        <label
          className={`relative flex min-h-11 items-center rounded-lg border border-line px-4 font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${adding ? 'opacity-60' : 'cursor-pointer hover:bg-canvas'}`}
        >
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={adding}
            onChange={add}
            className="sr-only"
          />
          {adding ? 'Adding…' : 'Add photos'}
        </label>
      </div>
      {problem && (
        <p role="alert" className="mt-3 font-medium break-words text-danger">
          {problem}
        </p>
      )}
      {photos && photos.length > 0 && (
        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
          {photos.map((photo) => (
            <li key={photo.id}>
              <PhotoThumbnail photo={photo} onOpen={() => setViewing(photo)} />
            </li>
          ))}
        </ul>
      )}

      {viewing && (
        <PhotoViewer
          photo={viewing}
          onDelete={() => setConfirming(true)}
          onClose={() => setViewing(null)}
        />
      )}
      {viewing && confirming && (
        <ConfirmDialog
          title="Delete this photo?"
          text="It will be removed from this device. This cannot be undone."
          confirmLabel="Delete photo"
          onConfirm={() => remove(viewing)}
          onClose={() => setConfirming(false)}
        />
      )}
    </section>
  )
}
