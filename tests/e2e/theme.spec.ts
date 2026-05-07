import { expect, type Page, test } from '@playwright/test'
import { chip } from './helpers'

const LIGHT = 'rgb(244, 246, 248)'
const DARK = 'rgb(14, 22, 29)'

const expectBackground = (page: Page, color: string) =>
  expect(page.locator('body')).toHaveCSS('background-color', color)

/** The colour the browser would use for the phone's status bar. */
const statusBar = (page: Page) =>
  page.evaluate(
    () =>
      [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].find(
        ({ media }) => matchMedia(media).matches,
      )?.content,
  )

test('follows the device until a theme is chosen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/#/settings')
  await expect(page.getByLabel('Same as device')).toBeChecked()
  await expectBackground(page, LIGHT)
  expect(await statusBar(page)).toBe('#ffffff')

  await page.emulateMedia({ colorScheme: 'dark' })
  await expectBackground(page, DARK)
  expect(await statusBar(page)).toBe('#17222c')
})

test('keeps the chosen theme after an offline reload', async ({ page, context }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/#/settings')
  await expect(page.getByText('Ready to use offline')).toBeVisible()
  await chip(page, 'Theme', 'Dark').click()
  await expectBackground(page, DARK)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByLabel('Dark')).toBeChecked()
  await expectBackground(page, DARK)
  expect(await statusBar(page)).toBe('#17222c')

  await chip(page, 'Theme', 'Same as device').click()
  await expectBackground(page, LIGHT)
  await page.reload()
  await expect(page.getByLabel('Same as device')).toBeChecked()
  await expectBackground(page, LIGHT)
  expect(await statusBar(page)).toBe('#ffffff')
})

test('stays light on a dark device when light is chosen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/#/settings')
  await chip(page, 'Theme', 'Light').click()
  await expectBackground(page, LIGHT)
  expect(await statusBar(page)).toBe('#ffffff')
})
