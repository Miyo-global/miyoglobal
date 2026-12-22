import { describe, expect, it } from 'vitest'
import { roleFit } from '../role-fit'

const skill = (name: string, required: boolean, mine: boolean) => ({ name, required, mine, minLevel: 3 })
const role = {
  skills: [skill('React', true, true), skill('Go', true, true), skill('Terraform', true, false)],
  city: 'Bengaluru',
  workMode: 'HYBRID',
  noticeMaxDays: 30,
  fit: { total: 70, why: ['In budget'], band: 'IN_BAND' as const },
}
const you = { city: 'bengaluru ', workModes: ['HYBRID'], noticeDays: 30 }
const texts = (r: Parameters<typeof roleFit>[0], y = you, ok?: boolean) =>
  roleFit(r, y)
    .filter((x) => ok === undefined || x.ok === ok)
    .map((x) => x.text)

describe('roleFit', () => {
  it('counts required skills and names the missing one', () => {
    expect(texts(role, you, true)).toEqual([
      'You have 2 of 3 required skills',
      'The pay range covers what you asked for',
      "It's in Bengaluru, where you are",
      "You're open to hybrid work",
      "Your 30 days' notice is within their limit",
    ])
    expect(texts(role, you, false)).toEqual(["Terraform isn't on your profile"])
  })

  it('states each pay band from the candidate side, without the company wording', () => {
    const pay = (band: 'IN_BAND' | 'STRETCH' | 'OUT_OF_BAND') =>
      texts({ ...role, fit: { ...role.fit, band } }).find((t) => t.includes('range'))
    expect(pay('IN_BAND')).toBe('The pay range covers what you asked for')
    expect(pay('STRETCH')).toBe('The top of the range is a little under what you asked for')
    expect(pay('OUT_OF_BAND')).toBe('The top of the range is well under what you asked for')
    expect(texts({ ...role, fit: undefined }).join()).not.toMatch(/range|budget/)
  })

  it('states gaps in place, work mode and notice', () => {
    expect(
      texts(
        { ...role, workMode: 'ONSITE', noticeMaxDays: 0 },
        { ...you, city: 'Pune', noticeDays: 60 },
        false,
      ),
    ).toEqual([
      "Terraform isn't on your profile",
      "It's in Bengaluru and you're in Pune",
      "It's onsite, which isn't a work mode you picked",
      'Your notice is 60 days and they want someone who can start right away',
    ])
  })

  it('handles no overlap, one skill, nice-to-haves and remote roles', () => {
    const r = { ...role, skills: [skill('A', true, false), skill('B', true, false), skill('C', false, true)] }
    expect(texts(r).slice(0, 2)).toEqual([
      "A and B aren't on your profile",
      'You have C, which would be nice to have',
    ])
    expect(texts({ ...role, skills: [skill('A', true, true)] })[0]).toBe('You have A, the one required skill')
    expect(texts({ ...role, workMode: 'REMOTE' }).join()).not.toContain('Bengaluru')
  })
})
