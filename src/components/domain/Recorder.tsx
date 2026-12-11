'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, Upload } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { Banner } from '@/components/ui/Misc'
import { cn } from '@/lib/cn'

export type RecorderPrompt = { key: string; label: string; ask: string; maxSec: number }
type Phase = 'permission-needed' | 'permission-denied' | 'ready' | 'recording' | 'review-take' | 'unsupported'

function pickMime() {
  if (typeof MediaRecorder === 'undefined') return null
  for (const m of ['video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']) {
    if (MediaRecorder.isTypeSupported(m)) return m
  }
  return ''
}

export const fmtClock = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, '0')}`

export function Recorder({
  prompts,
  onComplete,
  onUpload,
  maxUploadSec = 60,
  uploadLabel = 'Upload a video instead',
  onStart,
  onRetake,
  compact,
  canRetake = true,
}: {
  prompts: RecorderPrompt[]
  onComplete: (takes: Blob[], mime: string) => void
  onUpload?: (file: File, durationSec: number) => void
  maxUploadSec?: number
  uploadLabel?: string
  onStart?: () => void
  onRetake?: (promptIndex: number) => void
  compact?: boolean
  canRetake?: boolean
}) {
  const [phase, setPhase] = useState<Phase>('permission-needed')
  const [idx, setIdx] = useState(0)
  const [left, setLeft] = useState(prompts[0]?.maxSec ?? 20)
  const [takes, setTakes] = useState<Blob[]>([])
  const [current, setCurrent] = useState<Blob | null>(null)
  const [currentUrl, setCurrentUrl] = useState<string | null>(null)
  const [warn, setWarn] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recRef = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const liveRef = useRef<HTMLVideoElement>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  const mime = useRef<string>('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (pickMime() === null) setPhase('unsupported')
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop())
      if (timer.current) clearInterval(timer.current)
    }
  }, [])

  useEffect(() => {
    if (liveRef.current && streamRef.current && (phase === 'ready' || phase === 'recording')) {
      liveRef.current.srcObject = streamRef.current
      void liveRef.current.play().catch(() => {})
    }
  }, [phase])

  useEffect(() => {
    if (!current) {
      setCurrentUrl(null)
      return
    }
    const u = URL.createObjectURL(current)
    setCurrentUrl(u)
    // Revoke after the video element has moved to the new URL, so it never fetches a revoked one.
    return () => void setTimeout(() => URL.revokeObjectURL(u), 1000)
  }, [current])

  const allow = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: 540, height: 960 }, audio: true })
      streamRef.current = s
      if (!s.getAudioTracks().length)
        setWarn("We can see you but can't hear you. Allow the microphone and try again.")
      mime.current = pickMime() ?? ''
      setPhase('ready')
    } catch (e) {
      const name = e instanceof DOMException ? e.name : ''
      if (name === 'NotFoundError' && !navigator.mediaDevices) setPhase('unsupported')
      else setPhase('permission-denied')
    }
  }

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current)
    timer.current = null
    if (recRef.current && recRef.current.state !== 'inactive') recRef.current.stop()
  }, [])

  const start = () => {
    const s = streamRef.current
    if (!s) return
    chunks.current = []
    const rec = mime.current ? new MediaRecorder(s, { mimeType: mime.current }) : new MediaRecorder(s)
    recRef.current = rec
    rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data)
    rec.onstop = () => {
      const blob = new Blob(chunks.current, { type: rec.mimeType || 'video/webm' })
      setCurrent(blob)
      setPhase('review-take')
    }
    rec.start(250)
    onStart?.()
    setPhase('recording')
    const max = prompts[idx].maxSec
    setLeft(max)
    const began = Date.now()
    timer.current = setInterval(() => {
      const remain = max - (Date.now() - began) / 1000
      setLeft(Math.max(0, remain))
      if (remain <= 0) stop()
    }, 200)
  }

  const useTake = () => {
    if (!current) return
    const next = [...takes]
    next[idx] = current
    setTakes(next)
    setCurrent(null)
    if (idx + 1 < prompts.length) {
      setIdx(idx + 1)
      setLeft(prompts[idx + 1].maxSec)
      setPhase('ready')
    } else {
      streamRef.current?.getTracks().forEach((t) => t.stop())
      onComplete(next, recRef.current?.mimeType || mime.current || 'video/webm')
    }
  }

  const retake = () => {
    setCurrent(null)
    onRetake?.(idx)
    setPhase('ready')
  }

  const pickFile = (f: File | undefined) => {
    setUploadError(null)
    if (!f || !onUpload) return
    if (!/^video\/(mp4|quicktime|webm)$/.test(f.type) && !/\.(mp4|mov|webm)$/i.test(f.name)) {
      setUploadError('Upload an MP4, MOV or WebM video.')
      return
    }
    if (f.size > 100 * 1024 * 1024) {
      setUploadError(`This video is ${Math.round(f.size / 1024 / 1024)} MB. Pitches can be up to 100 MB.`)
      return
    }
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.onloadedmetadata = () => {
      const d = v.duration
      URL.revokeObjectURL(v.src)
      if (Number.isFinite(d) && d > maxUploadSec + 0.5) {
        setUploadError(`This video is ${fmtClock(d)}. Pitches can be up to ${maxUploadSec} seconds.`)
        return
      }
      onUpload(f, Number.isFinite(d) ? d : 0)
    }
    v.onerror = () => onUpload(f, 0)
    v.src = URL.createObjectURL(f)
  }

  const p = prompts[idx]
  const uploadBlock = onUpload && (
    <div>
      <input
        ref={fileRef}
        type="file"
        accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
        className="sr-only"
        aria-hidden
        tabIndex={-1}
        data-testid="pitch-upload-input"
        onChange={(e) => pickFile(e.target.files?.[0])}
      />
      <Button variant="ghost" onClick={() => fileRef.current?.click()}>
        <Upload size={18} strokeWidth={1.5} /> {uploadLabel}
      </Button>
      {uploadError && (
        <p role="alert" className="mt-2 text-body-sm text-danger">
          {uploadError}
        </p>
      )}
    </div>
  )

  return (
    <div className="space-y-4">
      {prompts.length > 1 && (
        <ol className="grid grid-cols-3 gap-2" aria-label="Prompts">
          {prompts.map((x, i) => (
            <li
              key={x.key}
              aria-current={i === idx ? 'step' : undefined}
              className={cn(
                'rounded border px-2 py-2 text-label-md',
                i === idx
                  ? 'border-primary bg-primary text-on-primary'
                  : i < idx
                    ? 'border-outline bg-surface-container text-on-surface'
                    : 'border-outline bg-surface-card text-text-secondary',
              )}
            >
              {x.label}
            </li>
          ))}
        </ol>
      )}

      {phase !== 'permission-denied' && phase !== 'unsupported' && (
        <div className="rounded-md border border-outline bg-surface-card p-4">
          <p className="text-label-sm tracking-wider uppercase text-text-secondary">{p.label}</p>
          <p className="mt-1 text-body-lg text-on-surface">{p.ask}</p>
        </div>
      )}

      {phase === 'permission-needed' && (
        <div className="space-y-3">
          <p className="text-body-md text-on-surface">
            We need your camera and microphone to record. Nothing is sent until you choose to submit.
          </p>
          <Button variant="primary" size="lg" full onClick={allow}>
            <Camera size={20} strokeWidth={1.5} /> Allow camera
          </Button>
          {uploadBlock}
        </div>
      )}

      {phase === 'permission-denied' && (
        <div className="space-y-3">
          <Banner tone="warning" title="Camera access is blocked">
            Click the camera icon in your browser&apos;s address bar, choose Allow for camera and microphone,
            then reload this page. On a phone, open your browser settings, find this site and allow the
            camera.
          </Banner>
          <Button variant="secondary" onClick={allow}>
            Try again
          </Button>
          {uploadBlock}
        </div>
      )}

      {phase === 'unsupported' && (
        <div className="space-y-3">
          <Banner tone="info">
            This browser can&apos;t record video. Upload a video recorded on your phone instead.
          </Banner>
          {uploadBlock}
        </div>
      )}

      {warn && <Banner tone="warning">{warn}</Banner>}

      {(phase === 'ready' || phase === 'recording') && (
        <div className="space-y-3">
          <div
            className={cn(
              'relative mx-auto overflow-hidden rounded-xl bg-deep-navy',
              compact ? 'aspect-video max-w-md' : 'aspect-[9/16] max-h-[56vh]',
            )}
          >
            <video
              ref={liveRef}
              muted
              playsInline
              className="h-full w-full -scale-x-100 object-cover"
              aria-label="Camera preview"
            />
            {phase === 'recording' && (
              <span className="absolute left-3 top-3 inline-flex items-center gap-2 rounded-full bg-navy-950/70 px-3 py-1 text-body-sm text-on-primary">
                <span className="h-2.5 w-2.5 rounded-full bg-danger" aria-hidden />
                Recording
              </span>
            )}
            <span
              className="absolute right-3 top-3 rounded-full bg-navy-950/70 px-3 py-1 font-mono text-body-md text-on-primary"
              aria-label="Time left"
            >
              {fmtClock(phase === 'recording' ? Math.ceil(left) : p.maxSec)}
            </span>
            {phase === 'recording' && (
              <div className="absolute inset-x-0 bottom-0 h-1 bg-navy-950/40">
                <div className="h-1 bg-brand-gold" style={{ width: `${100 - (left / p.maxSec) * 100}%` }} />
              </div>
            )}
          </div>
          {phase === 'ready' ? (
            <Button variant="primary" size="lg" full onClick={start}>
              Start
            </Button>
          ) : (
            <Button variant="primary" size="lg" full onClick={stop}>
              Stop
            </Button>
          )}
          {phase === 'ready' && idx === 0 && uploadBlock}
        </div>
      )}

      {phase === 'review-take' && currentUrl && (
        <div className="space-y-3">
          <video
            src={currentUrl}
            controls
            playsInline
            className={cn(
              'mx-auto rounded-xl bg-deep-navy',
              compact ? 'aspect-video w-full max-w-md' : 'aspect-[9/16] max-h-[56vh]',
            )}
            aria-label="Your take"
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            {canRetake && (
              <Button variant="secondary" size="lg" full onClick={retake}>
                Retake this prompt
              </Button>
            )}
            <Button variant="primary" size="lg" full onClick={useTake}>
              Use this take
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
