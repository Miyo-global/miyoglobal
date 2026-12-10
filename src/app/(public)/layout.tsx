import { PublicFooter } from '@/components/shell/PublicShell'

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <PublicFooter />
    </>
  )
}
