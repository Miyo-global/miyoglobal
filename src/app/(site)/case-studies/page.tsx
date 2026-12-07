import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumb } from "@/components/marketing/Breadcrumb";
import { CtaBand } from "@/components/marketing/CtaBand";
import { CONTAINER, EYEBROW } from "@/components/marketing/styles";
import { CASES, type CaseStudy } from "@/content/site";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import { SITE_URL } from "@/lib/seo";

const def: PageDef = {
  path: "/case-studies",
  title: "Case Studies: Clinical Review, Radiology, AI Data Work",
  description: "Three delivery dossiers: 11 US physicians live in two weeks, 3,750 CT and MRI reports by 45 radiologists, and 95%+ accuracy held by 100+ data contributors.",
  crumbs: [{ name: "Case studies", href: "/case-studies" }],
  og: { title: "Delivered, not promised", eyebrow: "Case studies" },
  type: "CollectionPage",
};

export const metadata = defineMeta(def);

/** One paragraph per dossier, joined from the published challenge, approach and outcome sentences. */
const BODY: Record<CaseStudy["id"], string> = {
  healthcare:
    "Vetted and deployed licensed US physicians to review AI-generated health answers for safety and accuracy at a global AI services firm. A 10-day pilot extended to three months on performance.",
  radiology: "Board-certified radiologists producing comprehensive CT and MRI reports in English, with full findings and impressions, delivered on the OneForma platform.",
  "ai-data": "Sourced, trained, and managed 100+ native-speaker contributors labeling multilingual text in images, held to a strict accuracy bar with daily checks.",
};

export default function CaseStudiesPage() {
  return (
    <>
      <JsonLd
        data={pageGraph(def, [
          {
            "@type": "ItemList",
            "@id": `${SITE_URL}${def.path}#dossiers`,
            itemListElement: CASES.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.title, url: `${SITE_URL}${def.path}#${c.id}` })),
          },
        ])}
      />

      {/* Page header */}
      <section className="bg-surface py-section border-b border-outline-variant" aria-labelledby="cases-title">
        <div className={CONTAINER}>
          <div className="max-w-3xl flex flex-col gap-4">
            <Breadcrumb current="Case studies" />
            <span className={EYEBROW}>Proof</span>
            <h1 id="cases-title" className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance">
              Delivered, not promised
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant text-pretty">
              Specialist teams stood up fast, held to measurable quality. A sample of engagements delivered by our practice teams.
            </p>
          </div>
        </div>
      </section>

      {/* Case studies */}
      <section className="bg-surface-container-low py-section border-b border-outline-variant" aria-label="Case studies">
        <div className={`${CONTAINER} flex flex-col gap-8`}>
          {CASES.map((c) => (
            <article
              key={c.id}
              id={c.id}
              className="p-8 lg:p-10 rounded-lg bg-surface border border-outline-variant grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
              aria-labelledby={`${c.id}-title`}
            >
              <div className="lg:col-span-7 flex flex-col gap-4">
                <span className={EYEBROW}>{c.sector}</span>
                <h2 id={`${c.id}-title`} className="font-headline text-headline-sm text-on-surface text-balance">
                  {c.title}
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">{BODY[c.id]}</p>
              </div>
              <dl className="lg:col-span-5 grid grid-cols-3 gap-4 p-6 rounded-lg bg-surface-container-low border border-outline-variant">
                {c.metrics.map((m) => (
                  <div key={m.label} className="flex flex-col">
                    <dt className="font-body text-body-sm text-on-surface-variant">{m.label}</dt>
                    <dd className="order-first font-headline text-headline-sm text-on-surface tabular-nums">{m.value}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}

          <p className="font-body text-body-md text-on-surface-variant">
            Delivered by our practice teams, led by the domain consultants on the{" "}
            <Link href="/about" className="text-on-surface underline font-medium">
              About page
            </Link>
            .
          </p>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
