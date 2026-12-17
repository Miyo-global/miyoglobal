'use client'

import { useState } from 'react'
import { Recorder, type RecorderPrompt } from '@/components/domain/Recorder'
import { Button } from '@/components/ui/Button'
import { Banner } from '@/components/ui/Misc'
import { api } from '@/lib/api'

type Pending = { kind: 'record'; takes: Blob[]; mime: string } | { kind: 'upload'; file: File }

function send(url: string, form: FormData, onProgress: (pct: number) => void) {
  return new Promise<{ ok: boolean; status: number; error?: string }>((resolve) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100))
    xhr.onload = () => {
      let error: string | undefined
      try {
        error = JSON.parse(xhr.responseText)?.error?.message
      } catch {}
      resolve({ ok: xhr.status < 300, status: xhr.status, error })
    }
    xhr.onerror = () => resolve({ ok: false, status: 0 })
    xhr.send(form)
  })
}

export function PitchStudio({ prompts }: { prompts: RecorderPrompt[] }) {
  const [pending, setPending] = useState<Pending | null>(null)
  const [pct, setPct] = useState(0)
  const [state, setState] = useState<'idle' | 'uploading' | 'processing' | 'failed' | 'error'>('idle')
  const [message, setMessage] = useState<string | null>(null)
  const [key, setKey] = useState(0)

  const upload = async (p: Pending) => {
    setPending(p)
    setState('uploading')
    setPct(0)
    setMessage(null)
    const draft = await api<{ pitchId: string; uploadUrl: string }>(
      `/api/pitch${p.kind === 'upload' ? '?method=upload' : ''}`,
      { method: 'POST' },
    )
    if (!draft.data) {
      setState('error')
      setMessage(draft.error?.message ?? 'Try again.')
      return
    }
    const form = new FormData()
    if (p.kind === 'record') {
      const ext = p.mime.includes('mp4') ? 'mp4' : 'webm'
      p.takes.forEach((b, i) => form.append(`segment${i}`, b, `take${i}.${ext}`))
      form.append('method', 'RECORD')
    } else {
      form.append('file', p.file, p.file.name)
      form.append('method', 'UPLOAD')
    }
    const r = await send(draft.data.uploadUrl, form, (n) => {
      setPct(n)
      if (n >= 100) setState('processing')
    })
    if (r.ok) {
      window.location.href = '/c/pitch/preview'
      return
    }
    if (r.status === 0) {
      setState('failed')
      return
    }
    setState('error')
    setMessage(r.error ?? 'Try again.')
  }

  if (state === 'uploading' || state === 'processing') {
    return (
      <div className="space-y-md py-lg" role="status">
        <p className="font-heading text-title-lg text-primary">
          {state === 'processing' ? 'Joining your takes. This takes a few seconds.' : 'Uploading your pitch'}
        </p>
        <div className="h-2 w-full rounded-full bg-surface-container">
          <div
            className="h-2 rounded-full bg-primary transition-[width] duration-base"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="tabular text-body-sm text-text-secondary">
          {pct}% · keep this page open until it finishes
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {state === 'failed' && pending && (
        <Banner
          tone="danger"
          action={
            <Button size="sm" variant="secondary" onClick={() => upload(pending)}>
              Try again
            </Button>
          }
        >
          Upload stopped at {pct}%. Check your connection and try again.
        </Banner>
      )}
      {state === 'error' && message && <Banner tone="danger">{message}</Banner>}
      <Recorder
        key={key}
        prompts={prompts}
        onComplete={(takes, mime) => upload({ kind: 'record', takes, mime })}
        onUpload={(file) => upload({ kind: 'upload', file })}
        onRetake={() => setKey((k) => k)}
      />
    </div>
  )
}
