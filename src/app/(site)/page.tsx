import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { FaqSection } from "@/components/marketing/FaqSection";
import { BTN_ACCENT, BTN_PRIMARY, BTN_SECONDARY, CONTAINER, EYEBROW, H2, TEXT_LINK } from "@/components/marketing/styles";
import { SitePhoto } from "@/components/marketing/SitePhoto";
import { Icon, type IconName } from "@/components/ui/Icon";
import { PHOTOS } from "@/content/photos";
import { APPROACH_POINTS, CASES, CTA_LINE, DEPLOY_CLAIM, HERO_LEAD, HOME_FAQ, INDIA_HUBS, OFFICES, POSITIONING, PROCESS, PROOF, WHY } from "@/content/site";
import { defineMeta, faqNode, pageGraph, type PageDef } from "@/lib/meta";

const def: PageDef = {
  path: "/",
  // 54 characters
  title: "MIYO Global | Enterprise Staffing in India and the UAE",
  // 156 characters
  description: "Enterprise staffing and managed digital delivery from Hyderabad and Ras Al Khaimah: GCC build-outs, tech talent and specialist teams live in about two weeks.",
  og: { title: "Build teams that own outcomes.", eyebrow: "Enterprise staffing · India & the UAE" },
};

export const metadata = defineMeta(def);

const CAPABILITY_CHIPS = [
  "GCC & Captive Centres",
  "IT & Technology Staffing",
  "Executive Search",
  "High-Volume Hiring",
  "Healthcare & Clinical Staffing",
  "AI Data Services",
  "Localization",
  "Trust & Safety",
  "Corporate Training",
];

const LINES: { title: string; text: string; icon: IconName; iconBox: string; points: string[]; href: string; cta: string; primary: boolean }[] = [
  {
    title: "Staffing Solutions",
    text: "From single specialists to full GCC build-outs, we source, vet, and deploy teams that plug into your operations.",
    icon: "corporate_fare",
    iconBox: "bg-primary-container text-primary",
    points: ["GCC & Captive Centres", "IT & Technology Staffing", "Executive Search", "High-Volume & Lateral", "Healthcare & Clinical Staffing", "Surge & Contract"],
    href: "/staffing-solutions",
    cta: "Explore staffing",
    primary: true,
  },
  {
    title: "Digital Solutions",
    text: "Managed delivery for the digital work behind global products: AI data, multilingual localization, trust & safety, and enterprise training.",
    icon: "memory",
    iconBox: "bg-accent-container text-on-accent-container",
    points: ["AI Data Services", "Localization & Multilingual", "Trust & Safety Operations", "Healthcare AI Data", "Corporate Training", "Quality & LQA Programs"],
    href: "/digital-solutions",
    cta: "Explore digital",
    primary: false,
  },
];

const WHY_ICONS: IconName[] = ["bolt", "verified_user", "badge", "gavel"];

const hq = OFFICES.find((o) => o.slug === "hyderabad")!;
const uae = OFFICES.find((o) => o.slug === "ras-al-khaimah")!;

export default function HomePage() {
  return (
    <>
      <JsonLd data={pageGraph(def, [faqNode(def.path, HOME_FAQ)])} />

      {/* Hero */}
      <section className="bg-surface py-section lg:py-section-lg border-b border-outline-variant" aria-labelledby="home-title">
        <div className={`${CONTAINER} grid grid-cols-1 lg:grid-cols-12 gap-12 items-center`}>
          <div className="lg:col-span-6 flex flex-col gap-6">
            <span className={EYEBROW}>{POSITIONING}</span>
            <h1 id="home-title" className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
              Build teams that own outcomes
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">{HERO_LEAD}</p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link href="/contact" data-event="cta_lets_talk" className={BTN_PRIMARY}>
                Get started
              </Link>
              <Link href="/staffing-solutions" className={BTN_SECONDARY}>
                Explore staffing solutions
              </Link>
            </div>
          </div>

          {/* Hero photo with the delivery footprint panel below it. */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <SitePhoto src={PHOTOS.homeHero.src} alt={PHOTOS.homeHero.alt} ratio="video" priority />
            <div className="rounded-lg border border-outline-variant bg-primary text-on-primary p-6 flex flex-col gap-6">
              <div className="flex items-center justify-between gap-4">
                <p className="font-label text-label-sm uppercase text-accent">Where we deliver</p>
                <Icon name="public" className="size-6 text-accent" />
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="flex flex-col gap-1">
                  <dt className="font-label text-label-sm uppercase text-primary-container">{hq.region}</dt>
                  <dd className="font-headline text-title-lg">{hq.city}</dd>
                </div>
                <div className="flex flex-col gap-1">
                  <dt className="font-label text-label-sm uppercase text-primary-container">{uae.region}</dt>
                  <dd className="font-headline text-title-lg">{uae.city}</dd>
                </div>
                <div className="sm:col-span-2 flex flex-col gap-2">
                  <dt className="font-label text-label-sm uppercase text-primary-container">India tech hubs</dt>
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
              </dl>
              <p className="flex items-center gap-2 pt-5 border-t border-on-primary/20 font-body text-body-md">
                <Icon name="schedule" className="size-5 shrink-0 text-accent" />
                {DEPLOY_CLAIM}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Key metrics */}
      <section className="bg-surface-container-low py-12 border-b border-outline-variant" aria-labelledby="home-metrics">
        <div className={CONTAINER}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <h2 id="home-metrics" className={EYEBROW}>
              Talent · Delivery · Capability
            </h2>
            <p className="font-label text-label-md text-on-surface">India &amp; UAE Delivery Hubs</p>
          </div>
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {PROOF.map((p) => (
              <div key={p.label} className="p-6 rounded-lg bg-surface border border-outline-variant flex flex-col gap-1">
                <dt className="font-body text-body-sm text-on-surface-variant">
                  {p.label}
                  {p.label === "Delivery regions" ? " (India & UAE)" : ""}
                </dt>
                <dd className="order-first font-headline text-headline-md text-on-surface tabular-nums">
                  {p.value}
                  {p.suffix}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Capabilities we build */}
      <section className="bg-surface py-12 border-b border-outline-variant" aria-labelledby="home-capabilities">
        <div className={CONTAINER}>
          <h2 id="home-capabilities" className={`${EYEBROW} mb-5`}>
            Capabilities we build
          </h2>
          <ul className="flex flex-wrap gap-3">
            {CAPABILITY_CHIPS.map((c) => (
              <li key={c} className="px-4 py-2 rounded-DEFAULT bg-surface-container-low border border-outline-variant font-label text-label-md text-on-surface">
                {c}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Two service lines */}
      <section className="bg-surface py-section border-b border-outline-variant" aria-labelledby="home-lines">
        <div className={CONTAINER}>
          <div className="max-w-2xl mb-12 flex flex-col gap-3">
            <span className={EYEBROW}>What we do</span>
            <h2 id="home-lines" className={H2}>
              Two service lines, one accountable partner
            </h2>
            <p className="font-body text-body-lg text-on-surface-variant text-pretty">
              Staffing solutions to build and scale your teams, backed by managed digital delivery when you need work done, not just seats filled.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            {LINES.map((l) => (
              <article key={l.title} className="h-full flex flex-col justify-between gap-8 p-8 rounded-lg bg-surface border border-outline-variant">
                <div className="flex flex-col gap-5">
                  <div className={`w-12 h-12 rounded-md flex items-center justify-center ${l.iconBox}`}>
                    <Icon name={l.icon} className="size-7" />
                  </div>
                  <header className="flex flex-col gap-2">
                    <h3 className="font-headline text-headline-sm text-on-surface">{l.title}</h3>
                    <p className="font-body text-body-md text-on-surface-variant">{l.text}</p>
                  </header>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-5 border-t border-outline-variant">
                    {l.points.map((p) => (
                      <li key={p} className="flex items-center gap-2 font-body text-body-sm text-on-surface">
                        <Icon name="check_circle" className="size-5 shrink-0 text-primary" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <footer>
                  <Link href={l.href} className={l.primary ? BTN_PRIMARY : BTN_SECONDARY}>
                    {l.cta}
                    <Icon name="arrow_forward" className="size-5" />
                  </Link>
                </footer>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Why MIYO */}
      <section className="bg-surface-container-low py-section border-b border-outline-variant" aria-labelledby="home-why">
        <div className={`${CONTAINER} grid grid-cols-1 lg:grid-cols-12 gap-12 items-start`}>
          <div className="lg:col-span-5 flex flex-col gap-4">
            <span className={EYEBROW}>Why MIYO</span>
            <h2 id="home-why" className={H2}>
              Execution-first, not advisory-heavy
            </h2>
            <p className="font-body text-body-lg text-on-surface-variant text-pretty">We own delivery, not just recommendations. Built by operators who have run this at scale.</p>
            <div className="mt-4 p-6 rounded-lg bg-primary text-on-primary flex flex-col gap-2">
              <span className="font-label text-label-sm uppercase text-accent">Speed on demand</span>
              <p className="font-headline text-title-lg text-on-primary">Specialist teams deployed in about two weeks, not months.</p>
            </div>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 items-stretch">
            {WHY.map((w, i) => (
              <div key={w.title} className="h-full p-6 rounded-lg bg-surface border border-outline-variant flex flex-col gap-2">
                <Icon name={WHY_ICONS[i]} className="size-7 text-primary" />
                <h3 className="font-headline text-title-lg text-on-surface">{w.title}</h3>
                <p className="font-body text-body-md text-on-surface-variant">{w.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How we deliver */}
      <section className="bg-surface py-section border-b border-outline-variant" aria-labelledby="home-deliver">
        <div className={CONTAINER}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center mb-12">
            <div className="lg:col-span-6 flex flex-col gap-3">
              <span className={EYEBROW}>How we deliver</span>
              <h2 id="home-deliver" className={H2}>
                Sourced, vetted, deployed, managed
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">Named delivery ownership at every stage, from targeted sourcing to human-in-the-loop QA.</p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3" aria-label="Our approach">
                {APPROACH_POINTS.map((a) => (
                  <li key={a} className="flex items-start gap-2.5 font-body text-body-md text-on-surface">
                    <Icon name="check_circle" className="size-5 shrink-0 mt-0.5 text-primary" />
                    <span>{a}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-6">
              <SitePhoto src={PHOTOS.homeDelivery.src} alt={PHOTOS.homeDelivery.alt} ratio="video" />
            </div>
          </div>

          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {PROCESS.map((p, i) => (
              <li key={p.step} className="h-full p-6 rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-3">
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-on-primary font-label text-label-sm" aria-hidden="true">
                  {i + 1}
                </span>
                <h3 className="font-headline text-title-lg text-on-surface">{p.step}</h3>
                <p className="font-body text-body-sm text-on-surface-variant">{p.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Proof */}
      <section className="bg-surface-container-low py-section border-b border-outline-variant" aria-labelledby="home-proof">
        <div className={CONTAINER}>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="flex flex-col gap-2">
              <span className={EYEBROW}>Proof</span>
              <h2 id="home-proof" className={H2}>
                Delivered, not promised
              </h2>
            </div>
            <Link href="/case-studies" className={TEXT_LINK}>
              See all case studies
              <Icon name="arrow_forward" className="size-5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {CASES.map((c) => (
              <article key={c.id} className="h-full p-8 rounded-lg bg-surface border border-outline-variant flex flex-col justify-between gap-6" aria-labelledby={`home-case-${c.id}`}>
                <div className="flex flex-col gap-3">
                  <h3 id={`home-case-${c.id}`} className={EYEBROW}>
                    {c.sector}
                  </h3>
                  <p className="font-body text-body-md text-on-surface">{c.summary}</p>
                </div>
                <dl className="grid grid-cols-3 gap-4 pt-6 border-t border-outline-variant">
                  {c.metrics.map((m) => (
                    <div key={m.label} className="flex flex-col">
                      <dt className="font-body text-body-sm text-on-surface-variant">{m.label}</dt>
                      <dd className="order-first font-headline text-title-lg text-on-surface tabular-nums">{m.value}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        </div>
      </section>

      <FaqSection items={HOME_FAQ} title="Questions, answered" id="home-faq" tone="surface" />

      {/* Referral banner + final CTA */}
      <section className="bg-surface py-section" aria-label="Refer talent or start a conversation">
        <div className={`${CONTAINER} grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch`}>
          <div className="lg:col-span-5 p-8 rounded-lg bg-surface-container-low border border-outline-variant flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-3">
              <span className={EYEBROW}>Referral program</span>
              <h2 className="font-headline text-headline-sm text-on-surface">Refer talent. Earn ₹15,000.</h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Refer a candidate for an open MIYO Global mandate. When they are hired and onboarded, you earn a ₹15,000 referral reward under our published policy.
              </p>
            </div>
            <div>
              <Link href="/referrals" className={TEXT_LINK}>
                View open mandates &amp; refer
                <Icon name="arrow_forward" className="size-5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 p-8 lg:p-10 rounded-lg bg-primary text-on-primary flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-3">
              <h2 className="font-headline text-headline-md-mobile lg:text-headline-md text-on-primary">Ready to build your team?</h2>
              <p className="font-body text-body-lg text-primary-container max-w-prose">{CTA_LINE}</p>
            </div>
            <div>
              <Link href="/contact" data-event="cta_lets_talk" className={BTN_ACCENT}>
                Let&apos;s Talk
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
