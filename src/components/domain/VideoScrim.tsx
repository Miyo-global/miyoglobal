/** The only gradient allowed in the product: navy-950 from 0% to 70% so captions stay legible. */
export function VideoScrim({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-navy-950/70 to-navy-950/0 ${className}`}
    />
  )
}
