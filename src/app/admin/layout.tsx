import { pageUser } from '@/server/auth/session'
import { queueCounts } from '@/server/services/queues'
import { now } from '@/server/clock'
import { formatDateTimeLong } from '@/lib/dates'
import { TopBar } from '@/components/shell/TopBar'
import { ToastProvider } from '@/components/ui/Toast'
import { SideNav } from '@/components/shell/SideNav'
import { STAFF_LABEL, deskAllows, type StaffRole } from '@/lib/desk-roles'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await pageUser('ADMIN')
  const [q, t] = await Promise.all([queueCounts(), now()])
  const pending = Object.values(q).reduce((a, b) => a + b, 0)
  const groups = [
    {
      label: 'Overview',
      items: [
        { href: '/admin', label: 'Command centre', icon: 'dashboard' },
        { href: '/admin/analytics', label: 'Analytics', icon: 'analytics' },
      ],
    },
    {
      label: 'Queues',
      items: [
        { href: '/admin/pitches', label: 'Pitches', icon: 'pitch', count: q.pitches },
        { href: '/admin/verification', label: 'Verification', icon: 'verify', count: q.verification },
        { href: '/admin/assessments', label: 'Assessments', icon: 'assessCheck', count: q.assessments },
        { href: '/admin/select', label: 'MIYO Select', icon: 'select', count: q.select },
        { href: '/admin/reports', label: 'Reports', icon: 'flag', count: q.reports },
        { href: '/admin/certificates', label: 'Certificates', icon: 'certificate', count: q.certificates },
      ],
    },
    {
      label: 'Records',
      items: [
        { href: '/admin/users', label: 'Users', icon: 'team' },
        { href: '/admin/companies', label: 'Companies', icon: 'company' },
        { href: '/admin/roles', label: 'Roles', icon: 'roles' },
        { href: '/admin/payments', label: 'Payments', icon: 'receipt', count: q.payments },
      ],
    },
    {
      label: 'System',
      items: [
        { href: '/admin/emails', label: 'Emails', icon: 'mail' },
        { href: '/admin/privacy', label: 'Privacy requests', icon: 'shield' },
        { href: '/admin/webhooks', label: 'Webhooks', icon: 'webhook' },
        { href: '/admin/plans', label: 'Plans', icon: 'sliders' },
        { href: '/admin/audit', label: 'Audit log', icon: 'audit' },
        { href: '/admin/settings', label: 'Settings', icon: 'settings' },
      ],
    },
  ]
  const live = u.workspace === 'LIVE'
  // Verified staff see only the parts of the desk their role opens; the server refuses the rest anyway.
  const visible = live
    ? groups
        .map((g) => ({
          ...g,
          items: g.items.filter((i) => deskAllows(u.staffRole, i.href.replace(/^\/admin\/?/, ''), false)),
        }))
        .filter((g) => g.items.length)
    : groups
  return (
    <ToastProvider>
      <div className="md:flex">
        <SideNav
          groups={visible}
          home="/admin"
          title="MIYO Desk"
          subtitle="Internal operations"
          footer={{
            name: u.fullName,
            detail: live ? (STAFF_LABEL[u.staffRole as StaffRole] ?? 'MIYO Desk') : 'Sample desk',
          }}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            right={
              pending > 0 && (
                <span className="rounded-sm bg-gold-container px-sm py-xs font-medium text-on-gold-container">
                  {pending} pending items
                </span>
              )
            }
          >
            {live
              ? 'MIYO Desk · Verified workspace · Real people and real money'
              : `MIYO Desk · Sample workspace · Demo clock: ${formatDateTimeLong(t)}`}
          </TopBar>
          <main id="main" className="flex w-full max-w-[1160px] flex-1 flex-col p-lg sm:p-2xl">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  )
}
