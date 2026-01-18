import { expect, type Page } from '@playwright/test'

export async function addVehicle(page: Page, name: string) {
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

/** One option in a named group of chips. */
export const chip = (page: Page, group: string, label: string) =>
  page.getByRole('group', { name: group }).getByText(label, { exact: true })
