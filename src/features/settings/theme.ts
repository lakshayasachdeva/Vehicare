export type Theme = 'system' | 'light' | 'dark'

/** The phone's status bar, matching the header (--surface in index.css). */
const BAR_COLORS = { light: '#ffffff', dark: '#17222c' }

/** The theme in use. public/theme.js applies the saved one before the app starts. */
export function getTheme(): Theme {
  return (document.documentElement.dataset.theme as Theme | undefined) ?? 'system'
}

/** Kept outside the database: it belongs to this device, so a restore leaves it alone. */
export function setTheme(theme: Theme): void {
  if (theme === 'system') {
    delete document.documentElement.dataset.theme
    localStorage.removeItem('automotivepulse-theme')
  } else {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('automotivepulse-theme', theme)
  }
  colorStatusBar()
}

/** index.html has one tag for each system theme. A chosen theme gives both the same colour. */
export function colorStatusBar(): void {
  const theme = getTheme()
  for (const scheme of ['light', 'dark'] as const) {
    document
      .querySelector(`meta[name="theme-color"][media*="${scheme}"]`)
      ?.setAttribute('content', BAR_COLORS[theme === 'system' ? scheme : theme])
  }
}
