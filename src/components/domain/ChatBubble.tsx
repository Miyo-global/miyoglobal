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
      {sender && <span className="mb-1 text-label-md text-text-secondary">{sender}</span>}
      <div
        className={cn(
          'max-w-[85%] whitespace-pre-wrap break-words rounded-md px-3 py-2 text-body-md sm:max-w-[70%]',
          mine
            ? 'rounded-br-sm bg-primary text-on-primary'
            : 'rounded-bl-sm border border-outline bg-surface-card text-on-surface',
        )}
      >
        {children}
      </div>
      <span className="mt-1 font-mono text-[12px] text-text-secondary">
        {time}
        {mine && seen ? ` · Seen ${seen}` : ''}
      </span>
      {failed && (
        <button onClick={onRetry} className="mt-1 text-body-sm text-danger underline">
          Not sent. Tap to retry.
        </button>
      )}
    </div>
  )
}

export function SystemLine({ children }: { children: React.ReactNode }) {
  return <p className="mx-auto max-w-md py-1 text-center text-body-sm text-text-secondary">{children}</p>
}
