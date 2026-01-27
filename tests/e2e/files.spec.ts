import { readFile } from 'node:fs/promises'
import { expect, type Page, test } from '@playwright/test'
import { addVehicle } from './helpers'

const section = (page: Page) => page.getByRole('region', { name: 'Photos and files' })

const pdf = (name: string, size = 100) => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4\n'.padEnd(size, 'x')),
})

async function openVehicle(page: Page) {
  await addVehicle(page, 'Daily')
  await page.getByRole('main').getByRole('link', { name: /Daily/ }).click()
  await expect(section(page)).toBeVisible()
}

const add = (page: Page, ...files: ReturnType<typeof pdf>[]) =>
  section(page).getByLabel('Add files').setInputFiles(files)

test('stores a PDF unchanged, offline, until it is deleted', async ({ page, context }) => {
  await openVehicle(page)
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)
  const invoice = pdf('invoice.pdf', 300_000)
  await add(page, invoice)
  const files = section(page).getByRole('listitem')
  await expect(files).toContainText('293 KB')

  await page.reload()
  await files.getByRole('button', { name: /invoice.pdf/ }).click()
  const viewer = page.getByRole('dialog', { name: 'File invoice.pdf' })
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    viewer.getByRole('link', { name: 'Save a copy' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('invoice.pdf')
  expect((await readFile(await download.path())).equals(invoice.buffer)).toBe(true)

  // Replacing swaps the contents and the name.
  await viewer.getByLabel('Replace').setInputFiles(pdf('corrected.pdf', 500_000))
  const replaced = page.getByRole('dialog', { name: 'File corrected.pdf' })
  await expect(replaced).toContainText('488 KB')
  await expect(files).toHaveCount(1)

  await replaced.getByRole('button', { name: 'Delete file' }).click()
  await page
    .getByRole('dialog', { name: 'Delete this file?' })
    .getByRole('button', { name: 'Delete file' })
    .click()
  await expect(files).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('adds the good files and explains each one it refuses', async ({ page }) => {
  await openVehicle(page)
  await add(
    page,
    pdf('too-big.pdf', 10 * 1024 * 1024 + 1),
    { ...pdf('fake.pdf'), buffer: Buffer.from('hello') },
    { ...pdf('notes.txt'), mimeType: 'text/plain' },
    pdf('good.pdf'),
  )
  await expect(section(page).getByRole('listitem')).toHaveCount(1)
  await expect(section(page).getByRole('listitem')).toContainText('good.pdf')
  const alert = page.getByRole('alert')
  await expect(alert).toContainText('too-big.pdf could not be added. PDFs can be up to 10 MB.')
  await expect(alert).toContainText('fake.pdf could not be added. It is damaged')
  await expect(alert).toContainText('notes.txt could not be added. Choose a photo or a PDF.')
})

test('says so when storage is full, and keeps what was already saved', async ({ page }) => {
  await openVehicle(page)
  await add(page, pdf('before.pdf'))
  const files = section(page).getByRole('listitem')
  await expect(files).toHaveCount(1)

  // Chrome does not enforce a simulated storage limit on database writes, so
  // fail the save of the contents with the error a full disk would give.
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.add
    IDBObjectStore.prototype.add = function (...args) {
      if (this.name === 'attachmentData') throw new DOMException('Full', 'QuotaExceededError')
      return original.apply(this, args)
    }
  })
  await add(page, pdf('invoice.pdf'))
  await expect(page.getByRole('alert')).toContainText('not enough storage left')
  await expect(files).toHaveCount(1)

  // Reloading removes the simulated failure. Nothing was half-saved, and there is room again.
  await page.reload()
  await expect(files).toHaveCount(1)
  await add(page, pdf('invoice.pdf'))
  await expect(files).toHaveCount(2)
  await expect(page.getByRole('alert')).toHaveCount(0)
})
