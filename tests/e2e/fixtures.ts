import { test as base } from '@playwright/test'
import { preview } from 'vite'

export const test = base.extend<{}, { previewURL: string }>({
  previewURL: [async ({}, use) => {
    const port = Number(process.env.CAREERDIARY_E2E_PORT ?? 0)
    if (!Number.isInteger(port) || port < 0 || port > 65535) {
      throw new Error('Invalid CAREERDIARY_E2E_PORT.')
    }
    const server = await preview({
      configFile: false,
      preview: { host: '127.0.0.1', port, strictPort: true },
    })
    try {
      const address = server.httpServer.address()
      if (!address || typeof address === 'string') throw new Error('Preview did not open a TCP port.')
      await use(`http://127.0.0.1:${address.port}`)
    } finally {
      await server.close()
    }
  }, { scope: 'worker' }],
  baseURL: async ({ previewURL }, use) => {
    await use(previewURL)
  },
})

export { expect } from '@playwright/test'
