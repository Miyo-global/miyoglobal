/** Picks the first candidate whose length is within [min, max]; otherwise trims the shortest-overflowing one to max. */
export function fit(candidates: string[], min: number, max: number): string {
  const ok = candidates.find((c) => c.length >= min && c.length <= max);
  if (ok) return ok;
  const long = candidates.find((c) => c.length > max);
  if (long) return `${long.slice(0, max - 1).replace(/[\s,:;|–-]+\S*$/, "")}…`;
  return candidates[candidates.length - 1];
}

/** Description of 140 to 158 characters: the text, padded with a closing sentence or trimmed at a word boundary. */
export function fitDescription(text: string, pad: string[]): string {
  let d = text.replace(/\s+/g, " ").trim();
  for (const p of pad) {
    if (d.length >= 140) break;
    if (`${d} ${p}`.length <= 158) d = `${d} ${p}`;
  }
  if (d.length > 158) d = `${d.slice(0, 157).replace(/\s+\S*$/, "").replace(/[,;:]$/, "")}…`;
  return d;
}
