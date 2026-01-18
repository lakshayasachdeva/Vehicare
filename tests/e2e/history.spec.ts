import { expect, test } from '@playwright/test'
import { addVehicle, chip } from './helpers'

test('shows checks and issues on one timeline, offline', async ({ page, context }) => {
  await addVehicle(page, 'Daily')
  await addVehicle(page, 'Weekend')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)

  await page.goto('/#/history')
  await expect(page.getByText('No history yet')).toBeVisible()

  await page.goto('/#/issues/new')
  await page.getByLabel('What is wrong?').fill('Squeal when braking')
  await chip(page, 'Systems affected', 'Brakes').click()
  await chip(page, 'Severity', 'Critical').click()
  await page.getByLabel('Date noticed').fill('2025-01-04')
  await page.getByRole('button', { name: 'Save issue' }).click()
  await page.getByRole('link', { name: /Squeal/ }).click()
  await chip(page, 'Status', 'Resolved').click()
  await page.getByLabel('Note').fill('New pads fitted')
  await page.getByRole('button', { name: 'Save update' }).click()
  await expect(page.getByText('Open → Resolved')).toBeVisible()

  await page.goto('/#/checks/new')
  await page.getByLabel('Date').fill('2025-01-02')
  await chip(page, 'Engine', 'Good').click()
  await page.getByRole('button', { name: 'Save check' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Health checks' })).toBeVisible()

  // Newest first: today's update, then the report, then the earlier check.
  await page.getByRole('link', { name: 'History', exact: true }).click()
  await page.reload()
  const system = (name: string) =>
    page.getByRole('main').getByRole('listitem').filter({ has: page.getByRole('heading', { name }) })
  await expect(system('Engine')).toContainText('Good')
  await expect(system('Brakes')).toContainText('Not checked')
  // The only brake issue is resolved, so it is not counted.
  await expect(system('Brakes')).not.toContainText('unresolved')

  const entries = page.getByRole('main').getByRole('link')
  await expect(entries).toHaveCount(3)
  await expect(entries.nth(0)).toContainText('Open → Resolved')
  await expect(entries.nth(0)).toContainText('New pads fitted')
  await expect(entries.nth(1)).toContainText('Issue reported')
  await expect(entries.nth(1)).toContainText('Critical · Now resolved')
  await expect(entries.nth(2)).toContainText('Health check')

  // The filter survives opening a record and coming back.
  await chip(page, 'Show in history', 'Checks').click()
  await expect(entries).toHaveCount(1)
  await entries.click()
  await expect(page.getByRole('link', { name: 'Edit check' })).toBeVisible()
  await page.goBack()
  await expect(entries).toHaveCount(1)
  await chip(page, 'Show in history', 'Issues').click()
  await expect(entries).toHaveCount(2)

  await page.getByLabel('Selected vehicle').selectOption('Weekend')
  await expect(page.getByText('No history yet')).toBeVisible()
})
