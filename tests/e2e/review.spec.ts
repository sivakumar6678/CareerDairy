import { test, expect } from './fixtures'
import { readFile } from 'node:fs/promises'
import { preview } from 'vite'

test('deleting the workspace clears a prepared private backup in another tab', async ({ page, context }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'New entry' }).click()
  await page.getByLabel('Title', { exact: true }).fill('Fictional review deletion sentinel')
  await page.getByRole('button', { name: 'Save entry' }).click()
  await expect(page.getByRole('button', { name: 'Fictional review deletion sentinel' })).toBeVisible()
  await page.getByRole('link', { name: 'Backup & restore', exact: true }).click()
  await page.getByRole('button', { name: 'Prepare backup preview' }).click()
  await page.getByText('Inspect the exact backup content').click()
  await expect(page.getByText(/Fictional review deletion sentinel/)).toBeVisible()
  const secret = 'review-fixture-' + crypto.randomUUID()
  await page.getByLabel('Backup password', { exact: true }).fill(secret)
  await page.getByLabel('Confirm backup password').fill(secret)

  const second = await context.newPage()
  await second.goto('/#/device')
  await second.getByRole('button', { name: 'Delete all local data' }).click()
  await second.getByLabel('Type DELETE MY DIARY to confirm').fill('DELETE MY DIARY')
  await second.getByRole('button', { name: 'Permanently delete diary' }).click()
  await expect(second.getByText('Diary records, profile, goals and local preferences were deleted.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Download encrypted backup' })).toHaveCount(0)
  await expect(page.getByText(/Fictional review deletion sentinel/)).toHaveCount(0)
  await page.getByRole('link', { name: 'Journal', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Your journal is empty' })).toBeVisible()
})

test('an updated production worker preserves the diary offline and waits for the editor', async ({ page, context }) => {
  const worker = await readFile('dist/sw.js', 'utf8')
  let revision = 1
  const server = await preview({
    configFile: false,
    preview: { host: '127.0.0.1', port: 0, strictPort: true },
    plugins: [{
      name: 'careerdiary-review-worker-revisions',
      configurePreviewServer(server) {
        server.middlewares.use('/sw.js', (_request, response) => {
          response.setHeader('Content-Type', 'application/javascript')
          response.setHeader('Cache-Control', 'no-store')
          response.end(worker + '\n// Test worker revision ' + revision)
        })
      },
    }],
  })
  try {
    const address = server.httpServer.address()
    if (!address || typeof address === 'string') throw new Error('Preview did not open a TCP port.')
    await page.goto('http://127.0.0.1:' + address.port)
    await expect(page.getByText('Ready offline')).toBeVisible()
    await page.getByRole('button', { name: 'New entry' }).click()
    await page.getByLabel('Title', { exact: true }).fill('Fictional worker update sentinel')
    await page.getByRole('button', { name: 'Save entry' }).click()
    await expect(page.getByRole('button', { name: 'Fictional worker update sentinel' })).toBeVisible()
    await page.getByRole('button', { name: 'New entry' }).click()
    revision = 2
    await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
    await expect.poll(async () => page.evaluate(async () => Boolean((await navigator.serviceWorker.ready).waiting))).toBe(true)
    await expect(page.getByRole('button', { name: 'Apply update' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Close dialog' }).click()
    await expect(page.getByRole('button', { name: 'Apply update' })).toBeVisible()
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'Apply update' }).click()])
    await expect(page.getByText('Ready offline')).toBeVisible()
    await expect.poll(async () => page.evaluate(async () => Boolean((await navigator.serviceWorker.ready).waiting))).toBe(false)
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByRole('button', { name: 'Fictional worker update sentinel' })).toBeVisible()
  } finally {
    await page.close()
    await server.close()
  }
})

test('all workspaces open offline and the worker caches only local application assets', async ({ page, context, baseURL }) => {
  const response = await page.goto('/')
  expect(response?.headers()['content-security-policy']).toContain("form-action 'none'")
  await expect(page.getByText('Ready offline')).toBeVisible()
  const cached = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async name =>
    (await (await caches.open(name)).keys()).map(request => request.url)))).flat())
  expect(cached.length).toBeGreaterThan(0)
  expect(cached.every(url => new URL(url).origin === baseURL)).toBe(true)
  await context.setOffline(true)
  await page.reload()
  const routes = ['Journal', 'Growth', 'Calendar', 'Skills', 'Knowledge map', 'Goals', 'Search', 'Wrapped', 'Share', 'Backup & restore', 'Profile', 'Data & privacy']
  for (const label of routes) {
    const link = page.getByRole('navigation', { name: 'Main navigation' }).getByRole('link', { name: label, exact: true })
    await link.click()
    await expect(link).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
})
