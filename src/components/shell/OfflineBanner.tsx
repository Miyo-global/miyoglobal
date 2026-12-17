'use client'

import { useEffect, useState } from 'react'
import { WifiOff } from '@/components/icons'

/** Shows a fixed notice while the browser reports no connection. */
export function OfflineBanner() {
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine)
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  if (!offline) return null
  return (
    <div
      role="status"
      data-testid="offline-banner"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-lg items-center justify-center gap-sm rounded-lg bg-primary px-lg py-md pb-[max(12px,env(safe-area-inset-bottom))] text-body-sm text-on-primary shadow-3"
    >
      <WifiOff size={18} aria-hidden />
      You&apos;re offline. Changes won&apos;t save until your connection is back.
    </div>
  )
}
