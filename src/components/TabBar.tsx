import { CircleEllipsis, House, LayoutDashboard, Plus, Receipt, Settings, Wallet } from 'lucide-react'
import { m } from 'motion/react'
import { NavLink } from 'react-router'
import { useI18n } from '../i18n'
import { currentTaxYear } from '../lib/taxYear'
import { platform } from '../platform'
import { LanguageToggle } from './LanguageToggle'
import { spring } from './ui'

export function TabBar() {
  const { t } = useI18n()
  const tabs = [
    { to: '/', label: t.tabs.summary, Icon: LayoutDashboard },
    { to: '/income', label: t.tabs.income, Icon: Wallet },
    { to: '/expenses', label: t.tabs.expenses, Icon: Receipt },
    { to: '/more', label: t.tabs.more, Icon: CircleEllipsis },
  ]
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bar pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
      <div className="mx-auto flex h-[54px] max-w-2xl">
        {tabs.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={() => platform.haptics.tap()}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                isActive ? 'text-accent' : 'text-label-3'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className="size-[21px]" strokeWidth={isActive ? 2 : 1.6} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

/** Floating + button above the tab bar on phones. */
export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <m.button
      type="button"
      aria-label={label}
      whileTap={{ scale: 0.92 }}
      transition={spring}
      onClick={() => {
        platform.haptics.tap()
        onClick()
      }}
      className="fixed right-5 bottom-[calc(env(safe-area-inset-bottom)+70px)] z-30 flex size-13 cursor-pointer items-center justify-center rounded-full bg-accent text-white shadow-[0_8px_24px_rgb(15_139_141/0.35)]"
    >
      <Plus className="size-6" strokeWidth={2.25} />
    </m.button>
  )
}

/** Desktop navigation: clean macOS / Linear-style source list on the left. */
export function Sidebar() {
  const { t } = useI18n()
  const taxYear = currentTaxYear()
  const items = [
    { to: '/', label: t.tabs.summary, Icon: LayoutDashboard },
    { to: '/income', label: t.tabs.income, Icon: Wallet },
    { to: '/expenses', label: t.tabs.expenses, Icon: Receipt },
    { to: '/more/home-office', label: t.more.homeOffice, Icon: House },
  ]
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `group flex h-[34px] items-center gap-2.5 rounded-[8px] px-2.5 text-[13.5px] transition-all duration-150 ${
      isActive
        ? 'bg-card font-medium text-label shadow-card'
        : 'text-label-2 hover:bg-fill hover:text-label'
    }`

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-[220px] flex-col border-r border-border bg-sidebar px-3 pt-5 pb-4 lg:w-[232px]">
      <div className="mb-6 flex items-center justify-between px-2">
        <div className="flex items-center gap-2.5">
          <img src="./icon.svg" alt="" className="size-[26px] rounded-[7px] shadow-[0_1px_2px_rgb(0_0_0/0.15)]" />
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-label">{t.appName}</span>
        </div>
        <span className="num rounded-md border border-border bg-card px-1.5 py-0.5 text-[10.5px] font-medium text-label-3">
          {taxYear}
        </span>
      </div>

      <nav className="space-y-1">
        {items.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={linkClass}>
            {({ isActive }) => (
              <>
                <Icon
                  className={`size-[16px] shrink-0 transition-colors ${
                    isActive ? 'text-accent' : 'text-label-3 group-hover:text-label-2'
                  }`}
                  strokeWidth={isActive ? 2 : 1.75}
                />
                <span className="truncate">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto space-y-3 border-t border-border pt-3">
        <NavLink to="/more/settings" className={linkClass}>
          {({ isActive }) => (
            <>
              <Settings
                className={`size-[16px] shrink-0 transition-colors ${
                  isActive ? 'text-accent' : 'text-label-3 group-hover:text-label-2'
                }`}
                strokeWidth={isActive ? 2 : 1.75}
              />
              <span className="truncate">{t.more.settings}</span>
            </>
          )}
        </NavLink>
        <div className="flex items-center justify-between px-1">
          <LanguageToggle />
        </div>
        <p className="px-1.5 text-[11px] leading-[15px] text-label-3">{t.disclaimer.short}</p>
      </div>
    </aside>
  )
}
