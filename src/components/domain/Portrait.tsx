import Image from 'next/image'
import { cn } from '@/lib/cn'

/** Decorative portrait of a fictional person. It always sits beside their name, so the alt text is empty. */
export function Portrait({
  src,
  size,
  sizes,
  priority,
  className,
}: {
  src: string
  size: number
  sizes?: string
  priority?: boolean
  className?: string
}) {
  return (
    <Image
      src={src}
      alt=""
      width={size}
      height={size}
      sizes={sizes ?? `${size}px`}
      priority={priority}
      draggable={false}
      className={cn('shrink-0 object-cover', className)}
    />
  )
}
