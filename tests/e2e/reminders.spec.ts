import { expect, type Page, test } from '@playwright/test'
import { addVehicle, chip } from './helpers'

async function addReminder(page: Page, title: string, fields: Record<string, string>) {
  await page.goto('/#/reminders/new')
  await page.getByLabel('What is due?').fill(title)
  for (const [label, value] of Object.entries(fields)) await page.getByLabel(label).fill(value)
  await page.getByRole('button', { name: 'Save reminder' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Reminders' })).toBeVisible()
}

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2025, 5, 15, 12))
  await addVehicle(page, 'Daily')
})

test('shows what is due offline, and sets the next one when done', async ({ page, context }) => {
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await context.setOffline(true)
  await addReminder(page, 'Service', { 'Due date': '2025-12-01' })
  await addReminder(page, 'Insurance renewal', {
    'Due date': '2025-06-20',
    'Repeat every (months)': '12',
  })

  await page.goto('/#/')
  await page.reload()
  const reminders = page.getByRole('region', { name: 'Reminders' }).getByRole('listitem')
  await expect(reminders).toHaveCount(2)
  await expect(reminders.first()).toContainText('Insurance renewal')
  await expect(reminders.first()).toContainText('Due soon')
  await expect(reminders.last()).toContainText('Upcoming')

  await reminders.first().getByRole('link').click()
  await page.getByRole('button', { name: 'Mark as done' }).click()
  const listed = page.getByRole('main').getByRole('listitem')
  await expect(listed.last()).toContainText('Insurance renewal')
  await expect(listed.last()).toContainText('2026')
  await expect(listed.last()).toContainText('Upcoming')
})

test('a health check can make a reminder overdue by distance', async ({ page }) => {
  await addReminder(page, 'Service', { 'Due at (km)': '43000' })
  const reminder = page.getByRole('main').getByRole('listitem')
  await expect(reminder).toContainText('Upcoming')

  await page.goto('/#/checks/new')
  await page.getByLabel('Odometer').fill('43001')
  await chip(page, 'Engine', 'Good').click()
  await page.getByRole('button', { name: 'Save check' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Health checks' })).toBeVisible()
  await page.goto('/#/reminders')
  await expect(reminder).toContainText('Overdue')
})

test('explains what is missing, and finishes, edits and deletes a reminder', async ({ page }) => {
  await page.goto('/#/reminders/new')
  await page.getByLabel('What is due?').fill('New tyres')
  const save = page.getByRole('button', { name: 'Save reminder' })
  await save.click()
  await expect(page.getByRole('alert')).toContainText('Enter a due date')
  await page.getByLabel('Due at (km)').fill('42000')
  await page.getByLabel('Repeat every (months)').fill('6')
  await save.click()
  await expect(page.getByRole('alert')).toContainText('To repeat by months')
  await page.getByLabel('Repeat every (months)').fill('')
  await save.click()

  const open = () => page.getByRole('link', { name: /New tyres/ }).click()
  await open()
  await page.getByRole('button', { name: 'Mark as done' }).click()
  await expect(page.getByRole('region', { name: 'Done' })).toContainText('New tyres')
  await open()
  await expect(page.getByRole('button', { name: 'Mark as done' })).toHaveCount(0)
  await page.getByLabel('Due at (km)').fill('80000')
  await save.click()
  await expect(page.getByRole('region', { name: 'Done' })).toHaveCount(0)

  await open()
  await page.getByRole('button', { name: 'Delete reminder' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete reminder' }).click()
  await expect(page.getByText('No reminders yet')).toBeVisible()
})

test('each vehicle has its own reminders', async ({ page }) => {
  await addReminder(page, 'Service', { 'Due date': '2025-12-01' })
  await addVehicle(page, 'Weekend')
  await page.goto('/#/reminders')
  await page.getByRole('link', { name: /Service/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Service' })).toBeVisible()
  await page.getByLabel('Selected vehicle').selectOption('Weekend')
  await expect(page.getByText('No reminders yet')).toBeVisible()
})

test('the menu fits a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/#/reminders')
  const links = page.getByRole('navigation', { name: 'Main' }).getByRole('link')
  await expect(links).toHaveCount(5)
  const overflowing = await links.evaluateAll((all) =>
    all.filter((link) => link.scrollWidth > link.clientWidth).map((link) => link.textContent),
  )
  expect(overflowing).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
