/** PRD_06 §7.6 recomputeReliability, as a pure function. null below 3 accepted matches (shown as "New"). */
export function reliabilityFrom(
  accepted: { companyFirstReplyAt: Date | null; companyReplyBy: Date | null }[],
): number | null {
  if (accepted.length < 3) return null
  const ok = accepted.filter(
    (m) =>
      m.companyFirstReplyAt &&
      m.companyReplyBy &&
      m.companyFirstReplyAt.getTime() <= m.companyReplyBy.getTime(),
  ).length
  return Math.round((100 * ok) / accepted.length)
}
