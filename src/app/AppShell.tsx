import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router'
import { Icon, type IconName } from '../components/Icon'
import { VehicleSwitcher } from '../features/vehicles/VehicleSwitcher'
import { UpdatePrompt } from './UpdatePrompt'

const destinations: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Dashboard', icon: 'dashboard' },
  { to: '/checks', label: 'Checks', icon: 'checks' },
  { to: '/issues', label: 'Issues', icon: 'issues' },
  { to: '/reminders', label: 'Reminders', icon: 'reminders' },
  { to: '/history', label: 'History', icon: 'history' },
]

const headerLink =
  'flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-2 hover:bg-canvas aria-[current=page]:text-accent'

export function AppShell() {
  return (
    <div className="flex min-h-dvh flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0 md:pl-56">
      <header className="on-black sticky top-0 z-10 border-b border-line bg-surface pt-[env(safe-area-inset-top)]">
        <div className="group mx-auto flex h-14 max-w-4xl items-center gap-1 px-4">
          {/* On phones the switcher takes the place of the app name, leaving the logo. */}
          <Link
            to="/"
            className="mr-auto flex min-h-11 shrink-0 items-center gap-2.5 font-semibold tracking-tight max-sm:group-has-[select]:mr-2"
          >
            <img src={`${import.meta.env.BASE_URL}icons/icon.svg`} alt="" className="size-8" />
            <span className="max-sm:group-has-[select]:sr-only">VehiCare</span>
          </Link>
          <VehicleSwitcher />
          <NavLink to="/vehicles" className={headerLink}>
            <Icon name="vehicles" />
            <span className="sr-only sm:not-sr-only">Vehicles</span>
          </NavLink>
          <NavLink to="/settings" className={headerLink}>
            <Icon name="settings" />
            <span className="sr-only">Settings</span>
          </NavLink>
        </div>
      </header>

      <nav
        aria-label="Main"
        className="on-black fixed inset-x-0 bottom-0 z-10 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-56 md:border-t-0 md:border-r md:px-3 md:pt-18"
      >
        <ul className="flex md:flex-col md:gap-1">
          {destinations.map(({ to, label, icon }) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                end={to === '/'}
                className="flex min-h-16 flex-col items-center justify-center gap-1 text-xs text-muted hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-accent md:min-h-11 md:flex-row md:justify-start md:gap-3 md:rounded-lg md:px-3 md:text-base md:hover:bg-accent/5 md:aria-[current=page]:bg-linear-to-r md:aria-[current=page]:from-accent/20 md:aria-[current=page]:to-accent/5"
              >
                <Icon name={icon} />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
        <Outlet />
      </main>

      <UpdatePrompt />
      <ScrollRestoration />
    </div>
  )
}
