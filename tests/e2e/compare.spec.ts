import { expect, type Page, test } from '@playwright/test'
import { addVehicle, chip } from './helpers'

async function addCheck(
  page: Page,
  check: { date: string; odometer: string; brakes: string; note: string; notes: string },
) {
  await page.goto('/#/checks/new')
  await page.getByLabel('Date').fill(check.date)
  await page.getByLabel('Odometer (km)').fill(check.odometer)
  await chip(page, 'Engine', 'Good').click()
  await chip(page, 'Brakes', check.brakes).click()
  await page.getByLabel('Brakes note').fill(check.note)
  await page.getByLabel('Overall notes').fill(check.notes)
  await page.getByRole('button', { name: 'Save check' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Health checks' })).toBeVisible()
}

test('compares two checks offline', async ({ page, context }) => {
  await addVehicle(page, 'Daily')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)
  await addCheck(page, {
    date: '2025-01-01',
    odometer: '42000',
    brakes: 'Critical',
    note: 'Grinding',
    notes: 'Before the trip',
  })
  await expect(page.getByRole('link', { name: 'Compare checks' })).toHaveCount(0)
  await addCheck(page, {
    date: '2025-02-01',
    odometer: '43500',
    brakes: 'Needs attention',
    note: 'Quieter now',
    notes: 'After the trip',
  })
  await addCheck(page, {
    date: '2025-03-01',
    odometer: '44000',
    brakes: 'Good',
    note: 'New pads',
    notes: 'Serviced',
  })

  await page.getByRole('link', { name: 'Compare checks' }).click()
  const section = (name: string) => page.getByRole('region', { name })
  const brakes = section('Systems').getByRole('listitem').filter({ hasText: 'Brakes' })
  const engine = section('Systems').getByRole('listitem').filter({ hasText: 'Engine' })

  // Starts with the latest two.
  await expect(brakes).toContainText('Improved')
  await expect(brakes).toContainText('Quieter now')
  await expect(brakes).toContainText('New pads')
  await expect(engine).toContainText('No change')
  await expect(section('Summary')).toContainText('1 improved · 0 worse')
  await expect(section('Summary')).toContainText('28 days')
  await expect(section('Summary')).toContainText(/500 km/)
  await expect(section('Overall notes')).toContainText('After the trip')
  await expect(section('Recurring problems')).toContainText('Problem in 2 of 3 checks')

  // A different choice is kept after a refresh.
  const earlier = page.getByLabel('Earlier check')
  const oldest = await earlier.locator('option').last().getAttribute('value')
  await earlier.selectOption(oldest)
  await expect(brakes).toContainText('Grinding')
  await page.reload()
  await expect(brakes).toContainText('Grinding')
  await expect(section('Summary')).toContainText('59 days')
})

const simpleCheck = (date: string, brakes: string) => ({
  date,
  odometer: '42000',
  brakes,
  note: '',
  notes: '',
})

test('asks for another check when there are not two to compare', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await page.goto('/#/checks/compare')
  await expect(page.getByText('Two checks are needed')).toBeVisible()
  await addCheck(page, simpleCheck('2025-01-01', 'Good'))
  await page.goto('/#/checks/compare')
  await expect(page.getByText('Two checks are needed')).toBeVisible()
  await page.getByRole('link', { name: 'Start a check' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'New health check' })).toBeVisible()
})

test('still compares when a chosen check has been deleted', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await addCheck(page, simpleCheck('2025-01-01', 'Critical'))
  await addCheck(page, simpleCheck('2025-02-01', 'Good'))
  const systems = page.getByRole('region', { name: 'Systems' })
  for (const query of ['from=gone', 'to=gone', 'from=gone&to=gone']) {
    await page.goto(`/#/checks/compare?${query}`)
    await expect(systems.getByRole('listitem').filter({ hasText: 'Brakes' })).toContainText(
      'Improved',
    )
  }
})

test('puts the checks in date order, whichever way round they are chosen', async ({ page }) => {
  await addVehicle(page, 'Daily')
  await addCheck(page, { ...simpleCheck('2025-01-01', 'Critical'), odometer: '42000' })
  await addCheck(page, { ...simpleCheck('2025-02-01', 'Needs attention'), odometer: '43000' })
  await addCheck(page, { ...simpleCheck('2025-03-01', 'Good'), odometer: '44500' })
  await page.goto('/#/checks/compare')
  const earlier = page.getByLabel('Earlier check')
  const later = page.getByLabel('Later check')
  const summary = page.getByRole('region', { name: 'Summary' })
  const expectImproved = async (days: string, distance: RegExp) => {
    await expect(summary).toContainText('1 improved · 0 worse')
    await expect(summary.getByRole('definition').nth(1)).toHaveText(days)
    await expect(summary.getByRole('definition').nth(3)).toHaveText(distance)
  }
  const february = await earlier.inputValue()
  const march = await later.inputValue()

  // Choosing January as the later check makes it the earlier one.
  const january = (await later.locator('option').last().getAttribute('value'))!
  await later.selectOption(january)
  await expect(earlier).toHaveValue(january)
  await expect(later).toHaveValue(february)
  await expectImproved('31 days', /^1\D?000 km$/)

  // Choosing March as the earlier check makes it the later one.
  await earlier.selectOption(march)
  await expect(earlier).toHaveValue(february)
  await expect(later).toHaveValue(march)
  await expectImproved('28 days', /^1\D?500 km$/)

  // Links saved with the checks reversed, or with the same check twice, work too.
  await page.goto(`/#/checks/compare?from=${march}&to=${january}`)
  await expect(later).toHaveValue(march)
  await expectImproved('59 days', /^2\D?500 km$/)
  await page.goto(`/#/checks/compare?from=${march}&to=${march}`)
  await expect(earlier).toHaveValue(february)
  await expectImproved('28 days', /^1\D?500 km$/)
})
