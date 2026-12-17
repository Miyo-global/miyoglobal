import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

export const BANNED_PHRASES = [
  'seamless',
  'seamlessly',
  'effortless',
  'unlock the power',
  'unlock your potential',
  'revolutionize',
  'revolutionary',
  'game-changer',
  'game-changing',
  'cutting-edge',
  'next-gen',
  'supercharge',
  'elevate',
  'empower',
  'leverage',
  'delve',
  'harness',
  'journey',
  'magic',
  'magical',
  'AI-powered',
  'powered by AI',
  'smart matching',
  'world-class',
  'best-in-class',
  'robust',
  'Oops',
  'Whoops',
  "Let's get started!",
  'Welcome aboard',
  "in today's fast-paced world",
]

export const BANNED_ICONS = [
  'Sparkles',
  'Sparkle',
  'Bot',
  'BrainCircuit',
  'Brain',
  'Wand',
  'Wand2',
  'WandSparkles',
  'Stars',
  'Rocket',
  'Zap',
  'PartyPopper',
]

// Phase 3 type: Manrope (headings, names, aligned figures) and DM Sans (everything else), both
// self-hosted from @fontsource-variable. Anything else in a font stack is a finding.
const BANNED_FONTS = [
  'Source Serif',
  'Source_Serif',
  'IBM Plex',
  'IBM_Plex',
  'Georgia',
  'Times',
  'Inter',
  'Roboto',
  'Poppins',
  'Montserrat',
  'Space Grotesk',
  'system-ui',
  'Arial',
  'Helvetica',
]
const ALLOWED_FONT_PACKAGES = ['@fontsource-variable/manrope', '@fontsource-variable/dm-sans']

export type Finding = { file: string; line: number; rule: string; text: string }

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function stripComments(src: string): string {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`\\])\/\/[^\n]*/g, (m, p1: string) => p1 + ' '.repeat(m.length - p1.length))
}

export function lintSource(file: string, raw: string): Finding[] {
  const out: Finding[] = []
  const base = path.basename(file)
  const src = /\.(ts|tsx)$/.test(file) ? stripComments(raw) : raw
  const lines = src.split('\n')
  const isCode = /\.(ts|tsx)$/.test(file)

  lines.forEach((line, i) => {
    const at = (rule: string, text: string) =>
      out.push({ file, line: i + 1, rule, text: text.trim().slice(0, 120) })

    if (isCode) {
      const probe = line.replace(/my journey/gi, '')
      for (const p of BANNED_PHRASES) {
        const re = new RegExp(`(^|[^A-Za-z0-9_-])${escapeRe(p)}(?=$|[^A-Za-z0-9_-])`, 'i')
        if (re.test(probe)) at('banned-word', `"${p}": ${line}`)
      }
      if (/\p{Extended_Pictographic}/u.test(line)) at('emoji', line)
      if (/from ['"]lucide-react['"]/.test(line) && base !== 'icons.ts') at('lucide-import', line)
    }
    if (base !== 'VideoScrim.tsx') {
      if (
        /\b(?:bg|text|border|from|to|via|ring|fill|stroke)-(purple|violet|indigo|fuchsia|pink)\b/.test(line)
      )
        at('banned-colour', line)
      if (/bg-gradient-to|bg-linear-to|linear-gradient|radial-gradient/.test(line)) at('gradient', line)
      if (/backdrop-blur|backdrop-filter/.test(line)) at('glass', line)
    }
    for (const f of BANNED_FONTS) {
      if (
        new RegExp(`font-?family[^\\n]*\\b${escapeRe(f)}\\b|fontFamily[^\\n]*\\b${escapeRe(f)}\\b`).test(line)
      )
        at('font', line)
    }
    // Fonts are self-hosted; a Google font import would add a build-time fetch and a third family.
    if (/from\s*['"]next\/font\/google['"]/.test(line)) at('font', line)
    const pkg = line.match(/['"](@fontsource(?:-variable)?\/[\w-]+)/)
    if (pkg && !ALLOWED_FONT_PACKAGES.includes(pkg[1])) at('font', line)
    // No serif or monospaced type in the interface.
    if (/(?:font-?family|fontFamily)[^\n]*(?<![\w-])(?:serif|monospace)\b/.test(line)) at('font', line)
    if (/(?<![\w-])font-(?:serif|mono)(?![\w-])/.test(line)) at('font', line)
    // Colours live in globals.css. Mail clients cannot read it, so email templates keep one palette object.
    const hexOk = base === 'globals.css' || file.includes(path.join('server', 'email'))
    if (!hexOk && /(^|[^&\w])#[0-9a-fA-F]{3,8}\b/.test(line)) at('raw-hex', line)
  })

  if (base === 'icons.ts') {
    for (const icon of BANNED_ICONS) {
      if (new RegExp(`\\b${icon}\\b`).test(src)) out.push({ file, line: 0, rule: 'banned-icon', text: icon })
    }
  }
  return out
}

function walk(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name)
    if (statSync(p).isDirectory()) walk(p, acc)
    else if (/\.(ts|tsx|css)$/.test(name) && !name.endsWith('.test.ts')) acc.push(p)
  }
  return acc
}

function main() {
  const files = [...walk('src'), 'prisma/seed.ts']
  const findings = files.flatMap((f) => lintSource(f, readFileSync(f, 'utf8')))
  if (findings.length) {
    for (const f of findings) console.error(`${f.file}:${f.line} [${f.rule}] ${f.text}`)
    console.error(`design-lint: ${findings.length} problem(s)`)
    process.exit(1)
  }
  console.log(`design-lint: ${files.length} files clean`)
}

if (process.argv[1] && process.argv[1].endsWith('design-lint.ts')) main()
