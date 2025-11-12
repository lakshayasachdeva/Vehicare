import { expect, test } from '@playwright/test'

test('adds a vehicle offline and keeps it after a refresh', async ({ page, context }) => {
  await page.goto('/#/vehicles')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)

  await page.getByRole('link', { name: 'Add your first vehicle' }).click()
  await page.getByLabel('Vehicle name').fill('  Daily  ')
  await page.getByLabel('Make').fill('Honda')
  await page.getByLabel('Model').fill('City')
  await page.getByLabel('Year').fill('2019')
  await page.getByLabel('Registration').fill('TEST 123')
  await page.getByLabel('Fuel type').selectOption('Petrol')
  await page.getByLabel('Current odometer').fill('42000')
  await page.getByRole('button', { name: 'Save vehicle' }).click()

  const row = page.getByRole('main').getByRole('listitem')
  for (const reload of [false, true]) {
    if (reload) await page.reload()
    await expect(row).toHaveCount(1)
    await expect(row.getByRole('heading')).toHaveText('Daily')
    await expect(row).toContainText('2019 Honda City')
    await expect(row).toContainText('TEST 123 · Petrol')
    await expect(row).toContainText(/42.?000 km/)
  }
})

test('refuses missing or impossible details', async ({ page }) => {
  await page.goto('/#/vehicles/new')
  const save = page.getByRole('button', { name: 'Save vehicle' })
  const isValid = (label: string) =>
    page.getByLabel(label).evaluate((input: HTMLInputElement) => input.checkValidity())

  await page.getByLabel('Vehicle name').fill('   ')
  await page.getByLabel('Year').fill('1200')
  await page.getByLabel('Current odometer').fill('-5')
  await save.click()

  for (const label of ['Vehicle name', 'Make', 'Year', 'Fuel type', 'Current odometer']) {
    expect(await isValid(label), label).toBe(false)
  }
  await page.getByRole('link', { name: 'Cancel' }).click()
  await expect(page.getByText('No vehicles yet')).toBeVisible()
})
