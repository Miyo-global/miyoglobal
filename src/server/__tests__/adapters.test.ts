import { describe, expect, it } from 'vitest'
import { ai, interviewScore, verdictFor } from '../adapters/ai'
import { signWebhook, DEV_ATS_KEY } from '../adapters/ats'
import { createHmac } from 'node:crypto'

describe('mock AI is deterministic', () => {
  it('scores the same answer the same way', async () => {
    const a = await ai.scoreShortTask(
      'Profile React',
      'I used the profiler and memo and virtualised the list with a debounce.',
      ['profiler', 'memo', 'debounce'],
    )
    const b = await ai.scoreShortTask(
      'Profile React',
      'I used the profiler and memo and virtualised the list with a debounce.',
      ['profiler', 'memo', 'debounce'],
    )
    expect(a).toEqual(b)
    expect(a.feedback).toContain('Covered profiler, memo, debounce')
    expect((await ai.scoreShortTask('x', '', ['a'])).score).toBe(0)
  })
  it('picks 4 interview questions and quotes a term in the follow-up', async () => {
    const qs = await ai.generateInterviewQuestions({
      roleFamily: 'ENGINEERING',
      title: 'Engineer',
      skills: [],
      bank: ['a', 'b', 'c', 'd', 'e', 'f'],
    })
    expect(qs).toHaveLength(4)
    expect(
      await ai.generateInterviewQuestions({
        roleFamily: 'ENGINEERING',
        title: 'Engineer',
        skills: [],
        bank: ['a', 'b', 'c', 'd', 'e', 'f'],
      }),
    ).toEqual(qs)
    expect(await ai.generateFollowUp('q', 'We moved our cluster to Kubernetes last year.')).toBe(
      'You mentioned Kubernetes. What would you do differently if you did it again?',
    )
    const r = await ai.scoreInterview(['I led the migration and measured latency because users complained.'])
    expect(Object.keys(r)).toEqual(['communication', 'depth', 'problemSolving', 'roleFit'])
    expect(interviewScore(r)).toBeGreaterThanOrEqual(0)
  })
  it('maps verdict bands', () => {
    expect([verdictFor(85), verdictFor(70), verdictFor(50), verdictFor(49)]).toEqual([
      'STRONG',
      'SOLID',
      'MIXED',
      'NEEDS_WORK',
    ])
    expect(
      interviewScore({
        communication: { score: 5, evidence: '' },
        depth: { score: 5, evidence: '' },
        problemSolving: { score: 5, evidence: '' },
        roleFit: { score: 5, evidence: '' },
      }),
    ).toBe(100)
  })
})

describe('hire webhook signature', () => {
  it('is HMAC-SHA256 over timestamp.body', () => {
    const sig = signWebhook(1765000000, '{"a":1}')
    expect(sig).toMatch(/^[0-9a-f]{64}$/)
    expect(sig).toBe(createHmac('sha256', DEV_ATS_KEY).update('1765000000.{"a":1}').digest('hex'))
  })
})
