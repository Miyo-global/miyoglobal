import { PublicHeader } from '@/components/shell/PublicShell'
import { LegalTabs } from './LegalTabs'

export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PublicHeader />
      <div className="mx-auto flex max-w-[760px] flex-col gap-lg px-lg py-2xl sm:px-xl">
        <p className="rounded-md border border-brand-gold bg-gold-container p-md text-body-sm text-on-gold-container">
          <strong className="font-semibold">Template notice:</strong> these pages are beta placeholders for
          legal review, not binding legal commitments.
        </p>
        <LegalTabs />
        <div className="rounded-md border border-outline bg-surface-card p-xl sm:p-2xl">{children}</div>
      </div>
    </>
  )
}
