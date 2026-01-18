import { expect, type Page, test } from '@playwright/test'
import { addVehicle, chip } from './helpers'

async function reportIssue(page: Page, title: string, severity: string) {
  await page.goto('/#/issues/new')
  await page.getByLabel('What is wrong?').fill(title)
  await chip(page, 'Systems affected', 'Brakes').click()
  await chip(page, 'Severity', severity).click()
  await page.getByRole('button', { name: 'Save issue' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'My issues' })).toBeVisible()
}

async function addCheck(page: Page, date: string, engine: string) {
  await page.goto('/#/checks/new')
  await page.getByLabel('Date').fill(date)
  await chip(page, 'Engine', engine).click()
  await page.getByRole('button', { name: 'Save check' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Health checks' })).toBeVisible()
}

test('sums up the selected vehicle', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await addVehicle(page, 'Weekend')
  await page.goto('/#/')
  const section = (name: string) => page.getByRole('region', { name })
  const counts = section('Issues').getByRole('definition')
  await expect(section('Latest check')).toContainText('No health checks yet')
  await expect(counts).toHaveText(['0', '0'])
  await expect(section('Recent activity')).toHaveCount(0)

  await addCheck(page, '2025-02-01', 'Critical')
  // Recorded later but for an earlier day, so it is not the latest.
  await addCheck(page, '2025-01-01', 'Good')
  await reportIssue(page, 'Pads worn', 'Critical')
  await reportIssue(page, 'Dusty wheels', 'Low')
  await reportIssue(page, 'Old noise', 'Critical')
  await page.getByRole('link', { name: /Old noise/ }).click()
  await chip(page, 'Status', 'Resolved').click()
  await page.getByRole('button', { name: 'Save update' }).click()
  await expect(page.getByText('Open → Resolved')).toBeVisible()

  await page.goto('/#/')
  await page.reload()
  await expect(section('Latest check')).toContainText('1 critical')
  await expect(counts).toHaveText(['2', '1'])
  const issues = section('Issues').getByRole('listitem')
  await expect(issues).toHaveCount(2)
  await expect(issues.first()).toContainText('Pads worn')
  // Six things have happened; only the latest five are shown.
  const activity = section('Recent activity').getByRole('link').filter({ hasNotText: 'See full' })
  await expect(activity).toHaveCount(5)
  await expect(activity.first()).toContainText('Open → Resolved')

  await page.getByLabel('Selected vehicle').selectOption('Weekend')
  await expect(counts).toHaveText(['0', '0'])
  await expect(section('Recent activity')).toHaveCount(0)
})
