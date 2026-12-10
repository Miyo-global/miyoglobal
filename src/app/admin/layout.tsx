import { pageUser } from '@/server/auth/session'
import { queueCounts } from '@/server/services/queues'
import { DemoBanner } from '@/components/ui/DemoBanner'
import { ToastProvider } from '@/components/ui/Toast'
import { SideNav } from '@/components/shell/SideNav'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await pageUser('ADMIN')
  const q = await queueCounts()
  const groups = [
    {
      label: 'Overview',
      items: [
        { href: '/admin', label: 'Home', icon: 'gauge' },
        { href: '/admin/analytics', label: 'Analytics', icon: 'analytics' },
      ],
    },
    {
      label: 'Queues',
      items: [
        { href: '/admin/pitches', label: 'Pitches', icon: 'pitch', count: q.pitches },
        { href: '/admin/verification', label: 'Verification', icon: 'verify', count: q.verification },
        { href: '/admin/assessments', label: 'Assessments', icon: 'assess', count: q.assessments },
        { href: '/admin/select', label: 'Select', icon: 'select', count: q.select },
        { href: '/admin/reports', label: 'Reports', icon: 'flag', count: q.reports },
        { href: '/admin/certificates', label: 'Certificates', icon: 'cert', count: q.certificates },
      ],
    },
    {
      label: 'Records',
      items: [
        { href: '/admin/users', label: 'Users', icon: 'team' },
        { href: '/admin/companies', label: 'Companies', icon: 'company' },
        { href: '/admin/roles', label: 'Roles', icon: 'roles' },
        { href: '/admin/payments', label: 'Payments', icon: 'receipt', count: q.payments },
        { href: '/admin/webhooks', label: 'Webhooks', icon: 'webhook' },
      ],
    },
    {
      label: 'System',
      items: [
        { href: '/admin/plans', label: 'Plans', icon: 'billing' },
        { href: '/admin/audit', label: 'Audit log', icon: 'audit' },
        { href: '/admin/settings', label: 'Settings', icon: 'settings' },
      ],
    },
  ]
  return (
    <ToastProvider>
      <DemoBanner name={u.fullName} role="ADMIN" />
      <div className="md:flex">
        <SideNav groups={groups} home="/admin" />
        <main id="main" className="mx-auto w-full min-w-0 max-w-content flex-1 px-4 pb-16 pt-6 sm:px-6">
          {children}
        </main>
      </div>
    </ToastProvider>
  )
}
