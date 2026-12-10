'use client'

import * as Dialog from '@radix-ui/react-dialog'
import { X } from '@/components/icons'
import { cn } from '@/lib/cn'

/** Modal on desktop, bottom sheet on mobile. Title (h2), one paragraph, max two buttons. */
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
        <Dialog.Overlay className="fixed inset-0 z-40 bg-navy-950/50" />
        <Dialog.Content
          className={cn(
            'fixed z-50 flex max-h-[90vh] w-full flex-col overflow-hidden bg-white shadow-3 focus:outline-none',
            'inset-x-0 bottom-0 rounded-t-lg sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg',
            wide ? 'sm:max-w-2xl' : 'sm:max-w-md',
          )}
        >
          <div className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
            <Dialog.Title className="font-serif text-h2 text-navy-900">{title}</Dialog.Title>
            <Dialog.Close
              aria-label="Close"
              className="-m-2 rounded-md p-2 text-stone-600 hover:bg-stone-100"
            >
              <X size={20} strokeWidth={1.5} />
            </Dialog.Close>
          </div>
          <div className="overflow-y-auto px-5 pb-2 pt-3 sm:px-6">
            {description ? (
              <Dialog.Description className="text-body text-stone-700">{description}</Dialog.Description>
            ) : (
              <Dialog.Description className="sr-only">{title}</Dialog.Description>
            )}
            {children && <div className="mt-4">{children}</div>}
          </div>
          {footer && (
            <div className="flex flex-col-reverse gap-2 px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-4 sm:flex-row sm:justify-end sm:px-6 sm:pb-6">
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
