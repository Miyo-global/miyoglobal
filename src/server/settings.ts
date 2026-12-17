import { db, type Tx } from './db'
import { currentWorkspace } from './workspace'

export const SETTING_DEFAULTS: Record<string, string> = {
  demo_clock_offset_hours: '0',
  select_fee_inr: '2500000',
  select_fee_aed: '109900',
  inr_per_aed: '22.7',
  role_ref_seq: '109',
  invoice_seq_in: '0',
  invoice_seq_ae: '0',
  extra_unlock_inr: '35000',
  extra_unlock_aed: '1500',
}

/**
 * The verified workspace keeps its own settings (keys prefixed `live:`), so the sample desk can never change
 * real prices, seller details or invoice numbers. Missing live values fall back to the defaults, never to
 * sample values.
 */
const scoped = async (key: string) => ((await currentWorkspace()) === 'LIVE' ? `live:${key}` : key)

export async function getSetting(key: string, tx: Tx = db): Promise<string> {
  const row = await tx.setting.findUnique({ where: { key: await scoped(key) } })
  return row?.value ?? SETTING_DEFAULTS[key] ?? ''
}

export async function setSetting(key: string, value: string, tx: Tx = db) {
  const k = await scoped(key)
  await tx.setting.upsert({ where: { key: k }, create: { key: k, value }, update: { value } })
}

export async function nextSeq(key: string, tx: Tx): Promise<number> {
  const cur = Number(await getSetting(key, tx))
  const n = cur + 1
  await setSetting(key, String(n), tx)
  return n
}

export async function inrPerAed(): Promise<number> {
  return Number(await getSetting('inr_per_aed')) || 22.7
}
