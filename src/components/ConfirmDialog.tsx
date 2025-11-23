import { useEffect, useId, useRef, useState } from 'react'
import { dangerButton, secondaryButton } from './buttons'

/** Asks before something is permanently deleted. Render it only while it is open. */
export function ConfirmDialog({
  title,
  text,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string
  text: string
  confirmLabel: string
  onConfirm: () => Promise<void>
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()
  const [working, setWorking] = useState(false)
  const [failed, setFailed] = useState(false)

  // showModal traps focus, and Escape closes the dialog.
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  async function confirm() {
    setWorking(true)
    setFailed(false)
    try {
      await onConfirm()
    } catch (error) {
      console.error(error)
      setFailed(true)
      setWorking(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onCancel={(event) => {
        event.preventDefault()
        if (!working) onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-line bg-surface p-5 text-ink backdrop:bg-black/50"
    >
      <h2 id={`${id}-title`} className="text-lg font-semibold break-words">
        {title}
      </h2>
      <p id={`${id}-text`} className="mt-2 text-muted">
        {text}
      </p>
      {failed && (
        <p role="alert" className="mt-3 font-medium text-danger">
          That did not work, and nothing was deleted. Please try again.
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" className={secondaryButton} disabled={working} onClick={onClose}>
          Cancel
        </button>
        <button type="button" className={dangerButton} disabled={working} onClick={confirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
