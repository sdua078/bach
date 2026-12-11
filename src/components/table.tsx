import { ChevronDown, ChevronRight } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'

/** Modern Linear-style data table in a bordered card with horizontal scroll safety. */
export function Table({
  head,
  children,
  foot,
  minWidth = 'min-w-[40rem]',
}: {
  head: ReactNode
  children: ReactNode
  foot?: ReactNode
  minWidth?: string
}) {
  return (
    <div className="overflow-hidden rounded-[0.75rem] bg-card shadow-card">
      <div className="overflow-x-auto">
        <table className={`w-full border-collapse text-[0.84375rem] ${minWidth}`}>
          <thead>
            <tr className="border-b border-border bg-surface-subtle/70 text-left text-[0.75rem] font-medium tracking-[0.01em] text-label-3">
              {head}
            </tr>
          </thead>
          <tbody>{children}</tbody>
          {foot && (
            <tfoot>
              <tr className="border-t border-border bg-surface-subtle/50 text-[0.84375rem] font-semibold text-label">
                {foot}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}

export function Th({ children, right, className = '' }: { children?: ReactNode; right?: boolean; className?: string }) {
  return (
    <th className={`px-4 py-2.5 font-medium whitespace-nowrap ${right ? 'text-right' : ''} ${className}`}>
      {children}
    </th>
  )
}

export function Td({
  children,
  right,
  muted,
  colSpan,
  className = '',
}: {
  children?: ReactNode
  right?: boolean
  muted?: boolean
  colSpan?: number
  className?: string
}) {
  return (
    <td
      colSpan={colSpan}
      className={`px-4 py-3 ${right ? 'num text-right' : ''} ${muted ? 'text-label-2' : 'text-label'} ${className}`}
    >
      {children}
    </td>
  )
}

/** Keyboard- and pointer-accessible clickable data row with hover/focus cue. */
export function Tr({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <tr
      onClick={onClick}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick()
              }
            }
          : undefined
      }
      className="group cursor-pointer border-b border-border transition-colors last:border-b-0 hover:bg-card-hover focus-visible:bg-card-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent active:bg-card-pressed"
    >
      {children}
    </tr>
  )
}

/** Subtle hover/focus chevron placed in the trailing action column of clickable rows. */
export function RowChevronCell() {
  return (
    <td className="px-4 py-3 text-right">
      <ChevronRight
        className="ml-auto size-4 text-label-3 opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100 group-focus-visible:opacity-100"
        strokeWidth={1.75}
      />
    </td>
  )
}

const cellControl =
  'h-8 w-full rounded-[0.4375rem] border border-border bg-card px-2.5 text-[0.8125rem] text-label shadow-[var(--shadow-control)] outline-none transition duration-150 hover:border-border-strong focus:border-accent focus:ring-2 focus:ring-accent/20 placeholder:text-label-4'

export function CellInput({ className = '', ...props }: ComponentProps<'input'>) {
  return <input {...props} className={`${cellControl} ${className}`} />
}

export function CellSelect({ className = '', children, ...props }: ComponentProps<'select'>) {
  return (
    <div className="relative">
      <select {...props} className={`${cellControl} cursor-pointer appearance-none pr-7 ${className}`}>
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-label-3"
        strokeWidth={2}
      />
    </div>
  )
}

/** Clean inline quick-entry row at the top of a desktop table. */
export function QuickRow({ children }: { children: ReactNode }) {
  return <tr className="border-b border-border bg-surface-subtle/40">{children}</tr>
}

/** Thoughtful empty state row inside desktop tables. */
export function TableEmpty({ colSpan, message }: { colSpan: number; message: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-6 py-12 text-center text-[0.875rem] text-label-2">
        {message}
      </td>
    </tr>
  )
}
