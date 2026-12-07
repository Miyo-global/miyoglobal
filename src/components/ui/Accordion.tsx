import type { Faq } from "@/content/site";

/** FAQ list built on <details>: keyboard and screen-reader support without JavaScript. Pair with faqJsonLd(). */
export function Accordion({ items, headingLevel = 3 }: { items: Faq[]; headingLevel?: 3 | 4 }) {
  const H = headingLevel === 3 ? "h3" : "h4";
  return (
    <div className="accordion">
      {items.map((f) => (
        <details key={f.q} className="accordion-item">
          <summary>
            <H className="accordion-q">{f.q}</H>
            <span className="accordion-icon" aria-hidden="true" />
          </summary>
          <div className="accordion-a">
            <p>{f.a}</p>
          </div>
        </details>
      ))}
    </div>
  );
}
