import { expect, type Page, test } from '@playwright/test'

async function addVehicle(page: Page, name: string) {
  await page.goto('/#/vehicles/new')
  await page.getByLabel('Vehicle name').fill(name)
  await page.getByLabel('Make').fill('Honda')
  await page.getByLabel('Model').fill('City')
  await page.getByLabel('Year').fill('2019')
  await page.getByLabel('Fuel type').selectOption('Petrol')
  await page.getByLabel('Current odometer').fill('42000')
  await page.getByRole('button', { name: 'Save vehicle' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'My vehicles' })).toBeVisible()
}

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

test('edits a vehicle from its profile', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await page.getByRole('link', { name: /Daily/ }).click()
  await page.getByRole('link', { name: 'Edit vehicle' }).click()

  // The form starts from the saved details.
  await expect(page.getByLabel('Make')).toHaveValue('Honda')
  await expect(page.getByLabel('Fuel type')).toHaveValue('petrol')
  await page.getByLabel('Vehicle name').fill('Family car')
  await page.getByLabel('Year').fill('')
  await page.getByLabel('Current odometer').fill('43500')
  await page.getByRole('button', { name: 'Save vehicle' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Family car' })).toBeVisible()
  await page.reload()
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1, name: 'Family car' })).toBeVisible()
  await expect(main).toContainText(/43.?500 km/)
  await expect(main).toContainText('YearNot added')
})

test('deletes a vehicle only after confirmation', async ({ page }) => {
  await addVehicle(page, 'Keep me')
  await addVehicle(page, 'Sold car')
  await page.getByRole('link', { name: /Sold car/ }).click()
  const profile = page.url()
  const dialog = page.getByRole('dialog', { name: 'Delete Sold car?' })
  const open = () => page.getByRole('main').getByRole('button', { name: 'Delete vehicle' }).click()

  await open()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
  await open()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('heading', { level: 1, name: 'Sold car' })).toBeVisible()

  await open()
  await dialog.getByRole('button', { name: 'Delete vehicle' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'My vehicles' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(1)
  await expect(page.getByRole('main')).toContainText('Keep me')

  await page.goto(profile)
  await expect(page.getByRole('heading', { name: 'Vehicle not found' })).toBeVisible()
})
