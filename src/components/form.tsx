import { ChevronDown, X } from 'lucide-react'
import { useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import { Drawer } from 'vaul'
import { useI18n } from '../i18n'
import { useIsDesktop } from '../lib/useIsDesktop'
import { Button, ConfirmDialog } from './ui'

/** Bottom sheet on phones, slide-over inspector panel on desktop. Guards unsaved changes on dismiss. */
export function Sheet({
  open,
  onOpenChange,
  title,
  onSave,
  saveDisabled,
  dirty = false,
  footerLeft,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  onSave: () => void
  saveDisabled?: boolean
  /** When true, dismissing via swipe/backdrop/cancel asks to confirm discarding unsaved edits. */
  dirty?: boolean
  /** Optional left-aligned action in the desktop footer (e.g. Delete). */
  footerLeft?: ReactNode
  children: ReactNode
}) {
  const { t } = useI18n()
  const desktop = useIsDesktop()
  const [confirmDiscard, setConfirmDiscard] = useState(false)

  const requestClose = () => {
    if (dirty) setConfirmDiscard(true)
    else onOpenChange(false)
  }

  return (
    <>
      <Drawer.Root
        open={open}
        onOpenChange={(next) => {
          if (!next) requestClose()
          else onOpenChange(true)
        }}
        repositionInputs={false}
        direction={desktop ? 'right' : 'bottom'}
      >
        <Drawer.Portal>
          <Drawer.Overlay
            className={`fixed inset-0 z-40 ${desktop ? 'bg-black/20 backdrop-blur-[1px]' : 'bg-black/40'}`}
          />
          <Drawer.Content
            className={
              desktop
                ? 'fixed inset-y-3 right-3 z-50 flex w-[27.5rem] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-[0.875rem] bg-bg shadow-elevated outline-none'
                : 'fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[94dvh] max-w-2xl flex-col overflow-hidden rounded-t-[1rem] bg-bg shadow-elevated outline-none'
            }
          >
            {!desktop && <div className="mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-full bg-border-strong" />}
            <form
              className="flex min-h-0 flex-1 flex-col"
              onSubmit={(e) => {
                e.preventDefault()
                if (!saveDisabled) onSave()
              }}
            >
              {desktop ? (
                <div className="flex h-[3.25rem] shrink-0 items-center justify-between border-b border-border bg-card px-5">
                  <Drawer.Title className="text-[0.9375rem] font-semibold tracking-[-0.01em] text-label">
                    {title}
                  </Drawer.Title>
                  <button
                    type="button"
                    aria-label={t.common.close}
                    onClick={requestClose}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-md text-label-3 transition-colors hover:bg-fill hover:text-label focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/45"
                  >
                    <X className="size-4" strokeWidth={1.75} />
                  </button>
                </div>
              ) : (
                <div className="flex min-h-12 shrink-0 items-center justify-between border-b border-border px-2">
                  <button
                    type="button"
                    className="min-h-11 cursor-pointer rounded-lg px-2.5 text-[1rem] text-label-2 active:opacity-50"
                    onClick={requestClose}
                  >
                    {t.common.cancel}
                  </button>
                  <Drawer.Title className="text-[1.0625rem] font-semibold text-label">{title}</Drawer.Title>
                  <button
                    type="submit"
                    disabled={saveDisabled}
                    className="min-h-11 cursor-pointer rounded-lg px-2.5 text-[1rem] font-semibold text-accent-text active:opacity-50 disabled:text-label-4"
                  >
                    {t.common.save}
                  </button>
                </div>
              )}
              <Drawer.Description className="sr-only">{title}</Drawer.Description>
              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] md:px-5 md:py-5">
                {children}
              </div>
              {desktop && (
                <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-card px-5 py-3">
                  <div>{footerLeft}</div>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" onClick={requestClose}>
                      {t.common.cancel}
                    </Button>
                    <Button type="submit" variant="primary" disabled={saveDisabled}>
                      {t.common.save}
                    </Button>
                  </div>
                </div>
              )}
            </form>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      <ConfirmDialog
        open={confirmDiscard}
        title={t.common.discardTitle}
        message={t.common.discardBody}
        confirmLabel={t.common.discardAction}
        cancelLabel={t.common.keepEditing}
        confirmVariant="danger"
        onConfirm={() => {
          setConfirmDiscard(false)
          onOpenChange(false)
        }}
        onCancel={() => setConfirmDiscard(false)}
      />
    </>
  )
}

/** Label on the left, tactile bordered control on the right, inside a Group. */
export function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <label className="flex min-h-[3.25rem] items-center justify-between gap-4 px-4 py-2 md:min-h-[3rem]">
      <span className="min-w-0 text-[1rem] leading-[1.375rem] text-label md:text-[0.875rem] md:leading-[1.25rem]">
        {label}
      </span>
      <span className="flex shrink-0 items-center justify-end">{children}</span>
    </label>
  )
}

const controlBox =
  'min-h-10 w-[10.5rem] sm:w-[12.5rem] rounded-[0.5rem] border border-border bg-bg/70 px-2.5 text-[1rem] text-label shadow-[var(--shadow-control)] outline-none transition duration-150 hover:border-border-strong focus:border-accent focus:bg-card focus:ring-2 focus:ring-accent/20 placeholder:text-label-4 md:min-h-0 md:h-[2.125rem] md:text-[0.875rem]'

export function TextInput({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`num text-right ${controlBox} ${className}`} />
}

/** Dollar amount input with a crisp inline $ prefix. */
export function MoneyInput({
  value,
  onChange,
  placeholder = '0.00',
  className = '',
  ...rest
}: { value: string; onChange: (v: string) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return (
    <div
      className={`flex min-h-10 w-[10.5rem] items-center rounded-[0.5rem] border border-border bg-bg/70 px-2.5 shadow-[var(--shadow-control)] transition duration-150 hover:border-border-strong focus-within:border-accent focus-within:bg-card focus-within:ring-2 focus-within:ring-accent/20 sm:w-[12.5rem] md:min-h-0 md:h-[2.125rem] ${className}`}
    >
      <span className="pointer-events-none mr-1 select-none text-[0.875rem] font-medium text-label-3">$</span>
      <input
        inputMode="decimal"
        placeholder={placeholder.replace(/^\$/, '')}
        autoComplete="off"
        {...rest}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ''))}
        className="num w-full min-w-0 bg-transparent text-right text-[1rem] text-label outline-none placeholder:text-label-4 md:text-[0.875rem]"
      />
    </div>
  )
}

/** Styled native select with a crisp chevron indicator. */
export function SelectInput({ className = '', children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={`relative w-[10.5rem] sm:w-[12.5rem] ${className}`}>
      <select
        {...props}
        className="min-h-10 w-full cursor-pointer appearance-none truncate rounded-[0.5rem] border border-border bg-bg/70 py-0 pr-8 pl-2.5 text-[1rem] text-label shadow-[var(--shadow-control)] outline-none transition duration-150 hover:border-border-strong focus:border-accent focus:bg-card focus:ring-2 focus:ring-accent/20 md:min-h-0 md:h-[2.125rem] md:text-[0.875rem]"
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-label-3"
        strokeWidth={2}
      />
    </div>
  )
}

/** "1,234.5" → 123450 cents. Undefined when empty or not a number. */
export function parseMoney(text: string): number | undefined {
  const clean = text.replace(/,/g, '').trim()
  if (!/^\d+(\.\d{0,2})?$|^\.\d{1,2}$/.test(clean)) return undefined
  return Math.round(Number(clean) * 100)
}

/** 123450 → "1234.50"; 0 → "" so the placeholder shows. */
export function centsToInput(cents: number | undefined): string {
  if (!cents) return ''
  return (cents / 100).toFixed(2).replace(/\.00$/, '')
}

/** 0–100% slider in steps of 5, with a filled track and pill badge. */
export function PercentSlider({
  value,
  onChange,
  label,
}: {
  value: number
  onChange: (v: number) => void
  label: string
}) {
  const pct = Math.round(value * 100)
  return (
    <div className="px-4 py-3.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[1rem] leading-[1.375rem] text-label md:text-[0.875rem] md:leading-[1.25rem]">{label}</span>
        <span className="num rounded-md bg-accent-soft px-2 py-0.5 text-[0.8125rem] font-semibold text-accent-text">
          {pct}%
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={pct}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        style={{
          background: `linear-gradient(to right, var(--accent) ${pct}%, var(--border-strong) ${pct}%)`,
        }}
        className="bach-slider mt-3 w-full"
      />
    </div>
  )
}

/** Large centered amount card for the primary field of a sheet. */
export function HeroMoneyInput({
  value,
  onChange,
  label,
  autoFocus,
}: {
  value: string
  onChange: (v: string) => void
  label: string
  autoFocus?: boolean
}) {
  return (
    <label className="block cursor-text rounded-[0.75rem] border border-border bg-card px-4 py-5 text-center shadow-card transition duration-150 hover:border-border-strong focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
      <span className="block text-[0.8125rem] font-medium text-label-2">{label}</span>
      <span className="mt-1.5 flex items-baseline justify-center gap-0.5">
        <span className="text-[1.75rem] font-semibold text-label-3">$</span>
        <input
          inputMode="decimal"
          autoComplete="off"
          autoFocus={autoFocus}
          placeholder="0"
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ''))}
          className="num max-w-[12ch] bg-transparent text-center !text-[2.375rem] leading-[2.75rem] font-semibold tracking-[-0.02em] text-label outline-none placeholder:text-label-4"
          style={{ width: `${Math.max(1, value.length) + 0.8}ch` }}
        />
      </span>
    </label>
  )
}
