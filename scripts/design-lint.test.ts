import { describe, expect, it } from 'vitest'
import { lintSource } from './design-lint'

const rules = (file: string, src: string) => lintSource(file, src).map((f) => f.rule)

describe('design-lint', () => {
  it('flags banned words but allows "My journey" and plain "unlock"', () => {
    expect(rules('a.tsx', '<p>A seamless flow</p>')).toContain('banned-word')
    expect(rules('a.tsx', '<h3>My journey</h3>')).toEqual([])
    expect(rules('a.tsx', '<p>1 unlock left</p>')).toEqual([])
    expect(rules('a.tsx', 'const x = p.myJourney')).toEqual([])
  })
  it('flags emoji, gradients, banned colours, raw hex and stray lucide imports', () => {
    expect(rules('a.tsx', "const s = 'Done \u{1F389}'")).toContain('emoji')
    expect(rules('a.tsx', '<div className="bg-gradient-to-r" />')).toContain('gradient')
    expect(rules('VideoScrim.tsx', '<div className="bg-gradient-to-t" />')).toEqual([])
    expect(rules('a.tsx', '<div className="text-purple-500" />')).toContain('banned-colour')
    expect(rules('a.tsx', "const c = '#0b192f'")).toContain('raw-hex')
    expect(rules('a.tsx', "const s = 'Kesari #1'")).toEqual([])
    expect(rules('src/server/email/templates.ts', "const ink = '#111e30'")).toEqual([])
    expect(rules('a.tsx', "import { X } from 'lucide-react'")).toContain('lucide-import')
    expect(rules('icons.ts', "export { Sparkles } from 'lucide-react'")).toContain('banned-icon')
  })
  it('flags other fonts', () => {
    expect(rules('a.tsx', "import { Inter } from 'next/font/google'")).toContain('font')
    expect(rules('a.css', 'font-family: Inter, sans-serif;')).toContain('font')
  })
  it('allows only Manrope and DM Sans, self-hosted', () => {
    expect(rules('layout.tsx', "import '@fontsource-variable/manrope/wght.css'")).toEqual([])
    expect(rules('layout.tsx', "import '@fontsource-variable/dm-sans/wght.css'")).toEqual([])
    expect(rules('a.css', "font-family: 'DM Sans Variable', ui-sans-serif, sans-serif;")).toEqual([])
    expect(rules('layout.tsx', "import { Manrope } from 'next/font/google'")).toContain('font')
    expect(rules('layout.tsx', "import { Source_Serif_4 } from 'next/font/google'")).toContain('font')
    expect(rules('layout.tsx', "import '@fontsource/source-serif-4'")).toContain('font')
    expect(rules('a.css', 'font-family: var(--font-sans), serif;')).toContain('font')
    expect(rules('a.css', "font-family: 'IBM Plex Mono', monospace;")).toContain('font')
    expect(rules('a.tsx', '<h1 className="font-serif text-h1">')).toContain('font')
    expect(rules('a.tsx', '<span className="font-mono">REF-1</span>')).toContain('font')
    expect(rules('a.tsx', '<span className="font-heading tabular">12</span>')).toEqual([])
  })
})
