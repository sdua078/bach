import { AlertTriangle, ArrowUpRight, ChevronRight, Info, Sparkles, X } from 'lucide-react'
import { AnimatePresence, m } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { useIsDesktop } from '../lib/useIsDesktop'

/** Crisp spring curve used for subtle transitions. */
export const spring = { type: 'spring', stiffness: 460, damping: 40, mass: 0.85 } as const

interface PageProps {
  title: string
  subtitle?: string
  /** Compact metadata pill rendered next to the desktop title (e.g. tax year). */
  badge?: string
  back?: { to: string; label: string }
  /** Buttons shown at the right of the title on desktop. */
  actions?: ReactNode
  /** Desktop content width. */
  wide?: boolean
  children: ReactNode
}

export function Page(props: PageProps) {
  return useIsDesktop() ? <DesktopPage {...props} /> : <MobilePage {...props} />
}

/** Modern macOS / Linear style workspace header and canvas. */
function DesktopPage({ title, subtitle, badge, actions, wide, children }: PageProps) {
  return (
    <div className={`mx-auto px-6 pt-8 pb-16 lg:px-10 lg:pt-9 ${wide ? 'max-w-[1120px]' : 'max-w-[880px]'}`}>
      <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h1 className="text-[22px] leading-[28px] font-semibold tracking-[-0.02em] text-label">{title}</h1>
            {badge && (
              <span className="inline-flex h-5 items-center rounded-md border border-border bg-surface-subtle px-2 text-[11px] font-medium text-label-2">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-1 text-[13.5px] leading-5 text-label-2">{subtitle}</p>}
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
      </header>
      <div className="space-y-6">{children}</div>
    </div>
  )
}

/** Mobile: large title that transitions smoothly into a frosted top bar on scroll. */
function MobilePage({ title, subtitle, badge, back, children }: PageProps) {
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
          compact ? 'border-b border-border bg-bar backdrop-blur-xl' : 'border-b border-transparent'
        }`}
      >
        <div className="relative flex h-11 items-center justify-center px-4">
          {back && (
            <Link
              to={back.to}
              className="absolute left-2 flex items-center text-[15px] font-medium text-accent active:opacity-50"
            >
              <ChevronRight className="size-5 rotate-180" strokeWidth={2} />
              {back.label}
            </Link>
          )}
          <span
            className={`text-[16px] font-semibold tracking-tight transition-opacity duration-200 ${
              compact ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {title}
          </span>
        </div>
      </header>
      <div className="px-4 pb-2">
        <div className="flex items-center gap-2">
          <h1 className="text-[28px] leading-[34px] font-bold tracking-[-0.025em] text-label">{title}</h1>
          {badge && (
            <span className="inline-flex h-5 items-center rounded-md border border-border bg-surface-subtle px-2 text-[11px] font-medium text-label-2">
              {badge}
            </span>
          )}
        </div>
        {subtitle && <p className="mt-1 text-[14px] leading-5 text-label-2">{subtitle}</p>}
        <div ref={sentinel} />
      </div>
      <div className="mx-auto max-w-2xl space-y-5 px-4 pt-3">{children}</div>
    </div>
  )
}

/** Tactile macOS / Linear button with crisp borders and focus ring. */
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
  const sizes = size === 'sm' ? 'h-7 px-2.5 text-[12.5px] rounded-[7px]' : 'h-8 px-3 text-[13px] rounded-[8px]'
  const look =
    variant === 'primary'
      ? 'bg-accent text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_1px_2px_rgb(0_0_0/0.12)] hover:bg-accent-hover'
      : variant === 'danger'
        ? 'bg-red text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_1px_2px_rgb(0_0_0/0.12)] hover:brightness-95'
        : variant === 'ghost'
          ? 'text-label-2 hover:bg-fill hover:text-label'
          : 'border border-border bg-card text-label shadow-[var(--shadow-control)] hover:border-border-strong hover:bg-card-hover'
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 font-medium whitespace-nowrap transition duration-150 outline-none focus-visible:ring-2 focus-visible:ring-accent/35 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 ${sizes} ${look} ${className}`}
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
      <div className="overflow-hidden rounded-[12px] bg-card shadow-card">
        {header && (
          <div className="flex items-center justify-between gap-3 border-b border-border bg-surface-subtle/50 px-4 py-2.5">
            <h2 className="text-[12px] font-medium tracking-[0.01em] text-label-2">{header}</h2>
            {action}
          </div>
        )}
        <div className="divide-y divide-border">{children}</div>
      </div>
      {footer && <p className="mt-2 px-1 text-[12px] leading-[18px] text-label-3">{footer}</p>}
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
  const color = tone === 'accent' ? 'text-accent' : tone === 'red' ? 'text-red' : 'text-label'
  const interactive = Boolean(to || href || onClick)
  const body = (
    <div className="flex min-h-[44px] items-center justify-between gap-4 px-4 py-2.5">
      <div className="min-w-0 flex-1">
        <div className={`truncate text-[14px] leading-5 ${interactive ? 'font-medium' : ''} ${color}`}>{label}</div>
        {sub && <div className="mt-0.5 truncate text-[12px] leading-4 text-label-3">{sub}</div>}
      </div>
      {detail !== undefined && (
        <div className="num shrink-0 text-right text-[14px] font-medium text-label-2">{detail}</div>
      )}
      {to && <ChevronRight className="size-4 shrink-0 text-label-4 transition-transform group-hover:translate-x-0.5" strokeWidth={1.75} />}
      {href && <ArrowUpRight className="size-4 shrink-0 text-label-4 transition-colors group-hover:text-accent" strokeWidth={1.75} />}
    </div>
  )
  const pressable =
    'group block w-full cursor-pointer text-left transition-colors hover:bg-card-hover active:bg-card-pressed focus-visible:bg-card-hover focus-visible:outline-none'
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

/** ⓘ that expands a clean inline callout. Jargon lives here, not in labels. */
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
        className="ml-1.5 inline-flex cursor-pointer align-[-3px] rounded-full p-0.5 text-label-3 transition-colors hover:bg-fill hover:text-label focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/35"
      >
        <Info className="size-[15px]" strokeWidth={1.75} />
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
            <span className="mt-2 block rounded-lg border border-border bg-surface-subtle/80 px-3 py-2 text-[12.5px] leading-[18px] font-normal text-label-2">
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
  const iconColor = tone === 'yellow' ? 'text-orange' : tone === 'accent' ? 'text-accent' : 'text-label-3'

  return (
    <m.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={spring}
      className={`flex flex-col gap-3 rounded-[10px] border px-4 py-3 text-[13.5px] leading-5 md:flex-row md:items-center md:justify-between ${palette}`}
    >
      <div className="flex items-start gap-2.5">
        <Icon className={`mt-0.5 size-4 shrink-0 ${iconColor}`} strokeWidth={1.8} />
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
  return <p className={`px-1 text-center text-[12px] leading-[18px] text-label-3 ${className}`}>{children}</p>
}

/** Lightweight modal dialog for destructive confirmations (replaces native window.confirm). */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  tone = 'danger',
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  message: string
  confirmLabel: string
  cancelLabel: string
  tone?: 'danger' | 'primary'
  onConfirm: () => void
  onCancel: () => void
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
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
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-dialog-title"
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={spring}
            className="relative z-10 w-full max-w-[380px] overflow-hidden rounded-[14px] bg-card shadow-elevated"
          >
            <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-2">
              <h3 id="confirm-dialog-title" className="text-[15px] font-semibold text-label">
                {title}
              </h3>
              <button
                type="button"
                aria-label={cancelLabel}
                onClick={onCancel}
                className="cursor-pointer rounded-md p-1 text-label-3 transition-colors hover:bg-fill hover:text-label"
              >
                <X className="size-4" strokeWidth={1.75} />
              </button>
            </div>
            <p className="px-5 pb-5 text-[13.5px] leading-5 text-label-2">{message}</p>
            <div className="flex items-center justify-end gap-2 border-t border-border bg-surface-subtle/50 px-5 py-3">
              <Button variant="secondary" onClick={onCancel}>
                {cancelLabel}
              </Button>
              <Button variant={tone === 'danger' ? 'danger' : 'primary'} onClick={onConfirm}>
                {confirmLabel}
              </Button>
            </div>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  )
}
