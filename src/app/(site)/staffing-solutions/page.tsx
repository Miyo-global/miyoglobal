import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumb } from "@/components/marketing/Breadcrumb";
import { CtaBand } from "@/components/marketing/CtaBand";
import { FaqSection } from "@/components/marketing/FaqSection";
import { BTN_PRIMARY, CONTAINER, EYEBROW } from "@/components/marketing/styles";
import { SitePhoto } from "@/components/marketing/SitePhoto";
import { PHOTOS } from "@/content/photos";
import { Icon, type IconName } from "@/components/ui/Icon";
import { CAPABILITIES, COMPLIANCE_INDIA, DEPLOY_CLAIM, EMPLOYER_FAQ, INDIA_HUBS, MODELS, PRIME_LEARNING_STAFFING_URL } from "@/content/site";
import { defineMeta, faqNode, pageGraph, serviceNode, type PageDef } from "@/lib/meta";

const def: PageDef = {
  path: "/staffing-solutions",
  title: "Staffing Solutions: GCC, Tech and Clinical Hiring in India",
  description: "GCC and captive centre build-outs, IT and technology staffing, executive search, high-volume hiring, and clinical staffing across India and the UAE.",
  crumbs: [{ name: "Staffing Solutions", href: "/staffing-solutions" }],
  og: { title: "Build teams with precision and full ownership", eyebrow: "Staffing Solutions" },
};

export const metadata = defineMeta(def);

const FEATURED: { id: (typeof CAPABILITIES)[number]["id"]; eyebrow: string; title: string }[] = [
  { id: "gcc", eyebrow: "Plan · Stand up · Scale", title: "Stand up your capability centre in India" },
  { id: "technology", eyebrow: "Rigorously screened", title: "Engineering talent that clears your bar" },
];

const MORE_ICONS: Record<string, IconName> = {
  "executive-search": "person_search",
  "high-volume": "groups",
  healthcare: "medical_services",
  surge: "speed",
};

const byId = (id: string) => CAPABILITIES.find((c) => c.id === id)!;
const more = CAPABILITIES.filter((c) => c.id in MORE_ICONS);

export default function StaffingSolutionsPage() {
  return (
    <>
      <JsonLd
        data={pageGraph(def, [
          ...CAPABILITIES.map((c) => {
            const node = serviceNode(def.path, c.name, c.line);
            return { ...node, "@id": node["@id"].replace(/#service$/, `#${c.id}`) };
          }),
          faqNode(def.path, EMPLOYER_FAQ),
        ])}
      />

      {/* Hero */}
      <section className="bg-surface py-section border-b border-outline-variant" aria-labelledby="staffing-title">
        <div className={`${CONTAINER} grid grid-cols-1 lg:grid-cols-12 gap-12 items-center`}>
          <div className="lg:col-span-7 flex flex-col gap-5">
            <Breadcrumb current="Staffing Solutions" />
            <span className={EYEBROW}>Staffing Solutions</span>
            <h1 id="staffing-title" className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance">
              Build teams with precision and full ownership
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
              From a single hard-to-fill role to a complete capability centre, we source, vet, and deploy teams that plug into your operations and own outcomes.
            </p>
            <div className="pt-2">
              <Link href="/contact" data-event="cta_lets_talk" className={BTN_PRIMARY}>
                Discuss your hiring plan
              </Link>
            </div>
          </div>

          {/* Photo with the coverage and compliance panel below it. */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <SitePhoto src={PHOTOS.staffing.src} alt={PHOTOS.staffing.alt} ratio="4/3" priority />
            <div className="rounded-lg border border-outline-variant bg-primary text-on-primary p-6 flex flex-col gap-6">
              <div className="flex items-center justify-between gap-4">
                <p className="font-label text-label-sm uppercase text-accent">Built for India</p>
                <Icon name="domain" className="size-6 text-accent" />
              </div>
              <dl className="flex flex-col gap-6">
                <div className="flex flex-col gap-2">
                  <dt className="font-label text-label-sm uppercase text-primary-container">Tech hubs</dt>
                  <dd>
                    <ul className="flex flex-wrap gap-2">
                      {INDIA_HUBS.map((h) => (
                        <li key={h} className="px-3 py-1.5 rounded-DEFAULT border border-on-primary/20 font-label text-label-md">
                          {h}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
                <div className="flex flex-col gap-2">
                  <dt className="font-label text-label-sm uppercase text-primary-container">Compliance</dt>
                  <dd>
                    <ul className="flex flex-col gap-2">
                      {COMPLIANCE_INDIA.map((c) => (
                        <li key={c} className="flex items-center gap-2 font-body text-body-md">
                          <Icon name="check_circle" className="size-5 shrink-0 text-accent" />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              </dl>
              <p className="flex items-center gap-2 pt-6 border-t border-on-primary/20 font-body text-body-md">
                <Icon name="schedule" className="size-5 shrink-0 text-accent" />
                {DEPLOY_CLAIM}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* GCC and IT staffing */}
      <section className="bg-surface-container-low py-section border-b border-outline-variant" aria-label="Core staffing capabilities">
        <div className={`${CONTAINER} grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch`}>
          {FEATURED.map((f) => {
            const c = byId(f.id);
            return (
              <article key={c.id} id={c.id} className="h-full p-8 rounded-lg bg-surface border border-outline-variant flex flex-col gap-5" aria-labelledby={`${c.id}-title`}>
                <span className={EYEBROW}>{f.eyebrow}</span>
                <h2 id={`${c.id}-title`} className="font-headline text-headline-sm text-on-surface">
                  {c.name}
                </h2>
                <p className="font-headline text-title-lg text-on-surface">{f.title}</p>
                <p className="font-body text-body-md text-on-surface-variant">{c.line}</p>
                <ul className="flex flex-col gap-3 pt-4 border-t border-outline-variant font-body text-body-md text-on-surface">
                  {c.points.map((p) => (
                    <li key={p} className="flex items-start gap-2.5">
                      <Icon name="check_circle" className="size-5 shrink-0 mt-0.5 text-primary" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>

      {/* More specialisms */}
      <section className="bg-surface py-section border-b border-outline-variant" aria-labelledby="staffing-more">
        <div className={CONTAINER}>
          <div className="max-w-2xl mb-12 flex flex-col gap-2">
            <span className={EYEBROW}>More specialisms</span>
            <h2 id="staffing-more" className="font-headline text-headline-lg-mobile lg:text-headline-md text-on-surface">
              The full staffing engine
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch mb-10">
            {more.map((c) => (
              <div key={c.id} id={c.id} className="h-full p-6 rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-3">
                <Icon name={MORE_ICONS[c.id]} className="size-7 text-primary" />
                <h3 className="font-headline text-title-lg text-on-surface">{c.name}</h3>
                <p className="font-body text-body-sm text-on-surface-variant">{c.line}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-lg bg-surface border border-outline-variant flex items-start gap-4">
              <Icon name="shield" className="size-7 shrink-0 text-primary" />
              <div>
                <h3 className="font-headline text-title-md text-on-surface mb-1">Full compliance shield</h3>
                <p className="font-body text-body-sm text-on-surface-variant">100% compliant with Indian labour law: Contract Labour (R&amp;A) Act, EPF / ESI, and Shop &amp; Establishment.</p>
              </div>
            </div>
            <div className="p-6 rounded-lg bg-surface border border-outline-variant flex items-start gap-4">
              <Icon name="hub" className="size-7 shrink-0 text-primary" />
              <div>
                <h3 className="font-headline text-title-md text-on-surface mb-1">Staff augmentation, group-wide</h3>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Our India staff augmentation practice also operates under Prime Learning.{" "}
                  <a href={PRIME_LEARNING_STAFFING_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-on-surface underline font-medium">
                    See Prime Learning Staff Augmentation
                    <Icon name="open_in_new" className="size-4" />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Engagement models */}
      <section id="models" className="bg-surface-container-low py-section border-b border-outline-variant" aria-labelledby="staffing-models">
        <div className={CONTAINER}>
          <div className="max-w-2xl mb-12 flex flex-col gap-2">
            <span className={EYEBROW}>Engagement models</span>
            <h2 id="staffing-models" className="font-headline text-headline-lg-mobile lg:text-headline-md text-on-surface">
              Models that fit how you operate
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {MODELS.map((m) => (
              <div key={m.name} className="h-full p-6 rounded-lg bg-surface border border-outline-variant flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <h3 className="font-headline text-title-lg text-on-surface">{m.name}</h3>
                  <p className="font-body text-body-sm text-on-surface-variant">{m.line}</p>
                </div>
                <dl className="mt-auto pt-4 border-t border-outline-variant flex flex-col gap-3 font-body text-body-sm">
                  <div>
                    <dt className={EYEBROW}>Who manages</dt>
                    <dd className="text-on-surface">{m.manages}</dd>
                  </div>
                  <div>
                    <dt className={EYEBROW}>Best for</dt>
                    <dd className="text-on-surface">{m.bestFor}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </div>
        </div>
      </section>

      <FaqSection items={EMPLOYER_FAQ} title="Hiring with MIYO, answered" id="staffing-faq" tone="surface" />

      <CtaBand />
    </>
  );
}
