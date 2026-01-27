import { type FormEvent, useState } from 'react'
import { secondaryButton } from '../../components/buttons'
import { inputClass } from '../../components/Field'
import type { Attachment } from '../../db/types'
import { setCaption } from './attachments'

export function CaptionForm({ photo }: { photo: Attachment }) {
  const [message, setMessage] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const caption = String(new FormData(event.currentTarget).get('caption') ?? '').trim()
    try {
      await setCaption(photo.id, caption)
      setMessage(caption ? 'Caption saved.' : 'Caption removed.')
    } catch (error) {
      console.error(error)
      setMessage('The caption could not be saved. Please try again.')
    }
  }

  return (
    <form onSubmit={submit} onChange={() => setMessage('')} autoComplete="off" className="mt-3">
      <div className="flex gap-2">
        <input
          name="caption"
          aria-label="Caption"
          placeholder="Add a caption"
          maxLength={200}
          defaultValue={photo.caption}
          className={`${inputClass} min-w-0`}
        />
        <button type="submit" className={`${secondaryButton} shrink-0`}>
          Save caption
        </button>
      </div>
      <p role="status" className="text-sm text-muted">
        {message}
      </p>
    </form>
  )
}
