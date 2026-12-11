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
      className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-sm bg-primary px-lg py-md text-body-sm text-on-primary"
    >
      <WifiOff size={18} aria-hidden />
      You&apos;re offline. Changes won&apos;t save until your connection is back.
    </div>
  )
}
