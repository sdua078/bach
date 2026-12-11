import { X } from 'lucide-react'
import { AnimatePresence, m } from 'motion/react'
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useI18n } from '../i18n'
import { spring, useSidebar } from './ui'

interface Toast {
  id: number
  message: string
  action?: { label: string; onClick: () => void }
}

type Show = (message: string, action?: Toast['action']) => void

const ToastContext = createContext<Show>(() => {})

const TOAST_MS = 8_000

export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n()
  const { open: sidebarOpen } = useSidebar()
  const [toast, setToast] = useState<Toast | null>(null)
  const [paused, setPaused] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const dismiss = useCallback(() => {
    clearTimeout(timer.current)
    setToast(null)
    setPaused(false)
  }, [])

  const show = useCallback<Show>((message, action) => {
    clearTimeout(timer.current)
    setPaused(false)
    setToast({ id: Date.now(), message, action })
  }, [])

  useEffect(() => {
    if (!toast || paused) return
    timer.current = setTimeout(() => setToast((cur) => (cur?.id === toast.id ? null : cur)), TOAST_MS)
    return () => clearTimeout(timer.current)
  }, [toast, paused])

  // Allow Cmd/Ctrl+Z to trigger an active Undo toast on desktop keyboards.
  useEffect(() => {
    if (!toast?.action) return
    const action = toast.action
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        const tag = (e.target as HTMLElement | null)?.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA') return
        e.preventDefault()
        action.onClick()
        dismiss()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toast, dismiss])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+4.75rem)] z-[60] flex justify-center px-4 md:bottom-6 ${
          sidebarOpen ? 'md:left-[13.75rem] lg:left-[14.5rem]' : ''
        }`}
      >
        <AnimatePresence>
          {toast && (
            <m.div
              key={toast.id}
              role="status"
              aria-live="polite"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onFocus={() => setPaused(true)}
              onBlur={() => setPaused(false)}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={spring}
              className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/15 bg-[#18181b] py-2 pr-2 pl-4 text-[0.875rem] font-medium text-white shadow-elevated dark:bg-[#27272a]"
            >
              <span>{toast.message}</span>
              {toast.action && (
                <button
                  type="button"
                  className="min-h-8 cursor-pointer rounded-full bg-white/12 px-3 py-1 text-[0.8125rem] font-semibold text-[#5eead4] transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5eead4] active:opacity-70"
                  onClick={() => {
                    toast.action?.onClick()
                    dismiss()
                  }}
                >
                  {toast.action.label}
                </button>
              )}
              <button
                type="button"
                aria-label={t.common.close}
                onClick={dismiss}
                className="flex size-7 cursor-pointer items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/12 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <X className="size-3.5" strokeWidth={2} />
              </button>
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): Show {
  return useContext(ToastContext)
}
