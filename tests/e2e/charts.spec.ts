import { expect, type Page, test } from '@playwright/test'
import { addVehicle, chip } from './helpers'

async function addCheck(page: Page, date: string, odometer: string, brakes: string) {
  await page.goto('/#/checks/new')
  await page.getByLabel('Date').fill(date)
  await page.getByLabel('Odometer (km)').fill(odometer)
  await chip(page, 'Engine', 'Good').click()
  await chip(page, 'Brakes', brakes).click()
  await page.getByRole('button', { name: 'Save check' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Health checks' })).toBeVisible()
}

test('charts checks and issues offline, on the dashboard and their own page', async ({
  page,
  context,
}) => {
  await addVehicle(page, 'Daily')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)
  await page.goto('/#/')
  const trends = page.getByRole('region', { name: 'Trends' })
  await expect(page.getByRole('region', { name: 'Latest check' })).toBeVisible()
  await expect(trends).toHaveCount(0)

  await addCheck(page, '2025-01-01', '42000', 'Critical')
  await page.goto('/#/')
  await expect(trends).toContainText('Record checks on two different days')
  await addCheck(page, '2025-02-01', '43500', 'Good')
  await page.goto('/#/issues/new')
  await page.getByLabel('What is wrong?').fill('Squeal')
  await chip(page, 'Systems affected', 'Brakes').click()
  await chip(page, 'Severity', 'Low').click()
  await page.getByRole('button', { name: 'Save issue' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'My issues' })).toBeVisible()

  await page.goto('/#/')
  await page.reload()
  await expect(trends).toContainText(/43\D?500 km on/)
  await trends.getByRole('link', { name: 'See all charts' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Charts' })).toBeVisible()

  // The arrow keys start at the latest check and move back.
  const plot = page.getByRole('group', { name: /^Condition at each check/ })
  await plot.focus()
  await page.keyboard.press('ArrowRight')
  await expect(plot.getByRole('status')).toContainText('2Good')
  await page.keyboard.press('ArrowLeft')
  await expect(plot.getByRole('status')).toContainText('1Critical')
  await page.keyboard.press('Escape')
  await expect(plot.getByRole('status')).toBeEmpty()

  // Pointing near the left edge finds the first reading.
  const odometer = page.getByRole('group', { name: /^Odometer reading/ })
  await odometer.click({ position: { x: 5, y: 60 } })
  await expect(odometer.getByRole('status')).toContainText(/42\D?000 km/)

  const figure = page.getByRole('figure').filter({ hasText: 'Condition at each check' })
  await figure.getByText('Show as a table').click()
  await expect(figure.getByRole('row')).toHaveCount(3)
  await expect(figure.getByRole('row').nth(1).getByRole('cell')).toHaveText([/2025/, '1', '0', '1', '5'])
  await expect(
    page.getByRole('figure').filter({ hasText: 'Issues by system' }).getByRole('listitem'),
  ).toHaveText(['Brakes1'])
})

test('fits a narrow phone with many checks, and explains an empty page', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await addVehicle(page, 'Daily')
  await page.goto('/#/charts')
  await expect(page.getByText('Nothing to show yet')).toBeVisible()
  for (const month of ['01', '02', '03', '04', '05', '06']) {
    await addCheck(page, `2025-${month}-01`, `${9999900 + Number(month)}`, 'Needs attention')
  }
  await page.goto('/#/charts')
  await expect(page.getByRole('figure')).toHaveCount(3)
  const plot = page.getByRole('group', { name: /^Odometer reading/ })
  for (const x of [2, 0.5]) {
    const box = (await plot.boundingBox())!
    await plot.click({ position: { x: x === 2 ? box.width - 2 : 2, y: 40 } })
    await expect(plot.getByRole('status')).not.toBeEmpty()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  }
})
