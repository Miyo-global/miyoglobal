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
          'max-w-[85%] whitespace-pre-wrap break-words rounded-2xl border px-lg py-md sm:max-w-[75%]',
          mine
            ? 'rounded-br-md border-primary bg-primary text-on-primary'
            : 'rounded-bl-md border-outline bg-surface text-on-surface',
        )}
      >
        <div className={cn('mb-xs text-label-sm', mine ? 'text-navy-100' : 'text-text-secondary')}>
          {sender ?? (mine ? 'You' : '')}
          {(sender || mine) && ' · '}
          <span>{time}</span>
          {mine && seen ? ` · Seen ${seen}` : ''}
        </div>
        <div className="text-body-md">{children}</div>
      </div>
      {failed && (
        <button
          onClick={onRetry}
          className="mt-xs min-h-[44px] rounded-[10px] px-sm text-label-md text-danger hover:bg-danger-container"
        >
          Not sent. Tap to retry.
        </button>
      )}
    </div>
  )
}

export function SystemLine({ children }: { children: React.ReactNode }) {
  return <p className="mx-auto max-w-md py-xs text-center text-label-sm text-text-secondary">{children}</p>
}
