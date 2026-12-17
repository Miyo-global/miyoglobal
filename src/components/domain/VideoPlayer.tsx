'use client'

import { useEffect, useRef, useState } from 'react'
import { Captions, Maximize, Pause, Play, RefreshCw, Volume2, VolumeX } from '@/components/icons'
import { Spinner } from '@/components/ui/Button'
import { cn } from '@/lib/cn'

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export type PlayerHandle = { toggle: () => void; seek: (t: number) => void }

export function VideoPlayer({
  src,
  poster,
  captionsVtt,
  watermark,
  durationSec,
  autoPlayMuted,
  className,
  aspect = 'aspect-[9/16]',
  onReady,
  transcriptFallback,
  forceState,
  hasAudio = true,
  sample = false,
  onRetry,
  compact = false,
  cover = false,
  overlay,
}: {
  src: string | null
  poster?: string | null
  captionsVtt?: string
  watermark?: string
  durationSec?: number
  autoPlayMuted?: boolean
  className?: string
  aspect?: string
  onReady?: (h: PlayerHandle) => void
  transcriptFallback?: string
  forceState?: 'error' | 'loading'
  hasAudio?: boolean
  sample?: boolean
  /** Called by Try again, so the page can fetch a fresh link when the old one has run out. */
  onRetry?: () => void
  /** For narrow cards: leaves out playback speed so the seek bar stays usable. */
  compact?: boolean
  /** Fills the tile edge to edge (portrait tiles in the deck) instead of letterboxing. */
  cover?: boolean
  /** Decorative caption over the bottom of the frame, above the controls (for example name and title).
   *  Shown from the md breakpoint up, where the tile is tall enough not to cover the face. */
  overlay?: React.ReactNode
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(forceState === 'loading')
  const [error, setError] = useState(forceState === 'error')
  const [t, setT] = useState(0)
  const [dur, setDur] = useState(durationSec ?? 0)
  const [muted, setMuted] = useState(!!autoPlayMuted)
  const [captions, setCaptions] = useState(true)
  const [rate, setRate] = useState(1)
  const [vttUrl, setVttUrl] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!captionsVtt) return
    const url = URL.createObjectURL(new Blob([captionsVtt], { type: 'text/vtt' }))
    setVttUrl(url)
    return () => void setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, [captionsVtt])

  useEffect(() => {
    const v = ref.current
    if (!v) return
    for (const tr of Array.from(v.textTracks)) tr.mode = captions ? 'showing' : 'hidden'
  }, [captions, vttUrl])

  // A fresh link replaces one that expired.
  useEffect(() => {
    if (!forceState) setError(false)
  }, [src, forceState])

  useEffect(() => {
    if (ref.current) ref.current.playbackRate = rate
  }, [rate])

  useEffect(() => {
    onReady?.({
      toggle: () => {
        const v = ref.current
        if (!v) return
        if (v.paused) void v.play().catch(() => {})
        else v.pause()
      },
      seek: (s) => {
        if (ref.current) {
          ref.current.currentTime = s
          void ref.current.play().catch(() => {})
        }
      },
    })
  }, [onReady])

  if (!src && !forceState) {
    return (
      <div
        className={cn(
          'relative flex flex-col items-center justify-center gap-3 overflow-hidden rounded-xl bg-deep-navy p-6 text-center',
          aspect,
          className,
        )}
      >
        {poster && (
          // eslint-disable-next-line @next/next/no-img-element -- short-lived signed link
          <img
            src={poster}
            alt=""
            draggable={false}
            className="absolute inset-0 size-full object-cover opacity-25"
          />
        )}
        <p className="relative text-body-sm text-outline-strong">
          The video is not available. Read the pitch instead.
        </p>
        {transcriptFallback && (
          <p className="relative max-h-[60%] overflow-y-auto text-body-md text-on-primary">
            {transcriptFallback}
          </p>
        )}
      </div>
    )
  }

  return (
    <div
      className={cn('group relative overflow-hidden rounded-xl bg-deep-navy', aspect, className)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <video
        key={attempt}
        ref={ref}
        src={src ?? undefined}
        poster={poster ?? undefined}
        className={cn('h-full w-full', cover ? 'object-cover object-[50%_30%]' : 'object-contain')}
        playsInline
        preload={poster ? 'none' : 'metadata'}
        muted={muted}
        autoPlay={autoPlayMuted}
        controlsList="nodownload noplaybackrate"
        disablePictureInPicture
        crossOrigin="anonymous"
        onLoadedMetadata={(e) => {
          setDur(e.currentTarget.duration || durationSec || 0)
          setLoading(false)
        }}
        onWaiting={() => setLoading(true)}
        onPlaying={() => {
          setLoading(false)
          setPlaying(true)
        }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
        onError={() => {
          setError(true)
          setLoading(false)
        }}
        onClick={() => {
          const v = ref.current
          if (v) (v.paused ? v.play() : (v.pause(), Promise.resolve())).catch(() => {})
        }}
      >
        {vttUrl && <track kind="captions" srcLang="en" label="English" src={vttUrl} default />}
      </video>
      {watermark && (
        <span className="pointer-events-none absolute left-3 top-[15%] text-wm text-white/70">
          {watermark}
        </span>
      )}
      {sample && !hasAudio && (
        <span className="pointer-events-none absolute right-3 top-3 rounded-sm bg-deep-navy/80 px-sm py-xs text-label-sm text-on-primary">
          Sample pitch · no audio
        </span>
      )}
      {overlay && (
        <div className="pointer-events-none absolute inset-x-0 bottom-11 bg-deep-navy/55 max-md:hidden px-lg pb-md pt-sm text-on-primary">
          {overlay}
        </div>
      )}
      {loading && !error && (
        <span className="absolute inset-0 flex items-center justify-center text-on-primary">
          <Spinner className="h-6 w-6" />
        </span>
      )}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-deep-navy p-6 text-center">
          <p className="text-body-sm text-on-primary">This pitch could not load.</p>
          {transcriptFallback && (
            <p className="max-h-[50%] overflow-y-auto text-body-sm text-on-primary">{transcriptFallback}</p>
          )}
          <button
            className="inline-flex h-10 items-center gap-2 rounded bg-surface-card px-4 text-body-sm font-medium text-primary"
            onClick={() => {
              setError(false)
              setLoading(true)
              setAttempt((a) => a + 1)
              onRetry?.()
            }}
          >
            <RefreshCw size={16} strokeWidth={1.5} /> Try again
          </button>
        </div>
      )}
      <div
        data-no-swipe
        className="on-navy absolute inset-x-0 bottom-0 flex items-center gap-1 bg-deep-navy/70 px-2 text-on-primary"
      >
        <button
          aria-label={playing ? 'Pause' : 'Play'}
          className="flex h-11 w-11 items-center justify-center rounded hover:bg-white/10"
          onClick={() => {
            const v = ref.current
            if (!v) return
            if (v.paused) void v.play().catch(() => {})
            else v.pause()
          }}
        >
          {playing ? <Pause size={20} strokeWidth={1.5} /> : <Play size={20} strokeWidth={1.5} />}
        </button>
        <input
          aria-label="Seek"
          type="range"
          min={0}
          max={Math.max(1, dur)}
          step={0.1}
          value={t}
          onChange={(e) => {
            if (ref.current) ref.current.currentTime = Number(e.target.value)
          }}
          className="h-1 min-w-0 flex-1 cursor-pointer accent-gold-500"
          style={{ accentColor: 'rgb(var(--gold-500))' }}
        />
        <span className="whitespace-nowrap px-1 text-center text-mono-sm tabular">
          {fmt(t)} / {fmt(dur)}
        </span>
        {hasAudio && (
          <button
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="flex h-11 w-9 items-center justify-center rounded hover:bg-white/10"
            onClick={() => setMuted((m) => !m)}
          >
            {muted ? <VolumeX size={18} strokeWidth={1.5} /> : <Volume2 size={18} strokeWidth={1.5} />}
          </button>
        )}
        <button
          aria-label={captions ? 'Turn captions off' : 'Turn captions on'}
          aria-pressed={captions}
          className={cn(
            'flex h-11 w-9 items-center justify-center rounded hover:bg-white/10',
            !captions && 'opacity-60',
          )}
          onClick={() => setCaptions((c) => !c)}
        >
          <Captions size={18} strokeWidth={1.5} />
        </button>
        {!compact && (
          <button
            aria-label={`Playback speed ${rate}×`}
            className="h-11 w-11 rounded text-mono-sm hover:bg-white/10"
            onClick={() => setRate((r) => (r === 1 ? 1.25 : r === 1.25 ? 1.5 : 1))}
          >
            {rate}×
          </button>
        )}
        <button
          aria-label="Full screen"
          className="hidden h-11 w-9 items-center justify-center rounded hover:bg-white/10 sm:flex"
          onClick={() => void ref.current?.parentElement?.requestFullscreen?.().catch(() => {})}
        >
          <Maximize size={18} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  )
}
