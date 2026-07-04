export type Theme = 'system' | 'light' | 'dark'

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
}
