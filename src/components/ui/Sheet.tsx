'use client'

import * as Dialog from '@radix-ui/react-dialog'
import { X } from '@/components/icons'
import { cn } from '@/lib/cn'

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  wide,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  title: string
  description?: React.ReactNode
  children?: React.ReactNode
  footer?: React.ReactNode
  wide?: boolean
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-deep-navy/55" />
        <Dialog.Content
          className={cn(
            'rise-in fixed z-50 flex max-h-[92dvh] w-full flex-col overflow-hidden bg-surface-card shadow-3 focus:outline-none',
            'inset-x-0 bottom-0 rounded-t-2xl sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl',
            wide ? 'sm:max-w-2xl' : 'sm:max-w-md',
          )}
        >
          <div className="flex items-start justify-between gap-md px-xl pt-xl sm:px-[26px] sm:pt-[26px]">
            <Dialog.Title className="font-heading text-h2 text-primary">{title}</Dialog.Title>
            <Dialog.Close
              aria-label="Close"
              className="-m-1 grid size-11 shrink-0 place-items-center rounded-[10px] text-text-secondary hover:bg-surface-container hover:text-primary"
            >
              <X size={20} strokeWidth={1.8} />
            </Dialog.Close>
          </div>
          <div className="overflow-y-auto px-xl pb-sm pt-sm sm:px-[26px]">
            {description ? (
              <Dialog.Description className="text-body-md text-text-secondary">
                {description}
              </Dialog.Description>
            ) : (
              <Dialog.Description className="sr-only">{title}</Dialog.Description>
            )}
            {children && <div className="mt-lg">{children}</div>}
          </div>
          {footer && (
            <div className="flex flex-col-reverse gap-sm border-t border-outline px-xl pb-[max(20px,env(safe-area-inset-bottom))] pt-lg sm:flex-row sm:justify-end sm:px-[26px] sm:pb-[22px]">
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
