import { expect, type Page, test } from '@playwright/test'
import { addVehicle } from './helpers'

const chip = (page: Page, group: string, label: string) =>
  page.getByRole('group', { name: group }).getByText(label, { exact: true })

const heading = (page: Page, name: string) => page.getByRole('heading', { level: 1, name })

async function reportIssue(page: Page, title: string) {
  await page.goto('/#/issues/new')
  await page.getByLabel('What is wrong?').fill(title)
  await chip(page, 'Systems affected', 'Brakes').click()
  await chip(page, 'Systems affected', 'Other').click()
  await chip(page, 'Severity', 'Critical').click()
  await page.getByLabel('Description').fill('Worse in the rain')
  await page.getByRole('button', { name: 'Save issue' }).click()
  await expect(heading(page, 'My issues')).toBeVisible()
}

const openIssue = (page: Page, title: string) =>
  page.getByRole('main').getByRole('link', { name: new RegExp(title) }).click()

test('tracks an issue offline from report to resolved', async ({ page, context }) => {
  await addVehicle(page, 'Daily')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)
  await reportIssue(page, 'Squeal when braking')

  const main = page.getByRole('main')
  await expect(main.getByRole('listitem')).toContainText('Brakes, Other')
  await openIssue(page, 'Squeal when braking')
  await expect(main).toContainText('Worse in the rain')

  const history = main.getByRole('listitem')
  await expect(history).toHaveCount(1)
  await chip(page, 'Status', 'Investigating').click()
  await page.getByLabel('Note').fill('Booked at the garage')
  await page.getByRole('button', { name: 'Save update' }).click()
  await expect(history).toHaveCount(2)
  // The form is ready for the next update.
  await expect(page.getByLabel('Note')).toHaveValue('')
  await chip(page, 'Status', 'Resolved').click()
  await page.getByRole('button', { name: 'Save update' }).click()
  await expect(history).toHaveCount(3)

  await page.reload()
  await expect(history).toHaveCount(3)
  await expect(history.nth(0)).toContainText('Investigating → Resolved')
  await expect(history.nth(1)).toContainText('Open → Investigating')
  await expect(history.nth(1)).toContainText('Booked at the garage')
  await expect(history.nth(2)).toContainText('Issue reported')
  await expect(main.getByRole('definition').first()).toContainText('Resolved on')
})

test('refuses incomplete issues and empty updates', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await page.goto('/#/issues/new')
  const save = page.getByRole('button', { name: 'Save issue' })
  await page.getByLabel('What is wrong?').fill('Rattle')
  await save.click()
  // No severity chosen yet, so the browser stops the form.
  await expect(heading(page, 'Report an issue')).toBeVisible()
  await chip(page, 'Severity', 'Low').click()
  await save.click()
  await expect(page.getByRole('alert')).toContainText('at least one system')
  await chip(page, 'Systems affected', 'Engine').click()
  await save.click()

  await openIssue(page, 'Rattle')
  await page.getByRole('button', { name: 'Save update' }).click()
  await expect(page.getByRole('alert')).toContainText('Write a note')
})

test('filters by status and keeps the filter when going back', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await reportIssue(page, 'Still broken')
  await reportIssue(page, 'All fixed')
  await openIssue(page, 'All fixed')
  await chip(page, 'Status', 'Resolved').click()
  await page.getByRole('button', { name: 'Save update' }).click()
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(2)
  await page.goto('/#/issues')

  const rows = page.getByRole('main').getByRole('listitem')
  await expect(rows).toHaveCount(2)
  await chip(page, 'Show issues by status', 'Resolved').click()
  await expect(rows).toHaveCount(1)
  await openIssue(page, 'All fixed')
  await expect(heading(page, 'All fixed')).toBeVisible()
  await page.goBack()
  await expect(rows).toHaveCount(1)
  await expect(rows).toContainText('All fixed')
  await chip(page, 'Show issues by status', 'Investigating').click()
  await expect(page.getByText('No investigating issues.')).toBeVisible()
})

test('edits an issue, and deletes it only after confirmation', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await reportIssue(page, 'Squeal')
  await openIssue(page, 'Squeal')
  await page.getByRole('link', { name: 'Edit issue' }).click()
  await expect(page.getByLabel('Description')).toHaveValue('Worse in the rain')
  await expect(page.getByRole('checkbox', { name: 'Brakes' })).toBeChecked()
  await expect(page.getByRole('radio', { name: 'Critical' })).toBeChecked()
  await page.getByLabel('What is wrong?').fill('Brake noise')
  await chip(page, 'Systems affected', 'Other').click()
  await page.getByRole('button', { name: 'Save issue' }).click()
  await expect(heading(page, 'Brake noise')).toBeVisible()
  await expect(page.getByRole('main')).not.toContainText('Brakes, Other')

  const opened = page.url()
  const dialog = page.getByRole('dialog')
  const open = () => page.getByRole('main').getByRole('button', { name: 'Delete issue' }).click()
  await open()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
  await open()
  await dialog.getByRole('button', { name: 'Delete issue' }).click()
  await expect(page.getByText('No issues recorded')).toBeVisible()
  await page.goto(opened)
  await expect(heading(page, 'Issue not found')).toBeVisible()
})

test('switching vehicle leaves an issue that belongs to the other one', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await addVehicle(page, 'Weekend')
  await reportIssue(page, 'Squeal')
  await openIssue(page, 'Squeal')
  await expect(heading(page, 'Squeal')).toBeVisible()
  await page.getByLabel('Selected vehicle').selectOption('Weekend')
  await expect(page.getByText('No issues recorded')).toBeVisible()
})

test('fits a narrow phone, even with a long unbroken title', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await addVehicle(page, 'Daily')
  await reportIssue(page, 'x'.repeat(100))
  await openIssue(page, 'xxx')
  await expect(page.getByRole('button', { name: 'Save update' })).toBeVisible()

  const tooWide = await page.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll('main label')]
      .filter((element) => element.scrollWidth > element.clientWidth)
      .map((element) => element.textContent?.slice(0, 40)),
  )
  expect(tooWide).toEqual([])
})
