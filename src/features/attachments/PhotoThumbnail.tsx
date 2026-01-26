import type { Attachment } from '../../db/types'
import { useObjectUrl } from './useObjectUrl'

export function PhotoThumbnail({ photo, onOpen }: { photo: Attachment; onOpen: () => void }) {
  const url = useObjectUrl(photo.thumbnail)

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
