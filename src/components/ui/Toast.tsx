'use client'

import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { X } from '@/components/icons'
import { cn } from '@/lib/cn'

type Toast = {
  id: number
  text: string
  tone: 'info' | 'error'
  action?: { label: string; onClick: () => void }
  ms?: number
}
type Ctx = { show: (text: string, opts?: Partial<Omit<Toast, 'id' | 'text'>>) => void }

const ToastCtx = createContext<Ctx>({ show: () => {} })
export const useToast = () => useContext(ToastCtx)

export function flashNext(text: string) {
  sessionStorage.setItem('miyo_flash', text)
}

/** One toast at a time; 4 s, errors stay until dismissed (DESIGN_SYSTEM §7.12). */
export function ToastProvider({ children, initial }: { children: React.ReactNode; initial?: string | null }) {
  const [toast, setToast] = useState<Toast | null>(initial ? { id: 1, text: initial, tone: 'info' } : null)
  const show = useCallback<Ctx['show']>((text, opts = {}) => {
    setToast({ id: Date.now(), text, tone: opts.tone ?? 'info', action: opts.action, ms: opts.ms })
  }, [])
  useEffect(() => {
    const flash = sessionStorage.getItem('miyo_flash')
    if (flash) {
      sessionStorage.removeItem('miyo_flash')
      setToast({ id: Date.now(), text: flash, tone: 'info' })
    }
  }, [])
  useEffect(() => {
    if (!toast || toast.tone === 'error') return
    const id = setTimeout(() => setToast(null), toast.ms ?? 4000)
    return () => clearTimeout(id)
  }, [toast])
  return (
    <ToastCtx.Provider value={{ show }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 sm:bottom-6 sm:justify-end sm:px-6 lg:bottom-6"
      >
        {toast && (
          <div
            role={toast.tone === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto flex max-w-md items-center gap-3 rounded-lg px-4 py-3 text-body-sm shadow-3',
              toast.tone === 'error'
                ? 'border border-danger-border bg-danger-bg text-danger'
                : 'bg-navy-900 text-white',
            )}
          >
            <span>{toast.text}</span>
            {toast.action && (
              <button
                className="font-semibold text-gold-300 underline-offset-2 hover:underline"
                onClick={() => {
                  toast.action?.onClick()
                  setToast(null)
                }}
              >
                {toast.action.label}
              </button>
            )}
            <button
              aria-label="Dismiss"
              className="ml-1 opacity-70 hover:opacity-100"
              onClick={() => setToast(null)}
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </div>
        )}
      </div>
    </ToastCtx.Provider>
  )
}
