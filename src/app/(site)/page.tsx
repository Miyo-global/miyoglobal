import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { FaqSection } from "@/components/marketing/FaqSection";
import { BTN_ACCENT, BTN_PRIMARY, BTN_SECONDARY, CONTAINER, EYEBROW, H2, TEXT_LINK } from "@/components/marketing/styles";
import { SitePhoto } from "@/components/marketing/SitePhoto";
import { Icon, type IconName } from "@/components/ui/Icon";
import { photo } from "@/cms/photo";
import { casesSection, companySection, homeSection, photosSection } from "@/cms/sections";
import { cmsMeta, faqNode, pageGraph, type PageDef } from "@/lib/meta";
import { getContent } from "@/server/cms";

const def: PageDef = {
  path: "/",
  // 54 characters
  title: "MIYO Global | Enterprise Staffing in India and the UAE",
  // 156 characters
  description: "Enterprise staffing and managed digital delivery from Hyderabad and Ras Al Khaimah: GCC build-outs, tech talent and specialist teams live in about two weeks.",
  og: { title: "Build teams that own outcomes.", eyebrow: "Enterprise staffing · India & the UAE" },
};

export async function generateMetadata() {
  return cmsMeta(def, (await getContent(homeSection)).seo);
}

/** Layout for the two service lines; the words come from Site content > Home. */
const LINE_UI: { icon: IconName; iconBox: string; href: string; primary: boolean }[] = [
  { icon: "corporate_fare", iconBox: "bg-primary-container text-primary", href: "/staffing-solutions", primary: true },
  { icon: "memory", iconBox: "bg-accent-container text-on-accent-container", href: "/digital-solutions", primary: false },
];

const WHY_ICONS: IconName[] = ["bolt", "verified_user", "badge", "gavel"];


export default async function HomePage() {
  const [c, company, cases, photos] = await Promise.all([getContent(homeSection), getContent(companySection), getContent(casesSection), getContent(photosSection)]);
  const heroPhoto = photo("homeHero", photos.homeHero);
  const deliveryPhoto = photo("homeDelivery", photos.homeDelivery);
  const lines = c.lines.items.slice(0, LINE_UI.length).map((l, i) => ({ ...l, ...LINE_UI[i] }));
  return (
    <>
      <JsonLd data={pageGraph({ ...def, title: c.seo.title, description: c.seo.description }, [faqNode(def.path, c.faq)])} />

      {/* Hero */}
      <section className="relative overflow-hidden bg-surface pt-section pb-12 lg:pt-section-lg lg:pb-16" aria-labelledby="home-title">
        <div aria-hidden="true" className="pointer-events-none absolute -top-40 right-0 h-[560px] w-[760px] rounded-full bg-accent/10 blur-3xl" />
        <div className={`${CONTAINER} relative grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center`}>
          <div className="lg:col-span-6 flex flex-col gap-6">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low px-3 py-1.5 font-label text-label-sm text-on-surface">
              <span aria-hidden="true" className="size-2 rounded-full bg-accent" />
              {c.hero.badge}
            </span>
            <h1 id="home-title" className="font-headline text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
              {c.hero.title}
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">{c.hero.lead}</p>
            <ul className="flex flex-col gap-3" aria-label="What we deliver">
              {c.hero.points.map((p) => (
                <li key={p} className="flex items-center gap-3 font-body text-body-md text-on-surface">
                  <Icon name="check_circle" className="size-5 shrink-0 text-accent" />
                  {p}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link href="/contact" data-event="cta_lets_talk" className={BTN_PRIMARY}>
                {c.hero.primaryCta}
              </Link>
              <Link href="/staffing-solutions" className={BTN_SECONDARY}>
                {c.hero.secondaryCta}
              </Link>
            </div>
            <p className="font-body text-body-sm text-on-surface-variant">{c.hero.note}</p>
          </div>

          <div className="lg:col-span-6">
            <div className="relative px-2 pt-16 pb-14 sm:px-6 sm:pt-6 sm:pb-8">
              <div className="relative overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low shadow-xl aspect-[4/3]">
                <Image src={heroPhoto.src} alt={heroPhoto.alt} fill priority placeholder={typeof heroPhoto.src === "string" ? "empty" : "blur"} sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
              </div>
              <div className="absolute left-0 top-0 flex max-w-[10rem] flex-col gap-1 rounded-lg bg-primary p-3 sm:max-w-[13rem] sm:p-4 text-on-primary shadow-lg">
                <Icon name="translate" className="hidden size-5 text-accent sm:block" />
                <p className="font-headline text-headline-sm tabular-nums">{c.hero.statValue}</p>
                <p className="font-body text-body-sm text-primary-container">{c.hero.statLabel}</p>
              </div>
              <div className="absolute bottom-0 right-0 flex max-w-[16rem] items-center gap-3 rounded-lg border border-outline-variant bg-surface p-3.5 shadow-lg">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/15">
                  <Icon name="schedule" className="size-5 text-on-surface" />
                </span>
                <p className="font-body text-body-sm text-on-surface">{c.hero.deployClaim}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Delivery locations strip (no client logos are published) */}
        <div className={`${CONTAINER} relative mt-12 lg:mt-16`}>
          <div className="flex flex-col items-center gap-5 border-t border-outline-variant pt-8 md:flex-row md:justify-between">
            <p className="font-label text-label-sm uppercase text-on-surface-variant">{c.hero.citiesLabel}</p>
            <ul className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 md:gap-x-10">
              {[...company.indiaHubs, "Ras Al Khaimah"].map((city) => (
                <li key={city} className="font-headline text-title-lg text-on-surface-variant">
                  {city}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Key metrics */}
      <section className="bg-surface-container-low py-12 border-b border-outline-variant" aria-labelledby="home-metrics">
        <div className={CONTAINER}>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <h2 id="home-metrics" className={EYEBROW}>
              {c.metrics.eyebrow}
            </h2>
            <p className="font-label text-label-md text-on-surface">{c.metrics.aside}</p>
          </div>
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {c.metrics.items.map((p) => (
              <div key={p.label} className="p-6 rounded-lg bg-surface border border-outline-variant flex flex-col gap-1">
                <dt className="font-body text-body-sm text-on-surface-variant">{p.label}</dt>
                <dd className="order-first font-headline text-headline-md text-on-surface tabular-nums">{p.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Capabilities we build */}
      <section className="bg-surface py-12 border-b border-outline-variant" aria-labelledby="home-capabilities">
        <div className={CONTAINER}>
          <h2 id="home-capabilities" className={`${EYEBROW} mb-5`}>
            {c.capabilities.title}
          </h2>
          <ul className="flex flex-wrap gap-3">
            {c.capabilities.chips.map((chip) => (
              <li key={chip} className="px-4 py-2 rounded-DEFAULT bg-surface-container-low border border-outline-variant font-label text-label-md text-on-surface">
                {chip}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Two service lines */}
      <section className="bg-surface py-section border-b border-outline-variant" aria-labelledby="home-lines">
        <div className={CONTAINER}>
          <div className="max-w-2xl mb-12 flex flex-col gap-3">
            <span className={EYEBROW}>{c.lines.eyebrow}</span>
            <h2 id="home-lines" className={H2}>
              {c.lines.title}
            </h2>
            <p className="font-body text-body-lg text-on-surface-variant text-pretty">{c.lines.lead}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            {lines.map((l) => (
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
            <span className={EYEBROW}>{c.why.eyebrow}</span>
            <h2 id="home-why" className={H2}>
              {c.why.title}
            </h2>
            <p className="font-body text-body-lg text-on-surface-variant text-pretty">{c.why.lead}</p>
            <div className="mt-4 p-6 rounded-lg bg-primary text-on-primary flex flex-col gap-2">
              <span className="font-label text-label-sm uppercase text-accent">{c.why.calloutEyebrow}</span>
              <p className="font-headline text-title-lg text-on-primary">{c.why.calloutText}</p>
            </div>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 items-stretch">
            {c.why.items.map((w, i) => (
              <div key={w.title} className="h-full p-6 rounded-lg bg-surface border border-outline-variant flex flex-col gap-2">
                <Icon name={WHY_ICONS[i % WHY_ICONS.length]} className="size-7 text-primary" />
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
              <span className={EYEBROW}>{c.deliver.eyebrow}</span>
              <h2 id="home-deliver" className={H2}>
                {c.deliver.title}
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">{c.deliver.lead}</p>
            </div>
            <div className="lg:col-span-6">
              <SitePhoto src={deliveryPhoto.src} alt={deliveryPhoto.alt} ratio="video" />
            </div>
          </div>

          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {c.deliver.steps.map((p, i) => (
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
              <span className={EYEBROW}>{c.proof.eyebrow}</span>
              <h2 id="home-proof" className={H2}>
                {c.proof.title}
              </h2>
            </div>
            <Link href="/case-studies" className={TEXT_LINK}>
              {c.proof.link}
              <Icon name="arrow_forward" className="size-5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {cases.cases.slice(0, 3).map((cs) => (
              <article key={cs.id} className="h-full p-8 rounded-lg bg-surface border border-outline-variant flex flex-col justify-between gap-6" aria-labelledby={`home-case-${cs.id}`}>
                <div className="flex flex-col gap-3">
                  <h3 id={`home-case-${cs.id}`} className={EYEBROW}>
                    {cs.sector}
                  </h3>
                  <p className="font-body text-body-md text-on-surface">{cs.summary}</p>
                </div>
                <dl className="grid grid-cols-3 gap-4 pt-6 border-t border-outline-variant">
                  {cs.metrics.map((m) => (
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

      <FaqSection items={c.faq} title={c.faqTitle} id="home-faq" tone="surface" />

      {/* Referral banner + final CTA */}
      <section className="bg-surface py-section" aria-label="Refer talent or start a conversation">
        <div className={`${CONTAINER} grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch`}>
          <div className="lg:col-span-5 p-8 rounded-lg bg-surface-container-low border border-outline-variant flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-3">
              <span className={EYEBROW}>{c.referral.eyebrow}</span>
              <h2 className="font-headline text-headline-sm text-on-surface">{c.referral.title}</h2>
              <p className="font-body text-body-md text-on-surface-variant">{c.referral.text}</p>
            </div>
            <div>
              <Link href="/referrals" className={TEXT_LINK}>
                {c.referral.link}
                <Icon name="arrow_forward" className="size-5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 p-8 lg:p-10 rounded-lg bg-primary text-on-primary flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-3">
              <h2 className="font-headline text-headline-md-mobile lg:text-headline-md text-on-primary">{c.closing.title}</h2>
              <p className="font-body text-body-lg text-primary-container max-w-prose">{c.closing.text}</p>
            </div>
            <div>
              <Link href="/contact" data-event="cta_lets_talk" className={BTN_ACCENT}>
                {c.closing.button}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
