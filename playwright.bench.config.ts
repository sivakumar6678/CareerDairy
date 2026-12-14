import { defineConfig } from '@playwright/test'
import config from './playwright.config'

export default defineConfig({
  ...config,
  testMatch: 'performance.bench.ts',
  workers: 1,
  timeout: 240_000,
})
