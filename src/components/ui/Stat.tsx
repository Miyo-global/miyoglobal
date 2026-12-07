import { CountUp } from "./CountUp";

/** Small mono number + label. */
export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="stat">
      <dt className="mono stat-label">{label}</dt>
      <dd className="num stat-value">{value}</dd>
    </div>
  );
}

/** A row of Stats, hairline separated. */
export function StatBand({ items, label }: { items: { value: string; label: string }[]; label?: string }) {
  return (
    <dl className="stat-band" aria-label={label}>
      {items.map((s) => (
        <Stat key={s.label} {...s} />
      ))}
    </dl>
  );
}

/** Oversized proof number. Counts up once when 60% visible (final value in the HTML; reduced motion shows it as is). */
export function ProofNumber({ value, suffix = "", label, source }: { value: number; suffix?: string; label: string; source?: string }) {
  return (
    <div className="proof">
      <dt className="mono proof-label">{label}</dt>
      <dd className="proof-value">
        <CountUp value={value} suffix={suffix} />
      </dd>
      {source && <p className="proof-source small muted">{source}</p>}
    </div>
  );
}

export function ProofBand({ items, label, source }: { items: readonly { value: number; suffix?: string; label: string }[]; label: string; source?: string }) {
  return (
    <div>
      <dl className="proof-band" aria-label={label}>
        {items.map((p) => (
          <ProofNumber key={p.label} {...p} />
        ))}
      </dl>
      {source && <p className="proof-source small muted">{source}</p>}
    </div>
  );
}
