import { pageUser } from '@/server/auth/session'
import { getSetting } from '@/server/settings'
import { now } from '@/server/clock'
import { Card, DefList, PageHeader, Section } from '@/components/ui/Misc'
import { formatDateTimeLong } from '@/lib/dates'
import { SettingsClient } from './SettingsClient'
import { SellerCard } from './SellerCard'
import { currentWorkspace } from '@/server/workspace'
import { SELLER_KEYS } from '@/server/services/admin'
import { STAFF_LABEL, type StaffRole } from '@/lib/desk-roles'

export const metadata = { title: 'Settings' }

export default async function AdminSettings() {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  const u = await pageUser('ADMIN')
  const live = (await currentWorkspace()) === 'LIVE'
  const seller = Object.fromEntries(
    await Promise.all(Object.entries(SELLER_KEYS).map(async ([k, key]) => [k, await getSetting(key)])),
  )
  return (
    <div className="flex flex-col gap-2xl">
      <PageHeader title="System settings">
        Seller details, MIYO Select fees and the reference exchange rate. Demo clock controls are kept
        separate.
      </PageHeader>
      {live && (
        <SellerCard
          initial={seller as Parameters<typeof SellerCard>[0]['initial']}
          approved={(await getSetting('seller_details_approved')) === 'true'}
        />
      )}
      <SettingsClient
        demoTime={formatDateTimeLong(await now())}
        offset={Number(await getSetting('demo_clock_offset_hours'))}
        feeInr={Number(await getSetting('select_fee_inr'))}
        feeAed={Number(await getSetting('select_fee_aed'))}
        rate={Number(await getSetting('inr_per_aed'))}
        tools={!live && process.env.DEMO_TOOLS_ENABLED === 'true'}
        access={
          <Section
            title="Access"
            description="Desk roles are assigned outside this page. Each verified role sees only its part of the desk."
          >
            <Card>
              <DefList
                items={[
                  ['Workspace', live ? 'Verified: real people and real money' : 'Sample: fictional data'],
                  ['Signed in as', u.fullName],
                  [
                    'Desk role',
                    live
                      ? (STAFF_LABEL[u.staffRole as StaffRole] ?? 'No desk role')
                      : 'Sample desk, sees everything',
                  ],
                ]}
              />
            </Card>
          </Section>
        }
      />
    </div>
  )
}
