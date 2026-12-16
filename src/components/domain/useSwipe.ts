'use client'

import { useDrag } from '@use-gesture/react'
import { useEffect, useRef, useState } from 'react'

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

const EXIT_MS = 240
const RETURN_MS = 180
const MAX_TILT = 4
/** A drag that starts on one of these belongs to the control, never to the card. */
const CONTROLS = 'a,button,input,select,textarea,summary,label,[role="slider"],[data-no-swipe]'

/** A quarter of the card, or a definite sideways flick. Anything less snaps back. */
export function swipeDirection(m: {
  dx: number
  dy: number
  width: number
  velocity: number
  /** Which way the finger was moving when it let go. */
  heading: number
}): -1 | 0 | 1 {
  const sideways = Math.abs(m.dx) > Math.abs(m.dy) * 1.5
  if (!sideways) return 0
  const far = Math.abs(m.dx) >= m.width * 0.25
  const flick = m.velocity > 0.6 && Math.abs(m.dx) > 48 && Math.sign(m.heading) === Math.sign(m.dx)
  return far || flick ? (m.dx < 0 ? -1 : 1) : 0
}

export function useSwipe(onLeft: () => void, onRight: () => void, enabled = true) {
  const reduced = useReducedMotion()
  const [dx, setDx] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [exit, setExit] = useState<0 | -1 | 1>(0)
  const busy = useRef(false)
  const latest = useRef({ onLeft, onRight })
  useEffect(() => {
    latest.current = { onLeft, onRight }
  })

  const commit = (dir: -1 | 1) => {
    if (busy.current || !enabled) return
    busy.current = true
    setExit(dir)
    setTimeout(
      () => {
        if (dir < 0) latest.current.onLeft()
        else latest.current.onRight()
        setExit(0)
        setDx(0)
        busy.current = false
      },
      reduced ? 0 : EXIT_MS,
    )
  }

  const bind = useDrag(
    ({
      first,
      active,
      movement: [mx, my],
      velocity: [vx],
      direction: [heading],
      tap,
      canceled,
      event,
      currentTarget,
      cancel,
    }) => {
      if (first && (event.target as Element | null)?.closest?.(CONTROLS)) return cancel()
      if (!enabled || busy.current || tap || canceled) {
        setDragging(false)
        setDx(0)
        return
      }
      if (active) {
        setDragging(true)
        setDx(mx)
        return
      }
      setDragging(false)
      const width = (currentTarget as HTMLElement | null)?.clientWidth || 320
      const dir = swipeDirection({ dx: mx, dy: my, width, velocity: vx, heading })
      if (dir) commit(dir)
      else setDx(0)
    },
    { axis: 'x', filterTaps: true },
  )

  const shownDx = reduced ? 0 : exit ? exit * 600 : dx
  const tilt = reduced ? 0 : Math.max(-MAX_TILT, Math.min(MAX_TILT, shownDx / 40))
  const style: React.CSSProperties = {
    transform: shownDx ? `translateX(${shownDx}px) rotate(${tilt}deg)` : undefined,
    transition:
      dragging || reduced
        ? 'none'
        : exit
          ? `transform ${EXIT_MS}ms cubic-bezier(0.3,0,1,1), opacity ${EXIT_MS}ms linear`
          : `transform ${RETURN_MS}ms cubic-bezier(0.2,0,0,1)`,
    opacity: exit && !reduced ? 0 : 1,
    touchAction: 'pan-y',
  }
  return { bind, style, dx, commit, dragging }
}
