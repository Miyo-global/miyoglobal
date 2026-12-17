import { Skeleton } from '@/components/ui/Misc'

export default function Loading() {
  return (
    <div className="flex flex-col gap-lg" role="status" aria-label="Loading">
      <Skeleton className="hidden h-10 w-64 lg:block" />
      <Skeleton className="h-5 w-full max-w-md" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
        <div className="flex flex-col gap-5">
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
        <Skeleton className="hidden h-80 rounded-xl lg:block" />
      </div>
    </div>
  )
}
