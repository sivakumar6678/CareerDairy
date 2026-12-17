export const themeKey = 'careerdiary-theme'
export type Theme = 'system' | 'light' | 'dark'
export function readTheme(): Theme {
  try {
    const stored = localStorage.getItem(themeKey)
    return stored === 'light' || stored === 'dark' ? stored : 'system'
  } catch { return 'system' }
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#111c18' : '#f7f5ef')
}
