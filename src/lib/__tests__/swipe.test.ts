import { describe, expect, it } from 'vitest'
import { swipeDirection } from '@/components/domain/useSwipe'

const at = (dx: number, dy = 0, velocity = 0.1, heading = dx) =>
  swipeDirection({ dx, dy, width: 400, velocity, heading })

describe('what counts as a swipe', () => {
  it('needs a quarter of the card', () => {
    expect([at(99), at(-99), at(100), at(-100)]).toEqual([0, 0, 1, -1])
  })
  it('accepts a definite flick, not a twitch', () => {
    expect([at(60, 0, 0.9), at(-60, 0, 0.9), at(30, 0, 2)]).toEqual([1, -1, 0])
  })
  it('treats a flick back as changing your mind', () => {
    expect([at(70, 0, 0.9, -1), at(-70, 0, 0.9, 1)]).toEqual([0, 0])
  })
  it('leaves a diagonal scroll alone', () => {
    expect([at(150, 140), at(150, 60)]).toEqual([0, 1])
  })
})
