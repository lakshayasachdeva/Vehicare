import { expect, test } from '@playwright/test'

const pages = [
  ['Checks', 'Health checks'],
  ['Issues', 'My issues'],
  ['History', 'Vehicle history'],
  ['Vehicles', 'My vehicles'],
  ['Settings', 'Settings'],
  ['Dashboard', 'Dashboard'],
] as const

test('opens and navigates without a network, and contacts no other origin', async ({
  page,
  context,
  baseURL,
}) => {
  const external: string[] = []
  const errors: string[] = []
  context.on('request', (request) => {
    if (/^https?:/.test(request.url()) && !request.url().startsWith(baseURL!)) {
      external.push(request.url())
    }
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/')
  await expect(page.getByText('Ready to use offline')).toBeVisible()

  await context.setOffline(true)
  // Prove the network really is down before trusting the reload.
  expect(await page.evaluate(() => fetch('./not-cached').then(() => true, () => false))).toBe(false)
  errors.length = 0

  await page.reload()
  for (const [link, heading] of pages) {
    await page.getByRole('link', { name: link, exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
  }

  expect(external).toEqual([])
  expect(errors).toEqual([])
})

test('creates the local database, which survives a refresh', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open('automotivepulse')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const tx = open.result.transaction('settings', 'readwrite')
          tx.objectStore('settings').put({ key: 'selectedVehicleId', value: 'v1' })
          tx.oncomplete = () => (open.result.close(), resolve())
          tx.onerror = () => reject(tx.error)
        }
      }),
  )
  await page.reload()

  const stored = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const open = indexedDB.open('automotivepulse')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const get = open.result.transaction('settings').objectStore('settings').get('selectedVehicleId')
          get.onsuccess = () => resolve(get.result)
          get.onerror = () => reject(get.error)
        }
      }),
  )
  expect(stored).toEqual({ key: 'selectedVehicleId', value: 'v1' })
})
