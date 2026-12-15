/** Role display helpers used by the job board. */

/** "8+ yrs", "3–5 yrs", or null. */
export function expLabel(min: number | null | undefined, max: number | null | undefined, unit = "yrs") {
  if (min != null && max != null && max > min) return `${min}–${max} ${unit}`;
  if (min != null) return `${min}+ ${unit}`;
  if (max != null) return `Up to ${max} ${unit}`;
  return null;
}

/** "hybrid" → "Hybrid", "onsite" → "On-site", "remote" → "Remote"; unknown values pass through. */
export function workModeLabel(mode: string | null | undefined) {
  const m = (mode ?? "").trim().toLowerCase().replace(/[\s_-]+/g, "");
  if (!m) return null;
  if (m === "onsite") return "On-site";
  return m === "hybrid" ? "Hybrid" : m === "remote" ? "Remote" : mode!.trim();
}
