import { mkdir, writeFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'

const ms = () => performance.now()
const round = (value: number) => Math.round(value * 10) / 10
const median = (samples: number[]) => [...samples].sort((a, b) => a - b)[Math.floor(samples.length / 2)]
async function timed(action: () => Promise<unknown>) {
  const start = ms()
  await action()
  return round(ms() - start)
}

async function seed(page: Page, size: number) {
  return page.evaluate(async count => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('CareerDiary')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(['entries', 'skills', 'entrySkills'], 'readwrite')
        tx.oncomplete = () => resolve()
        tx.onabort = () => reject(tx.error)
        tx.objectStore('skills').put({ id: 'bench-skill', label: 'Fictional benchmark skill', nameKey: 'fictional benchmark skill' })
        for (let i = 0; i < count; i++) {
          const id = 'bench-' + i
          const date = new Date(Date.now() - (i % 90) * 86_400_000).toISOString().slice(0, 10)
          tx.objectStore('entries').put({ id, title: 'Fictional benchmark ' + String(i).padStart(5, '0'), occurredOn: date,
            categoryId: i % 10 ? 'learning' : 'projects', contribution: 'Synthetic benchmark contribution repeated for measuring local performance',
            outcome: '', privateReflection: '', durationMinutes: 45,
            createdAt: date + 'T00:00:00.000Z', updatedAt: date + 'T00:00:00.000Z', revision: 1 })
          tx.objectStore('entrySkills').put({ entryId: id, skillId: 'bench-skill', stage: 'practiced' })
        }
      })
      const reads = []
      for (let i = 0; i < 5; i++) {
        const start = performance.now()
        const [entries, joins] = await Promise.all(['entries', 'entrySkills'].map(name => new Promise<unknown[]>((resolve, reject) => {
          const request = db.transaction(name, 'readonly').objectStore(name).getAll()
          request.onsuccess = () => resolve(request.result)
          request.onerror = () => reject(request.error)
        })))
        if (entries.length !== count || joins.length !== count) throw new Error('Fictional dataset count mismatch')
        reads.push(performance.now() - start)
      }
      return reads
    } finally { db.close() }
  }, size)
}

test('fictional dataset performance in the production offline PWA', async ({ browser, baseURL }) => {
  const records: unknown[] = []
  const output = process.env.CAREERDIARY_BENCH_FILE ?? 'evidence/04-test/performance.json'
  const candidateSizes = process.env.CAREERDIARY_BENCH_SIZES?.split(',').map(Number) ?? [100, 1000, 2000, 10000]
  expect(candidateSizes.every(size => Number.isInteger(size) && size > 0 && size <= 10000)).toBe(true)
  await mkdir('evidence/04-test', { recursive: true })
  for (const count of candidateSizes) {
    const source = await browser.newContext({ viewport: { width: 1366, height: 900 } })
    const target = await browser.newContext({ viewport: { width: 1366, height: 900 } })
    try {
      const page = await source.newPage()
      await page.goto(baseURL!)
      await expect(page.getByText('Ready offline')).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Your journal is empty' })).toBeVisible()
      const reads = await seed(page, count)
      await source.setOffline(true)
      const boot = []
      const search = []
      for (let i = 0; i < 5; i++) {
        if (i) await page.getByRole('link', { name: 'Journal', exact: true }).click()
        boot.push(await timed(async () => {
          await page.reload()
          await expect(page.getByRole('heading', { name: 'Your journal', exact: true })).toBeVisible()
          await expect(page.locator('.entry-title').first()).toBeVisible()
        }))
        await page.getByRole('link', { name: 'Search', exact: true }).click()
        search.push(await timed(async () => {
          await page.getByRole('searchbox', { name: 'Search records' }).fill('Fictional benchmark 00000')
          await expect(page.getByText('1 matching records', { exact: true })).toBeVisible()
        }))
      }
      const dashboard = await timed(async () => {
        await page.getByRole('link', { name: 'Growth', exact: true }).click()
        await page.getByRole('combobox', { name: 'Period' }).selectOption('all')
        await expect(page.getByText('Professional activities', { exact: true }).locator('..')).toContainText(String(count))
      })
      const calendar = await timed(async () => {
        await page.getByRole('link', { name: 'Calendar', exact: true }).click()
        await expect(page.locator('.calendar-day').first()).toBeVisible()
        await expect(page.locator('.heat-cell').first()).toBeVisible()
      })
      const map = await timed(async () => {
        await page.getByRole('link', { name: 'Knowledge map', exact: true }).click()
        await page.getByRole('combobox', { name: 'Focus node' }).selectOption({ label: 'Fictional benchmark skill · Skill' })
        await expect(page.locator('.map-node')).toHaveCount(Math.min(count + 1, 24))
      })
      const pageSession = await source.newCDPSession(page)
      const heap = await pageSession.send('Runtime.getHeapUsage')
      await pageSession.detach()

      await page.getByRole('link', { name: 'Backup & restore', exact: true }).click()
      const prepare = await timed(async () => {
        await page.getByRole('button', { name: 'Prepare backup preview' }).click()
        await expect(page.getByText('entries: ' + count, { exact: true })).toBeVisible({ timeout: 25_000 })
      })
      const password = 'bench-only-' + crypto.randomUUID()
      await page.getByLabel('Backup password', { exact: true }).fill(password)
      await page.getByLabel('Confirm backup password').fill(password)
      const exportStart = ms()
      const event = page.waitForEvent('download')
      await page.getByRole('button', { name: 'Download encrypted backup' }).click()
      const download = await event
      const path = await download.path()
      const exportMs = round(ms() - exportStart)

      const clean = await target.newPage()
      await clean.goto(baseURL!)
      await expect(clean.getByText('Ready offline')).toBeVisible()
      await target.setOffline(true)
      await clean.reload()
      await clean.getByRole('link', { name: 'Backup & restore', exact: true }).click()
      await clean.getByLabel('Backup file').setInputFiles(path)
      await clean.getByLabel('Restore password', { exact: true }).fill(password)
      const unlock = await timed(async () => {
        await clean.getByRole('button', { name: 'Unlock backup' }).click()
        await expect(clean.getByRole('heading', { name: 'Restore preview' })).toBeVisible({ timeout: 25_000 })
      })
      await clean.getByLabel('I reviewed these changes').check()
      const restore = await timed(async () => {
        await clean.getByRole('button', { name: 'Apply restore' }).click()
        await expect(clean.getByRole('status').filter({ hasText: 'Restore complete' })).toBeVisible({ timeout: 60_000 })
      })
      await clean.getByRole('link', { name: 'Search', exact: true }).click()
      await expect(clean.getByText(count + ' matching records', { exact: true })).toBeVisible({ timeout: 25_000 })
      const verification = await clean.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('CareerDiary')
          request.onsuccess = () => resolve(request.result)
          request.onerror = () => reject(request.error)
        })
        try {
          const tx = db.transaction(['entries', 'entrySkills'], 'readonly')
          const all = <T,>(name: string) => new Promise<T[]>((resolve, reject) => {
            const request = tx.objectStore(name).getAll()
            request.onsuccess = () => resolve(request.result)
            request.onerror = () => reject(request.error)
          })
          const [entries, links] = await Promise.all([
            all<{ id: string; durationMinutes: number; title: string }>('entries'),
            all<{ entryId: string; skillId: string; stage: string }>('entrySkills'),
          ])
          const ids = new Set(entries.map(row => row.id))
          return { entries: entries.length, links: links.length, fixtureIntact:
            entries.every(row => row.durationMinutes === 45 && row.title === 'Fictional benchmark ' + row.id.slice(6).padStart(5, '0')) &&
            links.every(row => ids.has(row.entryId) && row.skillId === 'bench-skill' && row.stage === 'practiced') }
        } finally { db.close() }
      })
      expect(verification).toEqual({ entries: count, links: count, fixtureIntact: true })
      const observed = { records: count, readMedianMs: round(median(reads)), offlineBootMedianMs: median(boot), searchMedianMs: median(search),
        dashboardMs: dashboard, calendarMs: calendar, mapMs: map, backupPreviewMs: prepare, exportMs, unlockPreviewMs: unlock,
        applyRestoreMs: restore, rendererUsedJsHeapMiB: round(heap.usedSize / 1024 / 1024), readSamplesMs: reads.map(round), offlineBootSamplesMs: boot, searchSamplesMs: search }
      console.log(JSON.stringify(observed))
      records.push(observed)
      await writeFile(output, JSON.stringify({ browser: browser.version(), viewport: [1366, 900], records }, null, 2) + '\n')
    } finally { await target.close(); await source.close() }
  }
})
