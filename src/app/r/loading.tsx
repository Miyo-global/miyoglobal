import { Skeleton, SkeletonRows } from '@/components/ui/Misc'

/** Shown inside the workspace shell while a recruiter page loads. */
export default function Loading() {
  return (
    <div className="flex flex-col gap-xl">
      <div className="flex flex-col gap-sm">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-10 w-72 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-xl lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
        <SkeletonRows rows={5} />
        <Skeleton className="hidden h-64 rounded-xl lg:block" />
      </div>
    </div>
  )
}
