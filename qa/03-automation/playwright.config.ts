import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html', { outputFolder: 'playwright-report' }],
    ['json', { outputFile: 'test-results.json' }],
    ['list'],
  ],
  globalSetup: require.resolve('./tests/global-setup.ts'),

  projects: [
    {
      name: 'api',
      use: { baseURL: 'http://localhost:3000' },
    },
    {
      name: 'ui',
      use: {
        ...devices['chromium'],
        baseURL: 'http://localhost:3000',
      },
    },
  ],

  webServer: undefined, // App runs independently; we don't start it here
});
