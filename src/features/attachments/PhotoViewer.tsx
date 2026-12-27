import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef } from 'react'
import type { Attachment } from '../../db/types'
import { getAttachmentBlob } from './attachments'
import { CaptionForm } from './CaptionForm'
import { useObjectUrl } from './useObjectUrl'
import { ViewerActions } from './ViewerActions'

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
  const blob = useLiveQuery(() => getAttachmentBlob(photo.id), [photo.id])
  const url = useObjectUrl(blob)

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
          alt={photo.caption || photo.name}
          className="mx-auto max-h-[calc(100dvh-15rem)] rounded-lg object-contain"
        />
      )}
      {blob === null && <p className="p-5">This photo could not be found.</p>}
      <CaptionForm photo={photo} />
      <ViewerActions attachment={photo} onDelete={onDelete} onClose={onClose} />
    </dialog>
  )
}
