import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  retries: 0,
  use: {
    baseURL: 'http://localhost:5173',
    locale: 'de-CH',
    timezoneId: 'Europe/Zurich',
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --host localhost --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
  },
  projects: [
    {
      name: 'Desktop',
      use: { ...devices['Desktop Chrome'], channel: process.env.GRADIA_CHROME_CHANNEL },
    },
    {
      name: 'Mobile',
      use: { ...devices['Pixel 7'], channel: process.env.GRADIA_CHROME_CHANNEL },
    },
  ],
})
