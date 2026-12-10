'use client'

import { useEffect, useRef, useState } from 'react'
import { Captions, Maximize, Pause, Play, RefreshCw, Volume2, VolumeX } from '@/components/icons'
import { Spinner } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { VideoScrim } from './VideoScrim'

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export type PlayerHandle = { toggle: () => void; seek: (t: number) => void }

/** DESIGN_SYSTEM §7.6: custom controls over native video, captions on, no download, watermark layer. */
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
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(!!src || forceState === 'loading')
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
    return () => URL.revokeObjectURL(url)
  }, [captionsVtt])

  useEffect(() => {
    const v = ref.current
    if (!v) return
    for (const tr of Array.from(v.textTracks)) tr.mode = captions ? 'showing' : 'hidden'
  }, [captions, vttUrl])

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
          'relative flex flex-col items-center justify-center gap-3 overflow-hidden rounded-xl bg-navy-950 p-6 text-center',
          aspect,
          className,
        )}
      >
        <p className="text-body-sm text-navy-300">Sample video not generated on this machine.</p>
        {transcriptFallback && <p className="line-clamp-6 text-body-sm text-white">{transcriptFallback}</p>}
      </div>
    )
  }

  return (
    <div
      className={cn('group relative overflow-hidden rounded-xl bg-navy-950', aspect, className)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <video
        key={attempt}
        ref={ref}
        src={src ?? undefined}
        poster={poster ?? undefined}
        className="h-full w-full object-contain"
        playsInline
        preload="metadata"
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
      <VideoScrim />
      {watermark && (
        <span className="pointer-events-none absolute bottom-14 left-3 font-mono text-wm text-white/60">
          {watermark}
        </span>
      )}
      {loading && !error && (
        <span className="absolute inset-0 flex items-center justify-center text-white">
          <Spinner className="h-6 w-6" />
        </span>
      )}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-navy-950 p-6 text-center">
          <p className="text-body-sm text-white">This pitch could not load. Try again</p>
          <button
            className="inline-flex h-10 items-center gap-2 rounded-md bg-white px-4 text-body-sm font-medium text-navy-900"
            onClick={() => {
              setError(false)
              setLoading(true)
              setAttempt((a) => a + 1)
            }}
          >
            <RefreshCw size={16} strokeWidth={1.5} /> Try again
          </button>
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-1 px-2 pb-2 text-white">
        <button
          aria-label={playing ? 'Pause' : 'Play'}
          className="flex h-11 w-11 items-center justify-center rounded-md hover:bg-white/10"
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
        <span className="whitespace-nowrap px-1 text-center font-mono text-[12px] tabular">
          {fmt(t)} / {fmt(dur)}
        </span>
        <button
          aria-label={muted ? 'Unmute' : 'Mute'}
          className="flex h-11 w-9 items-center justify-center rounded-md hover:bg-white/10"
          onClick={() => setMuted((m) => !m)}
        >
          {muted ? <VolumeX size={18} strokeWidth={1.5} /> : <Volume2 size={18} strokeWidth={1.5} />}
        </button>
        <button
          aria-label={captions ? 'Turn captions off' : 'Turn captions on'}
          aria-pressed={captions}
          className={cn(
            'flex h-11 w-9 items-center justify-center rounded-md hover:bg-white/10',
            !captions && 'opacity-60',
          )}
          onClick={() => setCaptions((c) => !c)}
        >
          <Captions size={18} strokeWidth={1.5} />
        </button>
        <button
          aria-label={`Playback speed ${rate}×`}
          className="h-11 w-11 rounded-md font-mono text-[12px] hover:bg-white/10"
          onClick={() => setRate((r) => (r === 1 ? 1.25 : r === 1.25 ? 1.5 : 1))}
        >
          {rate}×
        </button>
        <button
          aria-label="Full screen"
          className="hidden h-11 w-9 items-center justify-center rounded-md hover:bg-white/10 sm:flex"
          onClick={() => void ref.current?.parentElement?.requestFullscreen?.().catch(() => {})}
        >
          <Maximize size={18} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  )
}
