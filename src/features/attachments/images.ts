const PHOTO_SIZE = 1600
const THUMBNAIL_SIZE = 320

/** Scales a size down to fit a square, keeping its shape. Never scales up. */
export function fitWithin(width: number, height: number, max: number) {
  const scale = Math.min(1, max / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

/**
 * Makes a smaller JPEG and a thumbnail from any image the browser can read.
 * Redrawing also leaves out hidden details such as where the photo was taken.
 */
export async function preparePhoto(file: Blob): Promise<{ photo: Blob; thumbnail: Blob }> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return {
      photo: await drawJpeg(image, PHOTO_SIZE, 0.85),
      thumbnail: await drawJpeg(image, THUMBNAIL_SIZE, 0.8),
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function drawJpeg(image: HTMLImageElement, max: number, quality: number): Promise<Blob> {
  const { width, height } = fitWithin(image.naturalWidth, image.naturalHeight, max)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot resize photos')
  // JPEG has no transparency, so clear areas would otherwise turn black.
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  context.drawImage(image, 0, 0, width, height)

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', quality),
  )
  if (!blob) throw new Error('The photo could not be resized')
  return blob
}
