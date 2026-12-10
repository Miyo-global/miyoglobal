'use client'

import { useDrag } from '@use-gesture/react'
import { useEffect, useState } from 'react'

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

/**
 * DESIGN_SYSTEM §5: follows the pointer 1:1, rotates up to 8° at 160 px, commits at 120 px or a flick
 * faster than 0.5 px/ms, otherwise springs back in 200 ms. Reduced motion: no rotation, no follow; fade out.
 */
export function useSwipe(onLeft: () => void, onRight: () => void, enabled = true) {
  const reduced = useReducedMotion()
  const [dx, setDx] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [exit, setExit] = useState<0 | -1 | 1>(0)

  const commit = (dir: -1 | 1) => {
    setExit(dir)
    setTimeout(
      () => {
        if (dir < 0) onLeft()
        else onRight()
        setExit(0)
        setDx(0)
      },
      reduced ? 120 : 320,
    )
  }

  const bind = useDrag(
    ({ active, movement: [mx], velocity: [vx], direction: [dirx], tap }) => {
      if (!enabled || tap) return
      if (active) {
        setDragging(true)
        setDx(mx)
        return
      }
      setDragging(false)
      const flick = vx > 0.5 && Math.sign(dirx) === Math.sign(mx)
      if (Math.abs(mx) >= 120 || flick) commit(mx < 0 ? -1 : 1)
      else setDx(0)
    },
    { axis: 'x', filterTaps: true, pointer: { touch: true } },
  )

  const shownDx = reduced ? 0 : exit ? exit * 600 : dx
  const rot = reduced ? 0 : Math.max(-8, Math.min(8, (shownDx / 160) * 8))
  const style: React.CSSProperties = {
    transform: `translateX(${shownDx}px) rotate(${rot}deg)`,
    transition: dragging
      ? 'none'
      : reduced
        ? 'opacity 120ms linear'
        : exit
          ? 'transform 320ms cubic-bezier(0.3,0,0,1), opacity 320ms'
          : 'transform 200ms cubic-bezier(0.2,0,0,1)',
    opacity: exit ? 0 : 1,
    touchAction: 'pan-y',
  }
  return { bind, style, dx: reduced ? dx : shownDx, commit, dragging }
}
