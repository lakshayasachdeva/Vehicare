import { expect, type Page, test } from '@playwright/test'
import { addVehicle, chip } from './helpers'

/** Draws a real PNG in the browser, so the app has something to decode and resize. */
async function makePhoto(page: Page, name: string, width: number, height: number) {
  const base64 = await page.evaluate(
    ([w, h]) => {
      const canvas = document.createElement('canvas')
      canvas.width = w!
      canvas.height = h!
      const context = canvas.getContext('2d')!
      context.fillStyle = '#3377aa'
      context.fillRect(0, 0, w!, h!)
      return canvas.toDataURL('image/png').split(',')[1]!
    },
    [width, height],
  )
  return { name, mimeType: 'image/png', buffer: Buffer.from(base64, 'base64') }
}

const photos = (page: Page) => page.getByRole('region', { name: 'Photos' })
const add = async (page: Page, ...files: { name: string; mimeType: string; buffer: Buffer }[]) =>
  photos(page).getByLabel('Add files').setInputFiles(files)

test('adds, views and deletes photos offline', async ({ page, context }) => {
  await addVehicle(page, 'Daily')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)
  await page.getByRole('main').getByRole('link', { name: /Daily/ }).click()
  await expect(photos(page)).toBeVisible()

  await add(
    page,
    await makePhoto(page, 'front.png', 3200, 1600),
    await makePhoto(page, 'badge.png', 200, 100),
  )
  const thumbnails = photos(page).getByRole('listitem')
  await expect(thumbnails).toHaveCount(2)
  await page.reload()
  await expect(thumbnails).toHaveCount(2)

  const naturalSize = (name: string) =>
    page.getByRole('img', { name }).evaluate(async (image: HTMLImageElement) => {
      await image.decode()
      return [image.naturalWidth, image.naturalHeight]
    })

  // The large photo is stored smaller; the small one is not enlarged.
  await page.getByRole('button', { name: 'View photo front.png' }).click()
  const viewer = page.getByRole('dialog', { name: 'Photo front.png' })
  expect(await naturalSize('front.png')).toEqual([1600, 800])
  await viewer.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'View photo badge.png' }).click()
  expect(await naturalSize('badge.png')).toEqual([200, 100])

  const confirm = page.getByRole('dialog', { name: 'Delete this photo?' })
  await page.getByRole('button', { name: 'Delete photo' }).click()
  await confirm.getByRole('button', { name: 'Cancel' }).click()
  await expect(confirm).toBeHidden()
  await page.getByRole('button', { name: 'Delete photo' }).click()
  await confirm.getByRole('button', { name: 'Delete photo' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(thumbnails).toHaveCount(1)
  await page.reload()
  await expect(thumbnails).toHaveCount(1)
})

test('explains when a file is not a photo it can read', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await page.getByRole('main').getByRole('link', { name: /Daily/ }).click()
  await add(page, { name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('nope') })
  await expect(page.getByRole('alert')).toContainText('broken.jpg could not be added')
  await expect(photos(page).getByRole('listitem')).toHaveCount(0)
})

test('keeps photos with the check or issue they were added to', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await page.goto('/#/checks/new')
  await chip(page, 'Engine', 'Good').click()
  await page.getByRole('button', { name: 'Save check' }).click()
  await page.getByRole('main').getByRole('listitem').getByRole('link').click()
  await add(page, await makePhoto(page, 'engine.png', 40, 40))
  await expect(page.getByRole('button', { name: 'View photo engine.png' })).toBeVisible()

  await page.goto('/#/issues/new')
  await page.getByLabel('What is wrong?').fill('Leak')
  await chip(page, 'Systems affected', 'Fluids').click()
  await chip(page, 'Severity', 'Low').click()
  await page.getByRole('button', { name: 'Save issue' }).click()
  await page.getByRole('main').getByRole('link', { name: /Leak/ }).click()
  await expect(photos(page)).toBeVisible()
  await expect(photos(page).getByRole('listitem')).toHaveCount(0)
  await add(page, await makePhoto(page, 'puddle.png', 40, 40))
  await expect(page.getByRole('button', { name: 'View photo puddle.png' })).toBeVisible()
})

test('can add the same photo again after deleting it', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await page.getByRole('main').getByRole('link', { name: /Daily/ }).click()
  const input = photos(page).getByLabel('Add files')
  const thumbnails = photos(page).getByRole('listitem')

  await add(page, await makePhoto(page, 'front.png', 40, 40))
  await expect(thumbnails).toHaveCount(1)
  // A picker that still holds a file reports no change when that file is chosen again.
  await expect(input).toHaveValue('')

  await page.getByRole('button', { name: 'View photo front.png' }).click()
  await page.getByRole('button', { name: 'Delete photo' }).click()
  await page
    .getByRole('dialog', { name: 'Delete this photo?' })
    .getByRole('button', { name: 'Delete photo' })
    .click()
  await expect(thumbnails).toHaveCount(0)
  await add(page, await makePhoto(page, 'front.png', 40, 40))
  await expect(thumbnails).toHaveCount(1)
})

test('clears an old error when the next photo is added', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await page.getByRole('main').getByRole('link', { name: /Daily/ }).click()
  await add(page, { name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('nope') })
  await expect(page.getByRole('alert')).toBeVisible()
  await add(page, await makePhoto(page, 'front.png', 40, 40))
  await expect(photos(page).getByRole('listitem')).toHaveCount(1)
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('captions and replaces a photo offline', async ({ page, context }) => {
  await addVehicle(page, 'Daily')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)
  await page.getByRole('main').getByRole('link', { name: /Daily/ }).click()
  await add(page, await makePhoto(page, 'blurry.png', 40, 40))

  await page.getByRole('button', { name: 'View photo blurry.png' }).click()
  await page.getByLabel('Caption').fill('  Scratch on the door  ')
  await page.getByRole('button', { name: 'Save caption' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Caption saved.' })).toBeVisible()

  // A file that is not a photo is refused, and the photo stays.
  const replace = page.getByRole('dialog').getByLabel('Replace')
  await replace.setInputFiles({
    name: 'invoice.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4'),
  })
  await expect(page.getByRole('alert')).toContainText('invoice.pdf could not be used')
  await replace.setInputFiles(await makePhoto(page, 'sharp.png', 90, 60))
  await expect(page.getByRole('dialog', { name: 'Photo sharp.png' })).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)

  await page.reload()
  await expect(photos(page).getByRole('listitem')).toHaveCount(1)
  await expect(photos(page)).toContainText('Scratch on the door')
  await page.getByRole('button', { name: 'View photo Scratch on the door' }).click()
  await expect(page.getByLabel('Caption')).toHaveValue('Scratch on the door')
  const width = await page
    .getByRole('img', { name: 'Scratch on the door' })
    .evaluate(async (image: HTMLImageElement) => {
      await image.decode()
      return image.naturalWidth
    })
  expect(width).toBe(90)

  await page.getByLabel('Caption').fill('')
  await page.getByRole('button', { name: 'Save caption' }).click()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('button', { name: 'View photo sharp.png' })).toBeVisible()
})

test('releases a photo from memory when it is closed or replaced', async ({ page }) => {
  await page.addInitScript(() => {
    const urls = new Set<string>()
    const create = URL.createObjectURL.bind(URL)
    const revoke = URL.revokeObjectURL.bind(URL)
    URL.createObjectURL = (source: Blob | MediaSource) => {
      const url = create(source)
      urls.add(url)
      return url
    }
    URL.revokeObjectURL = (url) => {
      urls.delete(url)
      revoke(url)
    }
    Object.assign(window, { countObjectUrls: () => urls.size })
  })
  const countUrls = () =>
    page.evaluate(() => (window as unknown as { countObjectUrls: () => number }).countObjectUrls())

  await addVehicle(page, 'Daily')
  await page.getByRole('main').getByRole('link', { name: /Daily/ }).click()
  await add(page, await makePhoto(page, 'front.png', 40, 40))
  const thumbnail = page.getByRole('button', { name: 'View photo front.png' })
  await expect(thumbnail.locator('img')).toBeVisible()
  // Only the thumbnail is in use.
  await expect.poll(countUrls).toBe(1)

  for (let opened = 0; opened < 3; opened++) {
    await thumbnail.click()
    await expect(page.getByRole('img', { name: 'front.png' })).toBeVisible()
    await page.getByRole('button', { name: 'Close' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await expect.poll(countUrls).toBe(1)

  await thumbnail.click()
  await page.getByLabel('Replace').setInputFiles(await makePhoto(page, 'back.png', 60, 60))
  await expect(page.getByRole('img', { name: 'back.png' })).toBeVisible()
  await page.getByRole('button', { name: 'Close' }).click()
  await expect.poll(countUrls).toBe(1)
})
