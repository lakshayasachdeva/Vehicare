import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef } from 'react'
import { primaryButton, secondaryButton } from '../../components/buttons'
import type { Attachment } from '../../db/types'
import { getAttachmentBlob } from './attachments'
import { formatSize } from './files'
import { useObjectUrl } from './useObjectUrl'

/** Offers to open or save a PDF. Render it only while it is open. */
export function FileViewer({
  file,
  onDelete,
  onClose,
}: {
  file: Attachment
  onDelete: () => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const blob = useLiveQuery(() => getAttachmentBlob(file.id), [file.id])
  const url = useObjectUrl(blob)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-label={`File ${file.name}`}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-line bg-surface p-5 text-ink backdrop:bg-black/50"
    >
      <h2 className="text-lg font-semibold break-words">{file.name}</h2>
      <p className="mt-1 text-muted">PDF · {formatSize(file.size)}</p>
      {blob === null && <p className="mt-4">This file could not be found.</p>}
      {url && (
        <div className="mt-5 grid grid-cols-2 gap-3">
          <a href={url} target="_blank" rel="noreferrer" className={primaryButton}>
            Open
          </a>
          {/* Installed apps on some phones cannot open a PDF directly, but can save it. */}
          <a href={url} download={file.name} className={secondaryButton}>
            Save a copy
          </a>
        </div>
      )}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button type="button" className={`${secondaryButton} text-danger`} onClick={onDelete}>
          Delete file
        </button>
        <button type="button" className={secondaryButton} onClick={onClose}>
          Close
        </button>
      </div>
    </dialog>
  )
}
