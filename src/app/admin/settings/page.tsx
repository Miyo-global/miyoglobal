import { getSetting } from '@/server/settings'
import { now } from '@/server/clock'
import { PageHeader } from '@/components/ui/Misc'
import { formatDateTimeLong } from '@/lib/dates'
import { SettingsClient } from './SettingsClient'

export const metadata = { title: 'Settings' }

export default async function AdminSettings() {
  return (
    <div>
      <PageHeader title="Settings" />
      <SettingsClient
        demoTime={formatDateTimeLong(await now())}
        offset={Number(await getSetting('demo_clock_offset_hours'))}
        feeInr={Number(await getSetting('select_fee_inr'))}
        feeAed={Number(await getSetting('select_fee_aed'))}
        rate={Number(await getSetting('inr_per_aed'))}
        tools={process.env.DEMO_TOOLS_ENABLED === 'true'}
      />
    </div>
  )
}
