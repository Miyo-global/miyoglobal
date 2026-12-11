import { cn } from '@/lib/cn'

export function ChatBubble({
  mine,
  children,
  time,
  seen,
  sender,
  failed,
  onRetry,
}: {
  mine: boolean
  children: React.ReactNode
  time: string
  seen?: string | null
  sender?: string
  failed?: boolean
  onRetry?: () => void
}) {
  return (
    <div className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
      <div
        className={cn(
          'max-w-[85%] whitespace-pre-wrap break-words rounded-md border bg-surface-card p-md sm:max-w-[75%]',
          mine ? 'border-outline-strong' : 'border-outline',
        )}
      >
        <div className="mb-xs text-label-sm text-text-secondary">
          {sender ?? (mine ? 'You' : '')}
          {(sender || mine) && ' · '}
          <span className="font-mono">{time}</span>
          {mine && seen ? ` · Seen ${seen}` : ''}
        </div>
        <div className="text-body-sm text-on-surface">{children}</div>
      </div>
      {failed && (
        <button onClick={onRetry} className="mt-xs text-body-sm text-danger underline">
          Not sent. Tap to retry.
        </button>
      )}
    </div>
  )
}

export function SystemLine({ children }: { children: React.ReactNode }) {
  return <p className="mx-auto max-w-md py-xs text-center text-label-sm text-text-secondary">{children}</p>
}
