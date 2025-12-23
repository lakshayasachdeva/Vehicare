import { expect, type Page, test } from '@playwright/test'
import { addVehicle } from './helpers'

const choose = (page: Page, system: string, condition: string) =>
  page.getByRole('group', { name: system }).getByText(condition, { exact: true }).click()

test('records a check offline and keeps it after a refresh', async ({ page, context }) => {
  await addVehicle(page, 'Daily')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)

  await page.getByRole('link', { name: 'Checks', exact: true }).click()
  await page.getByRole('link', { name: 'Start a check' }).click()
  await expect(page.getByLabel('Odometer (km)')).toHaveValue('42000')
  await page.getByLabel('Date').fill('2025-01-05')
  await page.getByLabel('Odometer (km)').fill('42600')
  await choose(page, 'Engine', 'Good')
  await choose(page, 'Brakes', 'Critical')
  await page.getByLabel('Brakes note').fill('Grinding noise')
  await choose(page, 'Tyres', 'Needs attention')
  await page.getByLabel('Overall notes').fill('Checked after a long drive')
  await page.getByRole('button', { name: 'Save check' }).click()

  const row = page.getByRole('main').getByRole('listitem')
  for (const reload of [false, true]) {
    if (reload) await page.reload()
    await expect(row).toHaveCount(1)
    await expect(row).toContainText('1 critical · 1 needs attention · 1 good · 4 not checked')
    await expect(row).toContainText(/42.?600 km/)
  }

  // The higher reading carries over to the vehicle.
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click()
  await expect(page.getByRole('main')).toContainText(/42.?600 km/)
})

test('does not save an empty check or a future date', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await page.goto('/#/checks/new')
  const save = page.getByRole('button', { name: 'Save check' })

  await save.click()
  await expect(page.getByRole('alert')).toContainText('at least one system')

  await choose(page, 'Engine', 'Good')
  await expect(page.getByRole('alert')).toHaveCount(0)
  const date = page.getByLabel('Date')
  await date.fill('2999-01-01')
  expect(await date.evaluate((input: HTMLInputElement) => input.checkValidity())).toBe(false)
  await save.click()
  await expect(page.getByRole('heading', { level: 1, name: 'New health check' })).toBeVisible()
})

test('can be filled in with the keyboard', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await page.goto('/#/checks/new')
  const engine = page.getByRole('group', { name: 'Engine' })
  await engine.getByRole('radio', { name: 'Not checked' }).focus()
  await page.keyboard.press('ArrowLeft')
  await expect(engine.getByRole('radio', { name: 'Critical' })).toBeChecked()
})

test('keeps each vehicle\'s checks separate', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await addVehicle(page, 'Weekend')
  await page.goto('/#/checks/new')
  await choose(page, 'Engine', 'Good')

  // Switching vehicle part-way starts a fresh form.
  await page.getByLabel('Selected vehicle').selectOption('Weekend')
  const engine = page.getByRole('group', { name: 'Engine' })
  await expect(engine.getByRole('radio', { name: 'Not checked' })).toBeChecked()
  await choose(page, 'Lights', 'Good')
  await page.getByRole('button', { name: 'Save check' }).click()

  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1)
  await page.getByLabel('Selected vehicle').selectOption('Daily')
  await expect(page.getByText('No health checks yet')).toBeVisible()
})
