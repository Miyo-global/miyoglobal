'use client'

import { useEffect, useRef, useState } from 'react'
import { Clock } from '@/components/icons'
import { cn } from '@/lib/cn'
import { formatRemaining } from '@/lib/dates'

/**
 * Countdown chip (DESIGN_SYSTEM §7.11). `deadline` and `serverNow` come from the server so the demo clock applies.
 * Over 12 h neutral, under 12 h warning, expired danger. Updates every 60 s, every second under 1 h.
 * Announces politely only at 24 h, 12 h, 1 h and expiry.
 */
export function TimerChip({
  deadline,
  serverNow,
  suffix = '',
  className,
  size = 'sm',
}: {
  deadline: string
  serverNow: string
  suffix?: string
  className?: string
  size?: 'sm' | 'lg'
}) {
  const skew = useRef(new Date(serverNow).getTime() - Date.now())
  const [now, setNow] = useState(() => Date.now() + skew.current)
  const left = new Date(deadline).getTime() - now
  const underHour = left > 0 && left < 3600_000

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now() + skew.current), underHour ? 1000 : 60_000)
    return () => clearInterval(id)
  }, [underHour])

  const milestone =
    left <= 0
      ? 'Expired'
      : left < 3600_000
        ? 'Under 1 hour left'
        : left < 12 * 3600_000
          ? 'Under 12 hours left'
          : left < 24 * 3600_000
            ? 'Under 24 hours left'
            : ''
  const tone =
    left <= 0
      ? 'border-danger-border bg-danger-bg text-danger'
      : left < 12 * 3600_000
        ? 'border-warning-border bg-warning-bg text-warning'
        : 'border-stone-300 bg-white text-stone-800'
  const text = left <= 0 ? 'Expired' : `${formatRemaining(left)}${suffix}`
  return (
    <span
      data-testid="timer-chip"
      data-tone={left <= 0 ? 'expired' : left < 12 * 3600_000 ? 'warning' : 'neutral'}
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border font-mono tabular',
        size === 'lg' ? 'h-9 px-3 text-body' : 'h-6 px-2 text-[13px]',
        tone,
        className,
      )}
    >
      <Clock size={size === 'lg' ? 18 : 14} strokeWidth={1.5} aria-hidden />
      <span suppressHydrationWarning>{text}</span>
      <span className="sr-only" aria-live="polite">
        {milestone}
      </span>
    </span>
  )
}
