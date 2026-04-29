import { readFile } from 'node:fs/promises'
import { expect, type Page, test } from '@playwright/test'
import { addVehicle, chip } from './helpers'

async function downloadBackup(page: Page) {
  await page.goto('/#/settings')
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download backup' }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/^automotivepulse-\d{4}-\d\d-\d\d\.zip$/)
  return {
    name: download.suggestedFilename(),
    mimeType: 'application/zip',
    buffer: await readFile(await download.path()),
  }
}

test('restores vehicles, checks and photos offline from a backup file', async ({
  page,
  context,
}) => {
  await addVehicle(page, 'Daily')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)
  await page.goto('/#/checks/new')
  await chip(page, 'Engine', 'Good').click()
  await page.getByRole('button', { name: 'Save check' }).click()
  await page.getByRole('main').getByRole('listitem').getByRole('link').click()
  await page.getByLabel('Add files').setInputFiles('public/icons/icon-512.png')
  await expect(page.getByRole('button', { name: 'View photo icon-512.png' })).toBeVisible()
  const checkUrl = page.url()

  const backup = await downloadBackup(page)
  await expect(page.getByText('Last backup:')).toBeVisible()

  // Lose the original and add something newer, which the restore should replace.
  await page.goto('/#/vehicles')
  await page.getByRole('main').getByRole('link', { name: /Daily/ }).click()
  await page.getByRole('button', { name: 'Delete vehicle' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete vehicle' }).click()
  await expect(page.getByText('No vehicles yet')).toBeVisible()
  await addVehicle(page, 'Replacement')

  await page.goto('/#/settings')
  await page.getByLabel('Choose backup file').setInputFiles(backup)
  const restore = page.getByRole('region', { name: 'Restore' })
  await expect(restore.getByRole('definition').nth(1)).toHaveText('Daily')
  await restore.getByRole('button', { name: 'Restore this backup' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByLabel('Selected vehicle').locator('option')).toHaveText(['Replacement'])

  await restore.getByRole('button', { name: 'Restore this backup' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Replace everything' }).click()
  await expect(restore.getByText('Your backup has been restored.')).toBeVisible()

  await page.reload()
  await expect(page.getByLabel('Selected vehicle').locator('option')).toHaveText(['Daily'])
  await page.goto(checkUrl)
  await page.getByRole('button', { name: 'View photo icon-512.png' }).click()
  const width = await page
    .getByRole('img', { name: 'icon-512.png' })
    .evaluate(async (image: HTMLImageElement) => {
      await image.decode()
      return image.naturalWidth
    })
  expect(width).toBe(512)
})

test('refuses a file that is not a backup and changes nothing', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await page.goto('/#/settings')
  await page.getByLabel('Choose backup file').setInputFiles({
    name: 'holiday.zip',
    mimeType: 'application/zip',
    buffer: Buffer.from('not a zip'),
  })
  await expect(page.getByRole('alert')).toContainText('not an AutomotivePulse backup')
  await expect(page.getByRole('button', { name: 'Restore this backup' })).toHaveCount(0)
  await expect(page.getByLabel('Selected vehicle').locator('option')).toHaveText(['Daily'])
})

test('reminds after 30 days without a backup, until one is made', async ({ page }) => {
  await addVehicle(page, 'Daily')
  const reminder = page.getByText('You have not made a backup')
  await page.goto('/#/')
  await expect(page.getByRole('region', { name: 'Issues' })).toBeVisible()
  await expect(reminder).toHaveCount(0)

  await page.clock.setFixedTime(Date.now() + 31 * 24 * 60 * 60 * 1000)
  await page.reload()
  await expect(reminder).toBeVisible()
  await downloadBackup(page)
  await expect(page.getByText('Last backup:')).toBeVisible()
  await page.goto('/#/')
  await expect(page.getByRole('region', { name: 'Issues' })).toBeVisible()
  await expect(reminder).toHaveCount(0)
})

test('previews and restores a backup without vehicles', async ({ page }) => {
  const backup = await downloadBackup(page)
  await addVehicle(page, 'Daily')
  await page.goto('/#/settings')
  await page.getByLabel('Choose backup file').setInputFiles(backup)
  const restore = page.getByRole('region', { name: 'Restore' })
  await expect(restore.getByRole('definition').nth(1)).toHaveText('None')

  await restore.getByRole('button', { name: 'Restore this backup' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Replace everything' }).click()
  await expect(restore.getByText('Your backup has been restored.')).toBeVisible()
  await page.goto('/#/vehicles')
  await expect(page.getByText('No vehicles yet')).toBeVisible()
})
