import { PublicHeader } from '@/components/shell/PublicShell'
import { Banner } from '@/components/ui/Misc'
import { LegalTabs } from './LegalTabs'

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PublicHeader />
      <div className="mx-auto flex w-full max-w-content flex-col gap-xl px-lg pb-4xl pt-2xl sm:px-2xl lg:pt-3xl">
        <div className="flex flex-col gap-lg lg:flex-row lg:items-center lg:justify-between">
          <LegalTabs />
          <Banner tone="warning" className="lg:max-w-[34rem]">
            <strong className="font-semibold">Template notice:</strong> these pages are beta placeholders for
            legal review, not binding legal commitments.
          </Banner>
        </div>
        {children}
      </div>
    </>
  )
}
