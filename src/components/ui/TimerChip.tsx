'use client'

import { useEffect, useRef, useState } from 'react'
import { Clock } from '@/components/icons'
import { cn } from '@/lib/cn'
import { formatRemaining } from '@/lib/dates'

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
      ? 'bg-danger-container text-on-danger-container'
      : left < 12 * 3600_000
        ? 'bg-warning-container text-on-warning-container'
        : 'bg-warning-container text-on-warning-container'
  const text = left <= 0 ? 'Expired' : `${formatRemaining(left)}${suffix}`
  return (
    <span
      data-testid="timer-chip"
      data-tone={left <= 0 ? 'expired' : left < 12 * 3600_000 ? 'warning' : 'neutral'}
      className={cn(
        'tabular inline-flex items-center gap-[6px] whitespace-nowrap rounded-full font-semibold',
        size === 'lg' ? 'px-md py-[7px] text-mono-md' : 'px-[10px] py-[4px] text-mono-sm',
        tone,
        className,
      )}
    >
      <Clock size={size === 'lg' ? 16 : 14} strokeWidth={1.75} aria-hidden />
      <span suppressHydrationWarning>{text}</span>
      <span className="sr-only" aria-live="polite">
        {milestone}
      </span>
    </span>
  )
}
