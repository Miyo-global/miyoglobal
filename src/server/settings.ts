import { db, type Tx } from './db'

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

export async function getSetting(key: string, tx: Tx = db): Promise<string> {
  const row = await tx.setting.findUnique({ where: { key } })
  return row?.value ?? SETTING_DEFAULTS[key] ?? ''
}

export async function setSetting(key: string, value: string, tx: Tx = db) {
  await tx.setting.upsert({ where: { key }, create: { key, value }, update: { value } })
}

/** Atomic increment inside the caller's transaction (SQLite serialises writes). */
export async function nextSeq(key: string, tx: Tx): Promise<number> {
  const cur = Number(await getSetting(key, tx))
  const n = cur + 1
  await setSetting(key, String(n), tx)
  return n
}

export async function inrPerAed(): Promise<number> {
  return Number(await getSetting('inr_per_aed')) || 22.7
}
