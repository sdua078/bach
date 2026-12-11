import { House, LayoutDashboard, PanelLeftClose, Receipt, Settings, Wallet } from 'lucide-react'
import { NavLink } from 'react-router'
import { useI18n } from '../i18n'
import { currentTaxYear } from '../lib/taxYear'
import { platform } from '../platform'
import { LanguageToggle } from './LanguageToggle'
import { useSidebar } from './ui'

export function TabBar() {
  const { t } = useI18n()
  const tabs = [
    { to: '/', label: t.tabs.summary, Icon: LayoutDashboard },
    { to: '/income', label: t.tabs.income, Icon: Wallet },
    { to: '/expenses', label: t.tabs.expenses, Icon: Receipt },
    { to: '/more/home-office', label: t.more.homeOffice, Icon: House },
    { to: '/more/settings', label: t.more.settings, Icon: Settings },
  ]
  return (
    <nav
      aria-label="Primary"
      className="glass-bar fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bar pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
    >
      <div className="mx-auto flex min-h-[3.5rem] max-w-2xl">
        {tabs.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={() => platform.haptics.tap()}
            className={({ isActive }) =>
              `flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[0.6875rem] leading-[0.875rem] font-medium transition-colors ${
                isActive ? 'text-accent-text' : 'text-label-3'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    isActive ? 'bg-accent-soft' : ''
                  }`}
                >
                  <Icon
                    className="size-[1.25rem]"
                    strokeWidth={isActive ? 2.1 : 1.7}
                    fill={isActive ? 'currentColor' : 'none'}
                    fillOpacity={isActive ? 0.16 : 0}
                  />
                </span>
                <span className="max-w-full truncate">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

/** Desktop navigation: collapsible macOS / Linear-style sidebar with top-aligned navigation. */
export function Sidebar() {
  const { t } = useI18n()
  const { open, toggle } = useSidebar()
  const taxYear = currentTaxYear()
  if (!open) return null

  const items = [
    { to: '/', label: t.tabs.summary, Icon: LayoutDashboard },
    { to: '/income', label: t.tabs.income, Icon: Wallet },
    { to: '/expenses', label: t.tabs.expenses, Icon: Receipt },
    { to: '/more/home-office', label: t.more.homeOffice, Icon: House },
  ]
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `group flex h-[2.125rem] items-center gap-2.5 rounded-[0.5rem] px-2.5 text-[0.84375rem] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 ${
      isActive
        ? 'bg-card font-medium text-label shadow-card'
        : 'text-label-2 hover:bg-fill hover:text-label'
    }`

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-[13.75rem] flex-col border-r border-border bg-sidebar px-3 pt-4 pb-4 lg:w-[14.5rem]">
      <div className="mb-5 flex items-center justify-between gap-2 px-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <img src="./icon.svg" alt="" className="size-6 shrink-0 rounded-[0.375rem] shadow-[0_1px_2px_rgb(0_0_0/0.15)]" />
          <span className="truncate text-[0.9375rem] font-semibold tracking-[-0.02em] text-label">{t.appName}</span>
          <span className="num shrink-0 rounded-md border border-border bg-card px-1.5 py-0.5 text-[0.6875rem] font-medium text-label-2">
            {taxYear}
          </span>
        </div>
        <button
          type="button"
          onClick={toggle}
          aria-label={t.common.toggleSidebar}
          title={t.common.toggleSidebar}
          className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-label-3 transition-colors hover:bg-fill hover:text-label focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45"
        >
          <PanelLeftClose className="size-4" strokeWidth={1.75} />
        </button>
      </div>

      <nav aria-label="Primary" className="space-y-1">
        {items.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={linkClass}>
            {({ isActive }) => (
              <>
                <Icon
                  className={`size-4 shrink-0 transition-colors ${
                    isActive ? 'text-accent-text' : 'text-label-3 group-hover:text-label-2'
                  }`}
                  strokeWidth={isActive ? 2 : 1.75}
                />
                <span className="truncate">{label}</span>
              </>
            )}
          </NavLink>
        ))}

        <div className="my-2.5 border-t border-border" />

        <NavLink to="/more/settings" className={linkClass}>
          {({ isActive }) => (
            <>
              <Settings
                className={`size-4 shrink-0 transition-colors ${
                  isActive ? 'text-accent-text' : 'text-label-3 group-hover:text-label-2'
                }`}
                strokeWidth={isActive ? 2 : 1.75}
              />
              <span className="truncate">{t.more.settings}</span>
            </>
          )}
        </NavLink>

        <div className="px-1 pt-2">
          <LanguageToggle />
        </div>
      </nav>

      <p className="mt-auto px-2 text-[0.75rem] leading-[1.0625rem] text-label-3">{t.disclaimer.short}</p>
    </aside>
  )
}
