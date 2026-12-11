import { AlertTriangle, ArrowUpRight, ChevronRight, Info, PanelLeft, Sparkles, X } from 'lucide-react'
import { AnimatePresence, m } from 'motion/react'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useI18n } from '../i18n'
import { useIsDesktop } from '../lib/useIsDesktop'

/** Crisp spring curve used for subtle transitions. */
export const spring = { type: 'spring', stiffness: 460, damping: 40, mass: 0.85 } as const

interface SidebarState {
  open: boolean
  toggle: () => void
}

const SidebarContext = createContext<SidebarState>({ open: true, toggle: () => {} })

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true)
  const toggle = () => setOpen((o) => !o)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return <SidebarContext.Provider value={{ open, toggle }}>{children}</SidebarContext.Provider>
}

export function useSidebar() {
  return useContext(SidebarContext)
}

interface PageProps {
  title: string
  subtitle?: string
  /** Compact metadata pill rendered next to the title when the sidebar isn't displaying it. */
  badge?: string
  back?: { to: string; label: string }
  /** Actions rendered in the desktop page header. */
  actions?: ReactNode
  /** Trailing action rendered in the mobile top navigation bar (e.g. + or Settings). */
  mobileAction?: ReactNode
  /** Desktop content width. */
  wide?: boolean
  children: ReactNode
}

export function Page(props: PageProps) {
  return useIsDesktop() ? <DesktopPage {...props} /> : <MobilePage {...props} />
}

/** Modern macOS / Linear style workspace header and canvas. */
function DesktopPage({ title, subtitle, badge, actions, wide, children }: PageProps) {
  const { t } = useI18n()
  const { open: sidebarOpen, toggle: toggleSidebar } = useSidebar()
  return (
    <div className={`mx-auto px-6 pt-7 pb-16 lg:px-10 lg:pt-8 ${wide ? 'max-w-[70rem]' : 'max-w-[55rem]'}`}>
      <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div className="flex min-w-0 items-start gap-2.5">
          {!sidebarOpen && (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={t.common.toggleSidebar}
              title={t.common.toggleSidebar}
              className="mt-0.5 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-label-2 transition-colors hover:bg-fill hover:text-label focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
            >
              <PanelLeft className="size-4" strokeWidth={1.75} />
            </button>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[1.375rem] leading-[1.75rem] font-semibold tracking-[-0.02em] text-label">{title}</h1>
              {badge && !sidebarOpen && (
                <span className="inline-flex h-5 items-center rounded-md border border-border bg-surface-subtle px-2 text-[0.75rem] font-medium text-label-2">
                  {badge}
                </span>
              )}
            </div>
            {subtitle && <p className="mt-1 text-[0.875rem] leading-[1.25rem] text-label-2">{subtitle}</p>}
          </div>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </header>
      <div className="space-y-6">{children}</div>
    </div>
  )
}

/** Mobile: iOS-aligned large title transitioning into a frosted navigation bar with trailing action. */
function MobilePage({ title, subtitle, badge, back, mobileAction, children }: PageProps) {
  const sentinel = useRef<HTMLDivElement>(null)
  const [compact, setCompact] = useState(false)

  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setCompact(!entry?.isIntersecting), {
      rootMargin: '-44px 0px 0px 0px',
    })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div className="pb-tabbar">
      <header
        className={`pt-safe sticky top-0 z-20 transition-colors duration-200 ${
          compact
            ? 'glass-bar border-b border-border bg-bar backdrop-blur-xl'
            : 'border-b border-transparent'
        }`}
      >
        <div className="relative flex min-h-11 items-center justify-center px-2">
          {back && (
            <Link
              to={back.to}
              className="absolute left-1 flex min-h-11 items-center gap-0.5 rounded-lg px-2 text-[1rem] font-medium text-accent-text active:opacity-50"
            >
              <ChevronRight className="size-5 rotate-180" strokeWidth={2} />
              {back.label}
            </Link>
          )}
          <span
            className={`text-[1.0625rem] font-semibold tracking-tight transition-opacity duration-200 ${
              compact ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {title}
          </span>
          {mobileAction && <div className="absolute right-1 flex items-center">{mobileAction}</div>}
        </div>
      </header>
      <div className="px-4 pb-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[2rem] leading-[2.375rem] font-bold tracking-[-0.025em] text-label">{title}</h1>
          {badge && (
            <span className="inline-flex h-6 items-center rounded-md border border-border bg-surface-subtle px-2 text-[0.75rem] font-medium text-label-2">
              {badge}
            </span>
          )}
        </div>
        {subtitle && <p className="mt-1 text-[0.9375rem] leading-[1.375rem] text-label-2">{subtitle}</p>}
        <div ref={sentinel} />
      </div>
      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-3">{children}</div>
    </div>
  )
}

/** Tactile button meeting WCAG >= 4.5:1 contrast and platform touch/pointer targets. */
export function Button({
  children,
  onClick,
  type = 'button',
  variant = 'secondary',
  size = 'md',
  disabled,
  className = '',
}: {
  children: ReactNode
  onClick?: () => void
  type?: 'button' | 'submit'
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
  disabled?: boolean
  className?: string
}) {
  const sizes =
    size === 'sm'
      ? 'min-h-9 px-3 text-[0.8125rem] rounded-[0.4375rem] md:min-h-0 md:h-7 md:px-2.5'
      : 'min-h-11 px-3.5 text-[0.9375rem] rounded-[0.5rem] md:min-h-0 md:h-8 md:px-3 md:text-[0.8125rem]'
  const look =
    variant === 'primary'
      ? 'bg-accent-fill text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(0_0_0/0.14)] hover:bg-accent-fill-hover'
      : variant === 'danger'
        ? 'bg-red-fill text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(0_0_0/0.14)] hover:brightness-95'
        : variant === 'ghost'
          ? 'text-label-2 hover:bg-fill hover:text-label'
          : 'border border-border bg-card text-label shadow-[var(--shadow-control)] hover:border-border-strong hover:bg-card-hover'
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 font-medium whitespace-nowrap transition duration-150 outline-none focus-visible:ring-2 focus-visible:ring-accent/45 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 ${sizes} ${look} ${className}`}
    >
      {children}
    </button>
  )
}

/** Card surface with optional integrated header bar so sibling cards align cleanly. */
export function Group({
  header,
  action,
  footer,
  children,
  className = '',
}: {
  header?: ReactNode
  action?: ReactNode
  footer?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={className}>
      <div className="overflow-hidden rounded-[0.75rem] bg-card shadow-card">
        {header && (
          <div className="flex items-center justify-between gap-3 border-b border-border bg-surface-subtle/60 px-4 py-2.5">
            <h2 className="text-[0.8125rem] font-medium tracking-[0.01em] text-label-2">{header}</h2>
            {action}
          </div>
        )}
        <div className="divide-y divide-border">{children}</div>
      </div>
      {footer && <p className="mt-2 px-1 text-[0.8125rem] leading-[1.1875rem] text-label-3">{footer}</p>}
    </section>
  )
}

export function Row({
  label,
  detail,
  sub,
  to,
  href,
  onClick,
  tone,
}: {
  label: ReactNode
  detail?: ReactNode
  sub?: ReactNode
  to?: string
  href?: string
  onClick?: () => void
  tone?: 'accent' | 'red'
}) {
  const color = tone === 'accent' ? 'text-accent-text' : tone === 'red' ? 'text-red' : 'text-label'
  const interactive = Boolean(to || href || onClick)
  const body = (
    <div className="flex min-h-[3rem] items-center justify-between gap-4 px-4 py-2.5 md:min-h-[2.75rem]">
      <div className="min-w-0 flex-1">
        <div className={`truncate text-[1rem] leading-[1.375rem] md:text-[0.875rem] md:leading-[1.25rem] ${interactive ? 'font-medium' : ''} ${color}`}>
          {label}
        </div>
        {sub && <div className="mt-0.5 truncate text-[0.8125rem] leading-[1.125rem] text-label-3 md:text-[0.75rem]">{sub}</div>}
      </div>
      {detail !== undefined && (
        <div className="num shrink-0 text-right text-[1rem] font-medium text-label-2 md:text-[0.875rem]">{detail}</div>
      )}
      {to && <ChevronRight className="size-4 shrink-0 text-label-3 transition-transform group-hover:translate-x-0.5" strokeWidth={1.75} />}
      {href && <ArrowUpRight className="size-4 shrink-0 text-label-3 transition-colors group-hover:text-accent-text" strokeWidth={1.75} />}
    </div>
  )
  const pressable =
    'group block w-full cursor-pointer text-left transition-colors hover:bg-card-hover active:bg-card-pressed focus-visible:bg-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent/40'
  if (to)
    return (
      <Link to={to} className={pressable}>
        {body}
      </Link>
    )
  if (href)
    return (
      <a href={href} target="_blank" rel="noreferrer" className={pressable}>
        {body}
      </a>
    )
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={pressable}>
        {body}
      </button>
    )
  return body
}

/** ⓘ with full accessible hit target (44px mobile / 28px desktop) expanding an inline callout. */
export function InfoTip({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-label="Info"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((o) => !o)
        }}
        className="-my-2.5 -mr-2 ml-0.5 inline-flex size-11 cursor-pointer items-center justify-center rounded-full align-middle text-label-3 transition-colors hover:bg-fill hover:text-label focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 md:-my-1.5 md:-mr-1 md:size-7"
      >
        <Info className="size-[1rem] md:size-[0.9375rem]" strokeWidth={1.85} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <m.span
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={spring}
            className="block overflow-hidden whitespace-normal"
          >
            <span className="mt-2 block rounded-lg border border-border bg-surface-subtle/80 px-3 py-2 text-[0.8125rem] leading-[1.25rem] font-normal text-label-2">
              {children}
            </span>
          </m.span>
        )}
      </AnimatePresence>
    </>
  )
}

export function Banner({
  children,
  action,
  onDismiss,
  tone = 'yellow',
}: {
  children: ReactNode
  action?: { label: string; onClick: () => void }
  onDismiss?: { label: string; onClick: () => void }
  tone?: 'yellow' | 'accent' | 'neutral'
}) {
  const palette =
    tone === 'yellow'
      ? 'border-yellow-border bg-yellow-soft text-label'
      : tone === 'accent'
        ? 'border-accent-border bg-accent-soft text-label'
        : 'border-border bg-card text-label shadow-card'
  const Icon = tone === 'yellow' ? AlertTriangle : tone === 'accent' ? Sparkles : Info
  const iconColor = tone === 'yellow' ? 'text-orange' : tone === 'accent' ? 'text-accent-text' : 'text-label-3'

  return (
    <m.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={spring}
      className={`flex flex-col gap-3 rounded-[0.625rem] border px-4 py-3 text-[0.875rem] leading-[1.3125rem] md:flex-row md:items-center md:justify-between ${palette}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className={`mt-0.5 size-4 shrink-0 ${iconColor}`} strokeWidth={1.85} />
        <div className="min-w-0">{children}</div>
      </div>
      {(action || onDismiss) && (
        <div className="flex shrink-0 items-center gap-2 pl-6 md:pl-0">
          {action && (
            <Button size="sm" variant="primary" onClick={action.onClick}>
              {action.label}
            </Button>
          )}
          {onDismiss && (
            <Button size="sm" variant="ghost" onClick={onDismiss.onClick}>
              {onDismiss.label}
            </Button>
          )}
        </div>
      )}
    </m.div>
  )
}

export function Footnote({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <p className={`px-1 text-center text-[0.8125rem] leading-[1.1875rem] text-label-3 md:text-[0.75rem] ${className}`}>{children}</p>
}

/** Accessible confirmation modal with focus trap and focus restoration (replaces window.confirm). */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  confirmVariant = 'danger',
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  cancelLabel: string
  confirmVariant?: 'danger' | 'primary' | 'secondary'
  onConfirm: () => void
  onCancel: () => void
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const cancelBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    // Focus Cancel by default so an accidental Return cannot trigger destructive confirmation.
    cancelBtnRef.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCancel()
        return
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )
        if (focusables.length === 0) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last?.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first?.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      previous?.focus()
    }
  }, [open, onCancel])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onCancel}
            className="fixed inset-0 bg-black/35 backdrop-blur-[2px]"
          />
          <m.div
            ref={panelRef}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            aria-describedby="confirm-dialog-message"
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={spring}
            className="relative z-10 w-full max-w-[24rem] overflow-hidden rounded-[0.875rem] bg-card shadow-elevated"
          >
            <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-2">
              <h3 id="confirm-dialog-title" className="text-[1rem] font-semibold text-label md:text-[0.9375rem]">
                {title}
              </h3>
              <button
                type="button"
                aria-label={cancelLabel}
                onClick={onCancel}
                className="-mr-1.5 -mt-1 flex size-8 cursor-pointer items-center justify-center rounded-md text-label-3 transition-colors hover:bg-fill hover:text-label focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45"
              >
                <X className="size-4" strokeWidth={1.75} />
              </button>
            </div>
            <p id="confirm-dialog-message" className="px-5 pb-5 text-[0.9375rem] leading-[1.375rem] text-label-2 md:text-[0.875rem]">
              {message}
            </p>
            <div className="flex items-center justify-end gap-2 border-t border-border bg-surface-subtle/50 px-5 py-3">
              <button
                ref={cancelBtnRef}
                type="button"
                onClick={onCancel}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-[0.5rem] border border-border bg-card px-3.5 text-[0.9375rem] font-medium text-label shadow-[var(--shadow-control)] transition hover:border-border-strong hover:bg-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45 md:min-h-0 md:h-8 md:px-3 md:text-[0.8125rem]"
              >
                {cancelLabel}
              </button>
              <Button variant={confirmVariant} onClick={onConfirm}>
                {confirmLabel}
              </Button>
            </div>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  )
}
