import { execFile } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { promisify } from 'node:util'
import ffmpegStatic from 'ffmpeg-static'
import { CANDIDATES } from '../src/server/seed/people'
import { portraitFor } from '../src/lib/sample-people'
import { buildVtt, PITCH_PROMPTS, type PromptRange } from '../src/lib/transcript'

const run = promisify(execFile)
const OUT = path.join(process.cwd(), 'public', 'seed-media')
const TMP = path.join(OUT, '.tmp')
const SANS = path.join(
  process.cwd(),
  'node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-500-normal.woff',
)
const BG = '0x060f1d'
const GOLD500 = '0xe0b458'

export function durationFor(i: number) {
  return 54 + (i % 7)
}

export function promptsFor(duration: number): PromptRange[] {
  return PITCH_PROMPTS.map((p, i) => ({
    key: p.key,
    label: p.label,
    startSec: i * 20,
    endSec: i === 2 ? duration : (i + 1) * 20,
  }))
}

const esc = (p: string) => p.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'")

async function render(ffmpeg: string, i: number, withText: boolean) {
  const c = CANDIDATES[i]
  const portrait = path.join(process.cwd(), 'public', portraitFor(c.seedKey)!)
  const dur = durationFor(i)
  const prompts = promptsFor(dur)
  const base = path.join(OUT, c.seedKey)
  writeFileSync(`${base}.vtt`, buildVtt(c.transcript, prompts))

  const filters: string[] = []
  const tf = (name: string, text: string) => {
    const f = path.join(TMP, `${c.seedKey}-${name}.txt`)
    writeFileSync(f, text)
    return esc(f)
  }
  if (withText)
    prompts.forEach((p, pi) => {
      filters.push(
        `drawtext=fontfile='${esc(SANS)}':textfile='${tf(`p${pi}`, p.label)}':fontsize=22:fontcolor=white:box=1:boxcolor=${BG}@0.82:boxborderw=10:x=24:y=26:enable='between(t,${p.startSec},${p.endSec})'`,
      )
    })
  filters.push(`drawbox=x=0:y=ih-6:w=iw*t/${dur}:h=6:color=${GOLD500}:t=fill`, 'format=yuv420p')

  await run(
    ffmpeg,
    [
      '-y',
      '-loglevel',
      'error',
      '-loop',
      '1',
      '-framerate',
      '12',
      '-i',
      portrait,
      '-filter_complex',
      `[0:v]scale=540:540,${filters.join(',')}[v]`,
      '-map',
      '[v]',
      '-an',
      '-t',
      String(dur),
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-pix_fmt',
      'yuv420p',
      '-crf',
      '26',
      '-tune',
      'stillimage',
      '-movflags',
      '+faststart',
      `${base}.mp4`,
    ],
    { maxBuffer: 1 << 24 },
  )
  copyFileSync(portrait, `${base}.jpg`)
}

function placeholder(i: number) {
  const c = CANDIDATES[i]
  const base = path.join(OUT, c.seedKey)
  writeFileSync(`${base}.vtt`, buildVtt(c.transcript, promptsFor(durationFor(i))))
  writeFileSync(`${base}.placeholder`, 'Sample video not generated on this machine.')
  copyFileSync(path.join(process.cwd(), 'public', portraitFor(c.seedKey)!), `${base}.jpg`)
}

async function main() {
  mkdirSync(TMP, { recursive: true })
  const ffmpeg = ffmpegStatic as unknown as string | null
  const usable = ffmpeg && existsSync(ffmpeg) ? ffmpeg : null
  const withText = !!usable && (await run(usable, ['-hide_banner', '-filters'])).stdout.includes(' drawtext ')
  let failed = 0
  const queue = CANDIDATES.map((_, i) => i)
  const worker = async () => {
    while (queue.length) {
      const i = queue.shift()!
      try {
        if (!usable) throw new Error('ffmpeg-static binary missing')
        await render(usable, i, withText)
        process.stdout.write('.')
      } catch (e) {
        failed++
        const stderr = String((e as { stderr?: string }).stderr ?? '')
          .trim()
          .split('\n')
          .slice(-2)
          .join(' ')
        console.warn(
          `\n${CANDIDATES[i].seedKey}: ${stderr || (e instanceof Error ? e.message.split('\n')[0] : e)}`,
        )
        placeholder(i)
      }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()])
  console.log(
    `\nSample media: ${CANDIDATES.length - failed} rendered, ${failed} placeholders, in public/seed-media`,
  )
}

if (process.argv[1]?.endsWith('make-sample-videos.ts')) main()
