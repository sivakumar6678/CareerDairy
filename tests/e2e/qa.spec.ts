import { readFile, mkdir } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { encryptBackup } from '../../src/platform/backup-crypto'
import { selectBackup } from '../../src/domain/backup-model'
import { initialCategories } from '../../src/data/journal-db'
import { test, expect } from './fixtures'

const stamp = '2026-12-14T00:00:00.000Z'
const localTitle = 'QA fictional local revision'
const importedTitle = 'QA fictional imported revision'
const unrelated = 'QA unrelated record'
function entry(id: string, title: string) {
  return { id, title, occurredOn: '2026-12-14', categoryId: 'learning', contribution: 'QA public contribution', outcome: 'QA result',
    privateReflection: 'QA-PRIVATE-SENTINEL', durationMinutes: 60, createdAt: stamp, updatedAt: stamp, revision: 1 }
}

async function openBackup(page: Page, content: string) {
  await page.getByLabel('Backup file').setInputFiles({ name: 'fictional.careerdiary', mimeType: 'application/json', buffer: Buffer.from(content) })
}
async function unlock(page: Page, secret: string) {
  await page.getByLabel('Restore password', { exact: true }).fill(secret)
  await page.getByRole('button', { name: 'Unlock backup' }).click()
}
async function apply(page: Page) {
  await page.getByLabel('I reviewed these changes').check()
  await page.getByRole('button', { name: 'Apply restore' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Restore complete' })).toBeVisible()
}

async function seedPopulated(page: Page, rows = [entry('qa-same-id', localTitle), entry('qa-unrelated', unrelated)]) {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Your journal is empty' })).toBeVisible()
  await page.evaluate(async rows => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('CareerDiary')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('entries', 'readwrite')
        tx.oncomplete = () => resolve()
        tx.onabort = () => reject(tx.error)
        rows.forEach(row => tx.objectStore('entries').put(row))
      })
    } finally { db.close() }
  }, rows)
  await page.reload()
  await expect(page.locator('.entry-title').first()).toBeVisible()
}

test('touch users can expand the journal without losing older entries', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, hasTouch: true })
  try {
    const page = await context.newPage()
    const rows = Array.from({ length: 61 }, (_, index) => {
      const suffix = String(index).padStart(3, '0')
      return entry('qa-' + suffix, 'Fictional timeline ' + suffix)
    })
    await seedPopulated(page, rows)
    expect(await page.locator('.entry-title').count()).toBe(60)
    await page.getByRole('button', { name: 'Show more journal entries' }).tap()
    await expect(page.locator('.entry-title')).toHaveCount(61)
    await page.getByRole('button', { name: 'Fictional timeline 060' }).tap()
    await expect(page.getByRole('dialog')).toContainText('Fictional timeline 060')
  } finally { await context.close() }
})

test('populated restore previews a conflict, keeps or replaces it, and repeats without duplicates', async ({ page }) => {
  await seedPopulated(page)
  const secret = 'synthetic-' + crypto.randomUUID()
  const payload = selectBackup({ profiles: [], categories: initialCategories, skills: [],
    entries: [entry('qa-same-id', importedTitle), entry('qa-new', 'QA imported new record')], entrySkills: [], evidence: [], entryLinks: [], goals: [] },
  { full: true, category: '', skill: '', project: '', from: '', to: '', entries: [] }, stamp)
  const encrypted = await encryptBackup(payload, secret)
  await page.getByRole('link', { name: 'Backup & restore', exact: true }).click()
  await openBackup(page, encrypted)
  await unlock(page, secret)
  await expect(page.getByRole('heading', { name: 'Restore preview' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Apply restore' })).toBeDisabled()
  await page.getByText('Compare local and imported fields').click()
  await expect(page.getByText(/"local": "QA fictional local revision"/)).toBeVisible()
  await apply(page)
  await expect(page.getByText(/1 added · 0 updated/)).toBeVisible()

  await openBackup(page, encrypted)
  await unlock(page, secret)
  await page.getByRole('combobox', { name: 'Resolve ' + importedTitle }).selectOption('import')
  await apply(page)
  await expect(page.getByText(/0 added · 1 updated/)).toBeVisible()

  await openBackup(page, encrypted)
  await unlock(page, secret)
  await apply(page)
  await expect(page.getByText(/0 added · 0 updated · 13 duplicates/)).toBeVisible()
  await page.getByRole('link', { name: 'Journal', exact: true }).click()
  await expect(page.getByRole('button', { name: importedTitle })).toHaveCount(1)
  await expect(page.getByRole('button', { name: 'QA imported new record' })).toHaveCount(1)
  await expect(page.getByRole('button', { name: unrelated })).toBeVisible()
  await expect(page.getByRole('button', { name: localTitle })).toHaveCount(0)
})

test('invalid recovery files and cancelled deletion preserve local records', async ({ page }) => {
  await seedPopulated(page)
  await page.getByRole('link', { name: 'Backup & restore', exact: true }).click()
  await openBackup(page, '{malformed')
  await expect(page.getByRole('alert')).toContainText('valid CareerDiary')
  await openBackup(page, JSON.stringify({ magic: 'CareerDiaryBackup', version: 999 }))
  await expect(page.getByRole('alert')).toContainText('unsupported encryption format')
  await openBackup(page, 'x'.repeat(16 * 1024 * 1024 + 1))
  await expect(page.getByRole('alert')).toContainText('16 MiB')
  await page.getByRole('link', { name: 'Data & privacy', exact: true }).click()
  await expect(page.getByText(/does not encrypt the live store/)).toBeVisible()
  if (await page.evaluate(() => typeof navigator.storage?.persist === 'function')) {
    await page.getByRole('button', { name: 'Request persistent storage' }).click()
    await expect(page.getByRole('status').filter({ hasText: /persistent storage|Storage persistence/ })).toBeVisible()
  }
  await page.getByRole('button', { name: 'Delete all local data' }).click()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await page.getByRole('link', { name: 'Journal', exact: true }).click()
  await page.getByRole('button', { name: localTitle }).click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('button', { name: localTitle })).toBeVisible()
  await expect(page.getByRole('button', { name: unrelated })).toBeVisible()
})

test('profile edits, HTML rendering and selected professional fields stay in the local boundary', async ({ page, context, baseURL }) => {
  const traffic: { url: string; body: string | null }[] = []
  context.on('request', request => traffic.push({ url: request.url(), body: request.postData() }))
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => ({ writeText: async () => { throw new Error('Permission denied fixture') } }) })
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Create local profile' }).click()
  await page.getByLabel('Display name').fill('QA confidential profile')
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByText('Profile saved on this device.')).toBeVisible()
  await page.getByLabel('Display name').fill('QA revised confidential profile')
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByRole('link', { name: 'QA revised confidential profile' })).toBeVisible()
  await page.getByRole('link', { name: 'Journal', exact: true }).click()
  const add = page.getByRole('button', { name: 'New entry' })
  await add.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'New entry' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(add).toBeFocused()
  await add.click()
  await page.getByRole('button', { name: 'Save entry' }).click()
  expect(await page.getByLabel('Title', { exact: true }).evaluate((node: HTMLInputElement) => node.validity.valueMissing)).toBe(true)
  await page.getByLabel('Title', { exact: true }).fill('QA safety entry')
  const inert = '<img src="/qa-markup-sentinel" alt="Fictional markup">'
  await page.getByLabel('Private notes').fill('QA reflection outside sharing')
  await page.getByText('Contribution, skills and evidence').click()
  await page.getByLabel('Contribution', { exact: true }).fill(inert)
  await page.getByRole('button', { name: 'Save entry' }).click()
  await page.getByRole('button', { name: 'QA safety entry' }).click()
  await expect(page.getByRole('dialog')).toContainText(inert)
  await expect(page.locator('img[src="/qa-markup-sentinel"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Edit entry' }).click()
  await page.getByLabel('Title', { exact: true }).fill('QA edited safety entry')
  await page.getByRole('button', { name: 'Save entry' }).click()
  await page.getByRole('button', { name: 'QA edited safety entry' }).waitFor()
  await page.getByRole('link', { name: 'Share', exact: true }).click()
  await page.getByRole('checkbox', { name: /QA edited safety entry/ }).check()
  await page.getByRole('button', { name: 'Generate summary' }).click()
  await expect(page.getByLabel('Exact export preview')).not.toContainText('QA reflection outside sharing')
  await expect(page.getByLabel('Exact export preview')).not.toContainText('QA revised confidential profile')
  await page.getByRole('checkbox', { name: 'Contributions' }).check()
  await expect(page.getByRole('button', { name: 'Download summary' })).toBeDisabled()
  await page.getByRole('button', { name: 'Regenerate summary' }).click()
  await page.getByRole('combobox', { name: 'Export format' }).selectOption('html')
  await page.getByRole('button', { name: 'Copy summary' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Clipboard access was unavailable' })).toBeVisible()
  const event = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download summary' }).click()
  const downloaded = await readFile(await (await event).path(), 'utf8')
  expect(downloaded).toBe(await page.getByLabel('Exact export preview').textContent())
  expect(downloaded).toContain('&lt;img')
  expect(downloaded).not.toContain('<img')
  expect(traffic.every(request => !request.body && request.url.startsWith(baseURL! + '/') &&
    !/qa-markup-sentinel|confidential|reflection/i.test(request.url))).toBe(true)
})

test('responsive widths, keyboard focus, motion and contrast spot checks', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 14, 12))
  await seedPopulated(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [360, 390, 768, 1366, 1920]) {
    await page.setViewportSize({ width, height: 900 })
    for (const [route, heading] of [['journal', 'Your journal'], ['growth', 'Growth dashboard'], ['calendar', 'Calendar'], ['map', 'Knowledge map'], ['backup', 'Backup & restore']] as const) {
      await page.evaluate(route => { window.location.hash = '#/' + route }, route)
      await expect(page.getByRole('heading', { name: heading, exact: true, level: 1 })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth), route + ' at ' + width).toBe(width)
      if (route === 'growth') {
        await expect(page.getByText('Current streak', { exact: true }).locator('..').locator('strong')).toHaveText('1 day')
        await expect(page.getByText('Longest streak', { exact: true }).locator('..').locator('strong')).toHaveText('1 day')
      }
      if (process.env.CAREERDIARY_QA_SCREENSHOTS && ((width === 390 && route === 'calendar') || (width === 1366 && route === 'growth'))) {
        await mkdir('evidence/04-test', { recursive: true })
        await page.screenshot({ path: 'evidence/04-test/' + route + '-' + width + '.png', animations: 'disabled' })
      }
    }
  }
  await page.getByRole('link', { name: 'Knowledge map' }).click()
  expect(await page.locator('.map-node circle').first().evaluate(node => getComputedStyle(node).transitionDuration)).toBe('0s')
  const contrast = await page.locator('h1').evaluate(node => {
    const channels = (value: string) => value.match(/[\d.]+/g)!.slice(0, 3).map(Number)
    const luminance = (rgb: number[]) => rgb.map(value => value / 255).map(value =>
      value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
      .reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0)
    const fg = luminance(channels(getComputedStyle(node).color))
    const bg = luminance(channels(getComputedStyle(document.documentElement).backgroundColor))
    return (Math.max(fg, bg) + .05) / (Math.min(fg, bg) + .05)
  })
  expect(contrast).toBeGreaterThanOrEqual(4.5)
})
