import { useRegisterSW } from 'virtual:pwa-register/react'

const button = 'min-h-11 rounded-lg px-3 font-medium'

/** Lets the user choose when to reload, so an update never interrupts a form. */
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
      className="fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 md:right-6 md:bottom-6 md:left-auto"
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
              className={`${button} bg-accent text-on-accent`}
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
