import { useRegisterSW } from 'virtual:pwa-register/react'

const button = 'min-h-11 rounded-lg px-3 font-medium'

/**
 * Lets the user choose when to reload, so an update never interrupts a form.
 * Sticky rather than fixed: it takes up space after the page content, so
 * scrolling to the end always uncovers whatever it was in front of.
 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW()

  const dismiss = () => {
    setNeedRefresh(false)
    setOfflineReady(false)
  }

  return (
    <div
      role="status"
      className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 mx-4 md:bottom-6 md:mr-6 md:ml-auto"
    >
      {(needRefresh || offlineReady) && (
        <div className="flex items-center gap-2 rounded-xl border border-line bg-surface py-2 pr-2 pl-4 shadow-lg">
          <p className="mr-auto">{needRefresh ? 'Update available' : 'Ready to use offline'}</p>
          <button type="button" className={`${button} text-muted hover:text-ink`} onClick={dismiss}>
            {needRefresh ? 'Later' : 'Dismiss'}
          </button>
          {needRefresh && (
            <button
              type="button"
              className={`${button} bg-linear-to-br from-button-from to-button-to text-on-accent`}
              onClick={() => void updateServiceWorker(true)}
            >
              Reload
            </button>
          )}
        </div>
      )}
    </div>
  )
}
