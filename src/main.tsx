import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { router } from './app/router'
import { EmptyState } from './components/EmptyState'
import { db } from './db/db'
import { colorStatusBar } from './features/settings/theme'
import './index.css'

colorStatusBar()
const root = createRoot(document.getElementById('root')!)

// Open the database first, so a storage failure is explained instead of
// surfacing later as a form that cannot save.
try {
  await db.open()
  root.render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  )
} catch (error) {
  console.error(error)
  root.render(
    <main className="mx-auto max-w-xl p-4 pt-16">
      <EmptyState
        title="Your data could not be opened"
        text="AutomotivePulse needs browser storage. Close its other tabs, leave private browsing and reload. Avoid clearing site data, because that deletes your records."
      />
    </main>,
  )
}
