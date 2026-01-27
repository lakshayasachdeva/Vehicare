import type { Attachment } from '../../db/types'
import { useObjectUrl } from './useObjectUrl'

export function PhotoThumbnail({ photo, onOpen }: { photo: Attachment; onOpen: () => void }) {
  const url = useObjectUrl(photo.thumbnail)

  return (
    <button
      type="button"
      aria-label={`View photo ${photo.caption || photo.name}`}
      onClick={onOpen}
      className="block w-full text-left"
    >
      <span className="block aspect-square overflow-hidden rounded-lg border border-line bg-canvas">
        {url && <img src={url} alt="" className="size-full object-cover" />}
      </span>
      {photo.caption && (
        <span className="mt-1 line-clamp-2 text-sm break-words text-muted">{photo.caption}</span>
      )}
    </button>
  )
}
