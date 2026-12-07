import { OFFICES } from "@/content/site";

/** Hairline HYD-RAK route arc drawn from simple geometry (no map tiles; the CSP blocks third-party embeds). Draws once. */
export function RouteArc({ onNavy, highlight }: { onNavy?: boolean; highlight?: "hyderabad" | "ras-al-khaimah" }) {
  const [hyd, rak] = OFFICES;
  return (
    <figure className={`route-arc${onNavy ? " route-arc-navy" : ""}`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Route between Ras Al Khaimah, UAE and Hyderabad, India">
        <g className="route-grid">
          {[20, 40, 60, 80].map((v) => (
            <line key={`h${v}`} x1="0" x2="100" y1={v} y2={v} />
          ))}
          {[20, 40, 60, 80].map((v) => (
            <line key={`v${v}`} y1="0" y2="100" x1={v} x2={v} />
          ))}
        </g>
        <path className="route-path" pathLength={1} d={`M${rak.arc.x} ${rak.arc.y} Q 50 8 ${hyd.arc.x} ${hyd.arc.y}`} />
        {OFFICES.map((o) => (
          <g key={o.slug} className={`route-node${highlight === o.slug ? " is-active" : ""}`}>
            <circle cx={o.arc.x} cy={o.arc.y} r="1.6" />
            <text x={o.arc.x} y={o.arc.y + 7} textAnchor="middle">
              {o.slug === "hyderabad" ? "HYD" : "RAK"}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mono route-caption">
        RAK · Ras Al Khaimah <span aria-hidden="true">—</span> HYD · Hyderabad
      </figcaption>
    </figure>
  );
}
