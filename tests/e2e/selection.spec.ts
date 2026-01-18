import { expect, test } from '@playwright/test'
import { addVehicle } from './helpers'

test('guides a first-time user from the dashboard to their first vehicle', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByLabel('Selected vehicle')).toHaveCount(0)
  await page.getByRole('link', { name: 'Add your first vehicle' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Add vehicle' })).toBeVisible()
})

test('switches vehicles and remembers the choice after a refresh', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await addVehicle(page, 'Weekend')
  const switcher = page.getByLabel('Selected vehicle')
  const shown = page.getByRole('main').getByRole('heading', { level: 2 }).first()
  await expect(switcher.locator('option:checked')).toHaveText('Daily')

  await page.getByRole('link', { name: 'Dashboard', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  await expect(shown).toHaveText('Daily')
  await switcher.selectOption('Weekend')
  await expect(shown).toHaveText('Weekend')
  await page.reload()
  await expect(shown).toHaveText('Weekend')
  await expect(switcher.locator('option:checked')).toHaveText('Weekend')

  // On a profile, switching opens the other vehicle's profile.
  await page.getByRole('main').getByRole('link', { name: /Weekend/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Weekend' })).toBeVisible()
  await switcher.selectOption('Daily')
  await expect(page.getByRole('heading', { level: 1, name: 'Daily' })).toBeVisible()
})

test('a long vehicle name does not push the header off screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await addVehicle(page, 'The very long name of a much loved family car 1234567890')
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
  await expect(page.getByRole('link', { name: 'Settings' })).toBeInViewport({ ratio: 1 })
})
