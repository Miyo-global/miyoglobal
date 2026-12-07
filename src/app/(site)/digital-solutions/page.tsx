import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumb } from "@/components/marketing/Breadcrumb";
import { CtaBand } from "@/components/marketing/CtaBand";
import { FaqSection } from "@/components/marketing/FaqSection";
import { BTN_PRIMARY, CONTAINER, EYEBROW, TEXT_LINK } from "@/components/marketing/styles";
import { SitePhoto } from "@/components/marketing/SitePhoto";
import { PHOTOS } from "@/content/photos";
import { Icon, type IconName } from "@/components/ui/Icon";
import { CASES, DIGITAL_LINES, PRIME_LEARNING_URL, TRAINING, type Faq } from "@/content/site";
import { defineMeta, faqNode, pageGraph, serviceNode, type PageDef } from "@/lib/meta";

const def: PageDef = {
  path: "/digital-solutions",
  title: "AI Data, Localization and Trust and Safety | MIYO Global",
  description: "Managed digital delivery from India and the UAE: AI data services, localization in 120+ languages, healthcare AI review, trust and safety, and training.",
  crumbs: [{ name: "Digital Solutions", href: "/digital-solutions" }],
  og: { title: "Managed digital delivery", eyebrow: "Digital solutions" },
};

export const metadata = defineMeta(def);

const DIGITAL_FAQ: Faq[] = [
  { q: "What do you deliver as a managed service?", a: "AI data services, localization and multilingual work, healthcare AI review, and trust and safety operations, with human review and QA built in." },
  { q: "How many languages do you cover?", a: "Our localization pipelines run across 120+ languages: translation, review, LQA, terminology, and subtitling, with human review at every step." },
  {
    q: "Who reviews health-related AI output?",
    a: "Licensed clinicians review AI health output for safety and accuracy. In one engagement, licensed US physicians reviewed AI-generated health answers, and a 10-day pilot extended to three months on performance.",
  },
  { q: "Can the work run inside our platform?", a: "Yes. Native speakers and trained annotators collect, label, and validate data inside your platform, and people work inside your tools and process, under your brand." },
];

const LINE_UI: Record<(typeof DIGITAL_LINES)[number]["id"], { eyebrow: string; icon: IconName }> = {
  "ai-data": { eyebrow: "Model-ready data", icon: "dataset" },
  localization: { eyebrow: "120+ languages", icon: "translate" },
  "healthcare-ai": { eyebrow: "Clinician-led", icon: "health_and_safety" },
};

const aiData = CASES.find((c) => c.id === "ai-data")!;

export default function DigitalSolutionsPage() {
  return (
    <>
      <JsonLd
        data={pageGraph(def, [
          ...DIGITAL_LINES.map((l) => {
            const node = serviceNode(def.path, l.name, l.line);
            return { ...node, "@id": node["@id"].replace(/#service$/, `#${l.id}`) };
          }),
          faqNode(def.path, DIGITAL_FAQ),
        ])}
      />

      {/* Hero */}
      <section className="bg-surface py-section border-b border-outline-variant" aria-labelledby="digital-title">
        <div className={`${CONTAINER} grid grid-cols-1 lg:grid-cols-12 gap-12 items-center`}>
          <div className="lg:col-span-7 flex flex-col gap-5">
            <Breadcrumb current="Digital Solutions" />
            <span className={EYEBROW}>Digital Solutions</span>
            <h1 id="digital-title" className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance">
              Managed delivery for your digital operations
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
              Beyond seats, we deliver the work: AI data operations, multilingual localization, trust &amp; safety, and enterprise training, run as managed services with measurable quality.
            </p>
            <div className="pt-2">
              <Link href="/contact" data-event="cta_lets_talk" className={BTN_PRIMARY}>
                Scope a managed program
              </Link>
            </div>
          </div>

          {/* Photo with the delivery-at-a-glance panel below it. */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <SitePhoto src={PHOTOS.digital.src} alt={PHOTOS.digital.alt} ratio="4/3" priority />
            <div className="rounded-lg border border-outline-variant bg-primary text-on-primary p-6 flex flex-col gap-6">
              <div className="flex items-center justify-between gap-4">
                <p className="font-label text-label-sm uppercase text-accent">Managed delivery</p>
                <Icon name="translate" className="size-6 text-accent" />
              </div>
              <p className="flex flex-col gap-1">
                <span className="font-headline text-display-lg-mobile tabular-nums">120+</span>
                <span className="font-body text-body-md text-primary-container">Languages in digital delivery</span>
              </p>
              <ul className="flex flex-col gap-2">
                {DIGITAL_LINES.map((l) => (
                  <li key={l.id} className="flex items-center gap-2 font-body text-body-md">
                    <Icon name="check_circle" className="size-5 shrink-0 text-accent" />
                    <a href={`#${l.id}`} className="hover:underline">
                      {l.name}
                    </a>
                  </li>
                ))}
              </ul>
              <dl className="grid grid-cols-2 gap-4 pt-6 border-t border-on-primary/20">
                {aiData.metrics.slice(0, 2).map((m) => (
                  <div key={m.label} className="flex flex-col">
                    <dt className="font-body text-body-sm text-primary-container">{m.label}</dt>
                    <dd className="order-first font-headline text-title-lg tabular-nums">{m.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Service pillars */}
      <section id="lines" className="bg-surface-container-low py-section border-b border-outline-variant" aria-label="Service lines">
        <div className={`${CONTAINER} grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch`}>
          {DIGITAL_LINES.map((l) => (
            <article key={l.id} id={l.id} className="h-full p-8 rounded-lg bg-surface border border-outline-variant flex flex-col gap-5" aria-labelledby={`${l.id}-title`}>
              <div className="flex items-center justify-between gap-4">
                <span className={EYEBROW}>{LINE_UI[l.id].eyebrow}</span>
                <Icon name={LINE_UI[l.id].icon} className="size-7 text-primary" />
              </div>
              <h2 id={`${l.id}-title`} className="font-headline text-headline-sm text-on-surface">
                {l.name}
              </h2>
              <p className="font-headline text-title-lg text-on-surface">{l.title}</p>
              <p className="font-body text-body-md text-on-surface-variant">{l.line}</p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-outline-variant font-body text-body-sm text-on-surface">
                {l.points.map((p) => (
                  <li key={p} className="flex items-center gap-2">
                    <Icon name="check_circle" className="size-5 shrink-0 text-primary" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}

          <article id="training" className="h-full p-8 rounded-lg bg-surface border border-outline-variant flex flex-col justify-between gap-5" aria-labelledby="training-title">
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-4">
                <span className={EYEBROW}>{TRAINING.name}</span>
                <Icon name="school" className="size-7 text-primary" />
              </div>
              <h2 id="training-title" className="font-headline text-headline-sm text-on-surface">
                Corporate Training
              </h2>
              <p className="font-headline text-title-lg text-on-surface">{TRAINING.title}</p>
              <p className="font-body text-body-md text-on-surface-variant">{TRAINING.line}</p>
            </div>
            <div className="pt-4 border-t border-outline-variant">
              <a href={PRIME_LEARNING_URL} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
                Visit Prime Learning
                <Icon name="open_in_new" className="size-5" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          </article>
        </div>
      </section>

      <FaqSection items={DIGITAL_FAQ} title="Managed delivery, answered" id="digital-faq" tone="surface" />

      <CtaBand />
    </>
  );
}
