import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'qa/playwright-report' }]],
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    timezoneId: 'Asia/Kolkata',
    locale: 'en-IN',
    permissions: ['camera', 'microphone'],
    launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    // Safari engine, on demand: E2E_WEBKIT=1 npx playwright test --project=webkit
    ...(process.env.E2E_WEBKIT ? [{ name: 'webkit', use: { ...devices['Desktop Safari'] } }] : []),
  ],
  webServer: {
    command: 'npm run build && npm run start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    env: {
      DEMO_LOGIN_ENABLED: 'true',
      DEMO_TOOLS_ENABLED: 'true',
      AI_PROVIDER: 'mock',
      VERIFICATION_PROVIDER: 'mock',
      PAYMENTS_PROVIDER: 'mock',
      STORAGE_PROVIDER: 'local',
      ATS_WEBHOOK_MODE: 'mock',
      NEXT_PUBLIC_ENV: 'local',
      // Real sign-in against a local mail sink. Google and X stay unregistered here on purpose.
      ACCOUNTS_ENABLED: 'true',
      ACCOUNT_AUTH_SECRET: 'e2e-only-account-secret-0123456789abcdef',
      ACCOUNT_BASE_URL: 'http://localhost:3000',
      MAIL_TRANSPORT: 'sink',
      GOOGLE_CLIENT_ID: '',
      X_CLIENT_ID: '',
    },
  },
})
