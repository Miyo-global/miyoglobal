import { pageUser } from '@/server/auth/session'
import { queueCounts } from '@/server/services/queues'
import { now } from '@/server/clock'
import { formatDateTimeLong } from '@/lib/dates'
import { ToastProvider } from '@/components/ui/Toast'
import { AppShell, WorkspacePill } from '@/components/shell/SideNav'
import { PanelsTopLeft } from '@/components/icons'
import { STAFF_LABEL, deskAllows, type StaffRole } from '@/lib/desk-roles'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await pageUser('ADMIN')
  const [q, t] = await Promise.all([queueCounts(), now()])
  const pending = Object.values(q).reduce((a, b) => a + b, 0)
  // Grouped by the kind of work, most urgent first. Counts are open items in each queue.
  const groups = [
    {
      items: [
        { href: '/admin', label: 'Today', icon: 'dashboard' },
        { href: '/admin/select', label: 'Select assignments', icon: 'select', count: q.select },
      ],
    },
    {
      label: 'Review',
      items: [
        { href: '/admin/verification', label: 'Company verification', icon: 'verify', count: q.verification },
        { href: '/admin/pitches', label: 'Pitches', icon: 'pitch', count: q.pitches },
        { href: '/admin/assessments', label: 'Assessments', icon: 'assessCheck', count: q.assessments },
        { href: '/admin/certificates', label: 'Certificates', icon: 'certificate', count: q.certificates },
        { href: '/admin/reports', label: 'Reports', icon: 'flag', count: q.reports },
      ],
    },
    {
      label: 'Money',
      items: [
        { href: '/admin/payments', label: 'Payments', icon: 'receipt', count: q.payments },
        { href: '/admin/analytics', label: 'Revenue and analytics', icon: 'analytics' },
        { href: '/admin/plans', label: 'Plans and prices', icon: 'sliders' },
      ],
    },
    {
      label: 'Records',
      items: [
        { href: '/admin/companies', label: 'Companies', icon: 'company' },
        { href: '/admin/users', label: 'People', icon: 'team' },
        { href: '/admin/roles', label: 'Roles', icon: 'roles' },
        { href: '/admin/privacy', label: 'Privacy requests', icon: 'shield' },
      ],
    },
    {
      label: 'System',
      items: [
        { href: '/admin/emails', label: 'Emails', icon: 'mail' },
        { href: '/admin/webhooks', label: 'Webhooks', icon: 'webhook' },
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
      <AppShell
        groups={visible}
        home="/admin"
        label="MIYO desk"
        account={{
          name: u.fullName,
          detail: live ? (STAFF_LABEL[u.staffRole as StaffRole] ?? 'MIYO desk') : 'Sample desk',
        }}
        sample={!live}
        context={
          <>
            <PanelsTopLeft size={18} strokeWidth={1.8} aria-hidden className="shrink-0" />
            <span className="truncate">
              <span className="font-semibold text-primary">MIYO operations</span>
              {live ? ' · Real people and real money' : ` · Demo clock ${formatDateTimeLong(t)}`}
            </span>
          </>
        }
        status={<WorkspacePill live={live} />}
        actions={
          pending > 0 && (
            <span className="tabular hidden whitespace-nowrap text-label-sm font-semibold text-text-secondary md:inline">
              {pending} open
            </span>
          )
        }
      >
        {children}
      </AppShell>
    </ToastProvider>
  )
}
