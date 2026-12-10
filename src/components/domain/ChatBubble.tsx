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
      {sender && <span className="mb-1 text-label text-stone-600">{sender}</span>}
      <div
        className={cn(
          'max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-body sm:max-w-[70%]',
          mine
            ? 'rounded-br-sm bg-navy-900 text-white'
            : 'rounded-bl-sm border border-stone-200 bg-white text-stone-800',
        )}
      >
        {children}
      </div>
      <span className="mt-1 font-mono text-[12px] text-stone-600">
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
  return <p className="mx-auto max-w-md py-1 text-center text-body-sm text-stone-600">{children}</p>
}
