"use client";

import { useId, useState, type FormEvent } from "react";
import { SampleBadge } from "@/components/ui/SampleBadge";
import { SALARY_CITIES, SALARY_ROLES, positionIn, sampleBand, type Currency, type Position } from "@/content/salary-sample";

const FMT: Record<Currency, Intl.NumberFormat> = {
  INR: new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }),
  AED: new Intl.NumberFormat("en-GB", { style: "currency", currency: "AED", currencyDisplay: "code", maximumFractionDigits: 0 }),
};
const money = (n: number, c: Currency) => FMT[c].format(n);

const PLACE: Record<Position, string> = {
  below: "below the lower quartile",
  lower: "between the lower quartile and the median",
  upper: "between the median and the upper quartile",
  above: "above the upper quartile",
};

/** Role and city selectors, the quartile bar and the "where does your pay sit?" check. Every figure is sample data. */
export function SalaryExplorer() {
  const uid = useId();
  const [roleSlug, setRole] = useState(SALARY_ROLES[0].slug);
  const [citySlug, setCity] = useState(SALARY_CITIES[0].slug);
  const [raw, setRaw] = useState("");
  const [pay, setPay] = useState<number | null>(null);
  const [error, setError] = useState("");
  const role = SALARY_ROLES.find((r) => r.slug === roleSlug) ?? SALARY_ROLES[0];
  const city = SALARY_CITIES.find((c) => c.slug === citySlug) ?? SALARY_CITIES[0];
  const band = sampleBand(role, city);
  const cur = band.currency;

  // Scale: a margin either side of the band, widened to include the checked figure.
  const lo = Math.min(band.lower * 0.6, pay ?? Infinity);
  const hi = Math.max(band.upper * 1.4, pay ?? 0);
  const pct = (n: number) => `${(((n - lo) / (hi - lo)) * 100).toFixed(2)}%`;

  const changeCity = (slug: string) => {
    const next = SALARY_CITIES.find((c) => c.slug === slug);
    if (next && next.currency !== city.currency) {
      setRaw("");
      setPay(null);
      setError("");
    }
    setCity(slug);
  };

  const check = (e: FormEvent) => {
    e.preventDefault();
    const n = Number(raw.replace(/[^\d.]/g, ""));
    if (!raw.trim() || !Number.isFinite(n) || n <= 0) {
      setPay(null);
      setError(`Enter an annual figure in ${cur}, for example ${money(band.median, cur)}.`);
      return;
    }
    setError("");
    setPay(Math.round(n));
  };

  const where = pay !== null ? positionIn(band, pay) : null;

  return (
    <div className="ins-sal">
      <div className="ins-sal-controls">
        <div className="field">
          <label className="field-label" htmlFor={`${uid}-role`}>
            Role
          </label>
          <select id={`${uid}-role`} value={roleSlug} onChange={(e) => setRole(e.target.value)}>
            {SALARY_ROLES.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.name} ({r.level.toLowerCase()})
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="field-label" htmlFor={`${uid}-city`}>
            City
          </label>
          <select id={`${uid}-city`} value={citySlug} onChange={(e) => changeCity(e.target.value)}>
            <optgroup label="India (INR per annum)">
              {SALARY_CITIES.filter((c) => c.country === "India").map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="UAE (AED per annum)">
              {SALARY_CITIES.filter((c) => c.country === "UAE").map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      </div>

      <section className="ins-sal-band" aria-labelledby={`${uid}-band`}>
        <div className="ins-sal-band-head">
          <h3 id={`${uid}-band`} className="h3">
            {role.name}, {city.name}
          </h3>
          <p className="mono ins-sal-unit">
            {cur} per annum <SampleBadge />
          </p>
        </div>
        <div
          className="ins-bar"
          role="img"
          aria-label={`Sample range for ${role.name} in ${city.name}: lower quartile ${money(band.lower, cur)}, median ${money(band.median, cur)}, upper quartile ${money(band.upper, cur)}${pay !== null ? `; your figure ${money(pay, cur)}` : ""}.`}
        >
          <span className="ins-bar-track" />
          <span className="ins-bar-range" style={{ insetInlineStart: pct(band.lower), width: `calc(${pct(band.upper)} - ${pct(band.lower)})` }} />
          <span className="ins-bar-median" style={{ insetInlineStart: pct(band.median) }} />
          {pay !== null && (
            <span className="ins-bar-you" style={{ insetInlineStart: pct(pay) }}>
              <span className="mono">You</span>
            </span>
          )}
        </div>
        <dl className="ins-quartiles">
          <div>
            <dt className="mono">Lower quartile</dt>
            <dd>{money(band.lower, cur)}</dd>
          </div>
          <div className="is-median">
            <dt className="mono">Median</dt>
            <dd>{money(band.median, cur)}</dd>
          </div>
          <div>
            <dt className="mono">Upper quartile</dt>
            <dd>{money(band.upper, cur)}</dd>
          </div>
        </dl>
      </section>

      <form className="ins-calc" onSubmit={check} noValidate aria-labelledby={`${uid}-calc`}>
        <h3 id={`${uid}-calc`} className="h3">
          Where does your pay sit?
        </h3>
        <div className="ins-calc-row">
          <div className="field">
            <label className="field-label" htmlFor={`${uid}-pay`}>
              Your annual pay ({cur} per annum)
            </label>
            <input
              id={`${uid}-pay`}
              inputMode="numeric"
              autoComplete="off"
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              placeholder={cur === "INR" ? "1200000" : "240000"}
              aria-invalid={error ? true : undefined}
              aria-describedby={`${uid}-pay-hint${error ? ` ${uid}-pay-err` : ""}`}
            />
            <p id={`${uid}-pay-hint`} className="small muted">
              Whole number before tax, no currency sign. Nothing you type leaves this page.
            </p>
            {error && (
              <p id={`${uid}-pay-err`} className="field-error">
                {error}
              </p>
            )}
          </div>
          <button type="submit" className="btn btn-primary">
            Check my pay
          </button>
        </div>
        <div className="ins-calc-result" aria-live="polite" aria-atomic="true">
          {pay !== null && where && (
            <p>
              <strong>{money(pay, cur)}</strong> sits <strong>{PLACE[where]}</strong> of the sample range for a {role.name.toLowerCase()} in {city.name}. <span className="muted">Sample data: an illustration of the tool, not a benchmark.</span>
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
