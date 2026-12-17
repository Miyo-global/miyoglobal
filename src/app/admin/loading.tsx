import { Skeleton, SkeletonRows } from '@/components/ui/Misc'

export default function DeskLoading() {
  return (
    <div className="flex flex-col gap-xl">
      <Skeleton className="h-10 w-2/3 max-w-[420px]" />
      <SkeletonRows rows={6} />
    </div>
  )
}
