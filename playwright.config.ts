import { defineConfig } from '@playwright/test'

const executablePath = process.env.CAREERDIARY_CHROMIUM

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    channel: executablePath ? undefined : process.env.CAREERDIARY_BROWSER_CHANNEL ??
      (process.platform === 'win32' ? 'chrome' : undefined),
    launchOptions: { executablePath },
  },
})
