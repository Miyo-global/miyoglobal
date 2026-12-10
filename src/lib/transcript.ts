export type PromptRange = { key: string; label: string; startSec: number; endSec: number }

export const PITCH_PROMPTS: { key: string; label: string; ask: string }[] = [
  {
    key: 'win',
    label: '1 · A recent win',
    ask: 'Tell us about one thing you shipped or fixed, with a number if you can.',
  },
  { key: 'stack', label: '2 · Your stack', ask: 'What tools and skills do you use every week?' },
  {
    key: 'availability',
    label: '3 · When you can start',
    ask: 'Your notice period, where you want to work, and what kind of team you want.',
  },
]

export const DEMO_TRANSCRIPT =
  'Transcript generated in demo mode. Real transcription runs when an AI provider is configured.'

export function splitSentences(text: string): string[] {
  return (text.match(/[^.!?]+[.!?]+/g) ?? [text]).map((s) => s.trim()).filter(Boolean)
}

/** PRD_02 §7.3 ranking: has a number +2, 8..22 words +1, starts with "I " +1. Stable on ties. */
export function rankPullQuotes(transcript: string): string[] {
  return splitSentences(transcript)
    .map((s, i) => {
      const words = s.split(/\s+/).length
      const score = (/\d/.test(s) ? 2 : 0) + (words >= 8 && words <= 22 ? 1 : 0) + (/^I\s/.test(s) ? 1 : 0)
      return { s, score, i }
    })
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((x) => x.s)
}

const ts = (sec: number) => {
  const m = Math.floor(sec / 60)
  const s = sec - m * 60
  return `00:${String(m).padStart(2, '0')}:${s.toFixed(3).padStart(6, '0')}`
}

/** Even timing of sentences inside each prompt range. `segments` holds one transcript chunk per prompt. */
export function buildVtt(segments: string[], prompts: PromptRange[]): string {
  const out = ['WEBVTT', '']
  segments.forEach((seg, pi) => {
    const p = prompts[pi]
    if (!p) return
    const sents = splitSentences(seg)
    const span = (p.endSec - p.startSec) / Math.max(1, sents.length)
    sents.forEach((s, i) => {
      out.push(`${ts(p.startSec + i * span)} --> ${ts(p.startSec + (i + 1) * span)}`, s, '')
    })
  })
  return out.join('\n')
}

/** Normalised edit distance ratio, used to cap transcript edits at 10%. */
export function changeRatio(a: string, b: string): number {
  if (a === b) return 0
  const n = a.length
  const m = b.length
  if (!n || !m) return 1
  let prev = Array.from({ length: m + 1 }, (_, j) => j)
  for (let i = 1; i <= n; i++) {
    const cur = [i]
    for (let j = 1; j <= m; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[m] / Math.max(n, m)
}

const PROFANITY = ['fuck', 'shit', 'bastard', 'bitch', 'asshole', 'chutiya', 'madarchod', 'bhenchod']
export function containsProfanity(text: string): boolean {
  const t = text.toLowerCase()
  return PROFANITY.some((w) => new RegExp(`\\b${w}`).test(t))
}
