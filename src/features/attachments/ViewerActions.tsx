import { useState } from 'react'
import { secondaryButton } from '../../components/buttons'
import { FilePicker } from '../../components/FilePicker'
import type { Attachment } from '../../db/types'
import { isPdf, replaceAttachment } from './attachments'
import { explainProblem, prepareReplacement } from './files'

/** What can be done with the photo or PDF being viewed. */
export function ViewerActions({
  attachment,
  onDelete,
  onClose,
}: {
  attachment: Attachment
  onDelete: () => void
  onClose: () => void
}) {
  const [replacing, setReplacing] = useState(false)
  const [problem, setProblem] = useState('')
  const pdf = isPdf(attachment)

  async function replace(file: File) {
    setReplacing(true)
    setProblem('')
    try {
      await replaceAttachment(attachment.id, await prepareReplacement(attachment, file))
    } catch (error) {
      console.error(error)
      setProblem(`${file.name} could not be used. ${explainProblem(error)}`)
    }
    setReplacing(false)
  }

  return (
    <>
      {problem && (
        <p role="alert" className="mt-3 font-medium break-words text-danger">
          {problem}
        </p>
      )}
      <div className="mt-3 flex flex-wrap justify-between gap-2">
        <button
          type="button"
          className={`${secondaryButton} text-danger`}
          disabled={replacing}
          onClick={onDelete}
        >
          Delete {pdf ? 'file' : 'photo'}
        </button>
        <FilePicker
          label={replacing ? 'Replacing…' : 'Replace'}
          accept={pdf ? 'application/pdf' : 'image/*'}
          disabled={replacing}
          onChoose={([file]) => file && void replace(file)}
        />
        <button type="button" className={secondaryButton} onClick={onClose}>
          Close
        </button>
      </div>
    </>
  )
}
