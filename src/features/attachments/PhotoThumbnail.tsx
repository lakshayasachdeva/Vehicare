import { useEffect, useState } from 'react'
import type { Attachment } from '../../db/types'

export function PhotoThumbnail({ photo, onOpen }: { photo: Attachment; onOpen: () => void }) {
  const [url, setUrl] = useState<string>()

  useEffect(() => {
    if (!photo.thumbnail) return
    const created = URL.createObjectURL(photo.thumbnail)
    setUrl(created)
    return () => URL.revokeObjectURL(created)
  }, [photo.thumbnail])

  return (
    <button
      type="button"
      aria-label={`View photo ${photo.name}`}
      onClick={onOpen}
      className="block aspect-square w-full overflow-hidden rounded-lg border border-line bg-canvas"
    >
      {url && <img src={url} alt="" className="size-full object-cover" />}
    </button>
  )
}
