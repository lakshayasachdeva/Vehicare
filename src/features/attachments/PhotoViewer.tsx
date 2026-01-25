import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef } from 'react'
import { secondaryButton } from '../../components/buttons'
import type { Attachment } from '../../db/types'
import { getAttachmentBlob } from './attachments'

/** Shows a photo at full size. Render it only while it is open. */
export function PhotoViewer({
  photo,
  onDelete,
  onClose,
}: {
  photo: Attachment
  onDelete: () => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const url = useLiveQuery(async () => {
    const blob = await getAttachmentBlob(photo.id)
    return blob && URL.createObjectURL(blob)
  }, [photo.id])

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-label={`Photo ${photo.name}`}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="m-auto max-w-[calc(100%-2rem)] rounded-xl border border-line bg-surface p-3 text-ink backdrop:bg-black/70"
    >
      {url && (
        <img
          src={url}
          alt={photo.name}
          className="mx-auto max-h-[calc(100dvh-10rem)] rounded-lg object-contain"
        />
      )}
      {url === null && <p className="p-5">This photo could not be found.</p>}
      <div className="mt-3 flex justify-between gap-3">
        <button type="button" className={`${secondaryButton} text-danger`} onClick={onDelete}>
          Delete photo
        </button>
        <button type="button" className={secondaryButton} onClick={onClose}>
          Close
        </button>
      </div>
    </dialog>
  )
}
