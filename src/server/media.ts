import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { promisify } from 'node:util'
import ffmpegStatic from 'ffmpeg-static'

const run = promisify(execFile)

function ffmpegPath() {
  const p = ffmpegStatic as unknown as string | null
  if (p && existsSync(p)) return p
  return 'ffmpeg'
}

async function probe(file: string) {
  try {
    await run(ffmpegPath(), ['-hide_banner', '-i', file], { maxBuffer: 1 << 22 })
    return { duration: 0, hasAudio: false }
  } catch (e) {
    const err = String((e as { stderr?: string }).stderr ?? '')
    const m = err.match(/Duration: (\d+):(\d+):([\d.]+)/)
    const duration = m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0
    return { duration, hasAudio: /Stream #.*Audio:/.test(err) }
  }
}

async function normalise(input: string, output: string) {
  const info = await probe(input)
  const args = ['-y', '-loglevel', 'error', '-i', input]
  if (!info.hasAudio) args.push('-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo')
  args.push(
    '-vf',
    'scale=540:960:force_original_aspect_ratio=decrease,pad=540:960:(ow-iw)/2:(oh-ih)/2:color=0x060f1d,fps=24',
    '-map',
    '0:v:0',
    '-map',
    info.hasAudio ? '0:a:0' : '1:a:0',
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-ar',
    '44100',
    '-ac',
    '2',
    '-shortest',
    output,
  )
  await run(ffmpegPath(), args, { maxBuffer: 1 << 24 })
  const out = await probe(output)
  return { duration: out.duration, hasAudio: info.hasAudio }
}

export type Processed = {
  video: Buffer
  poster: Buffer | null
  durations: number[]
  total: number
  hasAudio: boolean
}

export async function processVideo(inputs: { data: Buffer; ext: string }[]): Promise<Processed> {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'miyo-'))
  try {
    const durations: number[] = []
    let hasAudio = false
    const parts: string[] = []
    for (const [i, inp] of inputs.entries()) {
      const src = path.join(dir, `in${i}.${inp.ext}`)
      await writeFile(src, inp.data)
      const out = path.join(dir, `n${i}.mp4`)
      const r = await normalise(src, out)
      durations.push(r.duration)
      hasAudio = hasAudio || r.hasAudio
      parts.push(out)
    }
    const final = path.join(dir, 'final.mp4')
    if (parts.length === 1) {
      await run(ffmpegPath(), [
        '-y',
        '-loglevel',
        'error',
        '-i',
        parts[0],
        '-c',
        'copy',
        '-movflags',
        '+faststart',
        final,
      ])
    } else {
      const list = path.join(dir, 'list.txt')
      await writeFile(list, parts.map((p) => `file '${p}'`).join('\n'))
      await run(ffmpegPath(), [
        '-y',
        '-loglevel',
        'error',
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        list,
        '-c',
        'copy',
        '-movflags',
        '+faststart',
        final,
      ])
    }
    const posterPath = path.join(dir, 'poster.jpg')
    let poster: Buffer | null = null
    try {
      const total = durations.reduce((a, b) => a + b, 0)
      await run(ffmpegPath(), [
        '-y',
        '-loglevel',
        'error',
        '-ss',
        total > 1.5 ? '1' : '0',
        '-i',
        final,
        '-frames:v',
        '1',
        '-q:v',
        '3',
        posterPath,
      ])
      poster = await readFile(posterPath)
    } catch {
      poster = null
    }
    return {
      video: await readFile(final),
      poster,
      durations,
      total: durations.reduce((a, b) => a + b, 0),
      hasAudio,
    }
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

export async function makeTestVideo(seconds: number): Promise<Buffer> {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'miyo-'))
  try {
    const out = path.join(dir, 'v.mp4')
    await run(ffmpegPath(), [
      '-y',
      '-loglevel',
      'error',
      '-f',
      'lavfi',
      '-i',
      `color=c=0x0b192f:s=320x568:r=12:d=${seconds}`,
      '-f',
      'lavfi',
      '-i',
      'sine=frequency=440',
      '-t',
      String(seconds),
      '-c:v',
      'libx264',
      '-preset',
      'ultrafast',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      out,
    ])
    return await readFile(out)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
