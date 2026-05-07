// Shared class names, because both <button> and <Link> need to look like buttons.
const base =
  'inline-flex min-h-11 items-center justify-center rounded-lg px-4 font-medium disabled:opacity-60'

export const primaryButton = `${base} bg-accent text-on-accent hover:opacity-90 active:opacity-80`
export const secondaryButton = `${base} border border-line bg-surface hover:bg-canvas active:bg-canvas`
export const dangerButton = `${base} bg-danger text-on-danger hover:opacity-90 active:opacity-80`
