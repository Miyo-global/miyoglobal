import type { Faq } from "@/content/site";
import { Icon } from "@/components/ui/Icon";
import { CONTAINER, EYEBROW, H2 } from "./styles";

/** Visible FAQ that backs the page's FAQPage JSON-LD (pass the same items to faqNode). */
export function FaqSection({ items, title, eyebrow = "FAQ", id = "faq", tone = "low" }: { items: Faq[]; title: string; eyebrow?: string; id?: string; tone?: "low" | "surface" }) {
  return (
    <section className={`${tone === "low" ? "bg-surface-container-low" : "bg-surface"} py-section border-b border-outline-variant`} aria-labelledby={id}>
      <div className={`${CONTAINER} grid grid-cols-1 lg:grid-cols-12 gap-12 items-start`}>
        <div className="lg:col-span-4 flex flex-col gap-2">
          <span className={EYEBROW}>{eyebrow}</span>
          <h2 id={id} className={H2}>
            {title}
          </h2>
        </div>
        <div className="lg:col-span-8 flex flex-col gap-3">
          {items.map((f) => (
            <details key={f.q} className="group p-5 rounded-lg bg-surface border border-outline-variant">
              <summary className="flex items-start justify-between gap-4 cursor-pointer list-none font-headline text-title-md text-on-surface [&::-webkit-details-marker]:hidden">
                <span>{f.q}</span>
                <Icon name="keyboard_arrow_down" className="size-6 shrink-0 text-on-surface-variant transition-transform duration-state-change group-open:rotate-180" />
              </summary>
              <p className="mt-3 font-body text-body-md text-on-surface-variant max-w-prose">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
