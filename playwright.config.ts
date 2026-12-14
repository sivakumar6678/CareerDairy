import { defineConfig } from '@playwright/test'

const executablePath = process.env.CAREERDIARY_CHROMIUM
const browserName = process.env.CAREERDIARY_QA_BROWSER ?? 'chromium'
if (browserName !== 'chromium' && browserName !== 'firefox' && browserName !== 'webkit') {
  throw new Error('CAREERDIARY_QA_BROWSER must be chromium, firefox or webkit.')
}

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    browserName,
    channel: executablePath || browserName !== 'chromium' ? undefined : process.env.CAREERDIARY_BROWSER_CHANNEL ??
      (process.platform === 'win32' ? 'chrome' : undefined),
    launchOptions: { executablePath: browserName === 'chromium' ? executablePath : undefined },
  },
})
