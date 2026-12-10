import { DEMO_TRANSCRIPT, rankPullQuotes } from '@/lib/transcript'
import { hash, pick } from '../select'

export type RubricKey = 'communication' | 'depth' | 'problemSolving' | 'roleFit'
export type InterviewRubric = Record<RubricKey, { score: number; evidence: string }>
export const RUBRIC_LABEL: Record<RubricKey, string> = {
  communication: 'Communication',
  depth: 'Depth of experience',
  problemSolving: 'Problem solving',
  roleFit: 'Role fit',
}
export const RUBRIC_WEIGHTS: Record<RubricKey, number> = {
  communication: 0.25,
  depth: 0.3,
  problemSolving: 0.3,
  roleFit: 0.15,
}
const RUBRIC_KEYWORDS: Record<RubricKey, string[]> = {
  communication: ['because', 'so that', 'first', 'then', 'team', 'explained', 'we', 'result'],
  depth: ['years', 'built', 'led', 'owned', 'production', 'scale', 'designed', 'migrated'],
  problemSolving: ['measured', 'debug', 'fixed', 'root cause', 'trade-off', 'tested', 'reduced', 'improved'],
  roleFit: ['role', 'team', 'customers', 'users', 'ship', 'deliver', 'stakeholders', 'learn'],
}

export interface Ai {
  name: string
  generateInterviewQuestions(input: {
    roleFamily: string
    title: string
    skills: string[]
    bank: string[]
  }): Promise<string[]>
  generateFollowUp(question: string, answerTranscript: string): Promise<string>
  scoreInterview(answers: string[]): Promise<InterviewRubric>
  scoreShortTask(
    prompt: string,
    answer: string,
    keywords: string[],
  ): Promise<{ score: number; feedback: string }>
  transcribe(videoKey: string | null, fallback?: string | null): Promise<string>
  summarisePitch(transcript: string): Promise<string[]>
}

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean)
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))
const STOP = new Set([
  'I',
  'We',
  'The',
  'A',
  'An',
  'My',
  'Our',
  'In',
  'On',
  'At',
  'It',
  'This',
  'That',
  'And',
  'But',
  'So',
  'When',
  'Then',
  'After',
  'Before',
  'For',
  'With',
  'If',
  'As',
  'Yes',
  'No',
])

const mock: Ai = {
  name: 'mock',
  async generateInterviewQuestions({ title, roleFamily, bank }) {
    // Deterministic: pick 4 of the family's 6 questions, ordered by a hash of the title.
    return [...bank]
      .map((q, i) => ({ q, k: hash(`${roleFamily}|${title}|${i}`) }))
      .sort((a, b) => a.k - b.k)
      .slice(0, 4)
      .map((x) => x.q)
  },
  async generateFollowUp(_question, transcript) {
    const tokens = transcript.split(/\s+/)
    let noun: string | null = null
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i].replace(/[^A-Za-z0-9.+#-]/g, '').replace(/\.$/, '')
      const prevEndsSentence = i === 0 || /[.!?]$/.test(tokens[i - 1])
      if (/^[A-Z][A-Za-z0-9.+#-]+$/.test(t) && !STOP.has(t) && !prevEndsSentence) {
        noun = t
        break
      }
    }
    return `You mentioned ${noun ?? 'that project'}. What would you do differently if you did it again?`
  },
  async scoreInterview(answers) {
    const text = answers.join(' ')
    const lower = text.toLowerCase()
    const avgWords = answers.length ? answers.reduce((s, a) => s + words(a).length, 0) / answers.length : 0
    const sentences = answers.flatMap((a) => a.match(/[^.!?]+[.!?]*/g) ?? []).map((s) => s.trim())
    const out = {} as InterviewRubric
    for (const c of Object.keys(RUBRIC_WEIGHTS) as RubricKey[]) {
      const hits = RUBRIC_KEYWORDS[c].filter((k) => lower.includes(k)).length
      const base = 2 + Math.min(2, avgWords / 60) + hits / 3
      const score = clamp(Math.round(base + ((hash(text + c) % 3) - 1)), 1, 5)
      const best =
        sentences
          .map((s) => ({
            s,
            h: RUBRIC_KEYWORDS[c].filter((k) => s.toLowerCase().includes(k)).length,
            w: words(s).length,
          }))
          .filter((x) => x.w > 0)
          .sort((a, b) => b.h - a.h || b.w - a.w)[0]?.s ?? ''
      const evidence = words(best).slice(0, 25).join(' ')
      out[c] = { score, evidence: evidence || 'No answer recorded for this point.' }
    }
    return out
  },
  async scoreShortTask(_prompt, answer, keywords) {
    if (!answer.trim()) return { score: 0, feedback: 'No answer submitted.' }
    const lower = answer.toLowerCase()
    const covered = keywords.filter((k) => lower.includes(k.toLowerCase()))
    const missing = keywords.filter((k) => !lower.includes(k.toLowerCase()))
    const coverage = keywords.length ? covered.length / keywords.length : 0.5
    const lengthFactor = clamp(words(answer).length / 80, 0.3, 1)
    const jitter = (hash(_prompt + answer) % 11) - 5
    const score = clamp(Math.round(coverage * 70 + lengthFactor * 30 + jitter), 0, 100)
    const list = (xs: string[]) => (xs.length ? xs.join(', ') : 'nothing')
    return { score, feedback: `Covered ${list(covered)}. Missing ${list(missing)}.` }
  },
  async transcribe(_videoKey, fallback) {
    return fallback && fallback.trim() ? fallback : DEMO_TRANSCRIPT
  },
  async summarisePitch(transcript) {
    return rankPullQuotes(transcript).slice(0, 5)
  },
}

export const ai: Ai = pick('ai', 'AI_PROVIDER', mock, {
  openai: { keyVar: 'OPENAI_API_KEY' },
  anthropic: { keyVar: 'ANTHROPIC_API_KEY' },
})

export function interviewScore(r: InterviewRubric): number {
  const w =
    r.communication.score * 0.25 + r.depth.score * 0.3 + r.problemSolving.score * 0.3 + r.roleFit.score * 0.15
  return Math.round(((w - 1) / 4) * 100)
}

export function verdictFor(score: number): 'STRONG' | 'SOLID' | 'MIXED' | 'NEEDS_WORK' {
  if (score >= 85) return 'STRONG'
  if (score >= 70) return 'SOLID'
  if (score >= 50) return 'MIXED'
  return 'NEEDS_WORK'
}
