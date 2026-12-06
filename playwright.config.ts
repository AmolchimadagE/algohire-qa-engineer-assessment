import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.PRODUCT_BASE_URL ?? 'https://automationintesting.online';

/**
 * The suite runs against a shared, public practice environment.
 * Keep it serial (workers: 1) and clean up anything it creates.
 */
export default defineConfig({
  testDir: './automation/tests',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'report/playwright', open: 'never' }],
  ],
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
