import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:4319'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 15_000,
  use: { baseURL: url },
  // Uses the installed Google Chrome, so no browser download is needed.
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'mobile', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
  webServer: {
    command: 'npm run preview -- --port 4319 --strictPort',
    url,
  },
})
