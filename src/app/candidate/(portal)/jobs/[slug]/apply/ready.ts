import type { Profile } from "@/lib/portal";

/** Profile fields one-click apply needs; empty when the saved profile is enough to apply. */
export function quickApplyMissing(p: Profile): string[] {
  const out: string[] = [];
  if (!p.phone?.trim()) out.push("mobile number");
  if (!p.location?.trim()) out.push("current location");
  if (p.experienceYears == null) out.push("total experience");
  if (!p.expectedCtc?.trim()) out.push("expected CTC");
  if (p.noticePeriodDays == null) out.push("notice period");
  return out;
}
