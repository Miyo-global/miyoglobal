import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumb } from "@/components/marketing/Breadcrumb";
import { CtaBand } from "@/components/marketing/CtaBand";
import { FaqSection } from "@/components/marketing/FaqSection";
import { BTN_PRIMARY, CONTAINER, EYEBROW, TEXT_LINK } from "@/components/marketing/styles";
import { SitePhoto } from "@/components/marketing/SitePhoto";
import { Icon, type IconName } from "@/components/ui/Icon";
import { photo } from "@/cms/photo";
import { companySection, digitalSection, photosSection } from "@/cms/sections";
import { cmsMeta, faqNode, pageGraph, serviceNode, type PageDef } from "@/lib/meta";
import { getContent } from "@/server/cms";

const def: PageDef = {
  path: "/digital-solutions",
  title: "AI Data, Localization and Trust and Safety | MIYO Global",
  description: "Managed digital delivery from India and the UAE: AI data services, localization in 120+ languages, healthcare AI review, trust and safety, and training.",
  crumbs: [{ name: "Digital Solutions", href: "/digital-solutions" }],
  og: { title: "Managed digital delivery", eyebrow: "Digital solutions" },
};

export async function generateMetadata() {
  return cmsMeta(def, (await getContent(digitalSection)).seo);
}

const LINE_ICON: Record<string, IconName> = { "ai-data": "dataset", localization: "translate", "healthcare-ai": "health_and_safety" };


export default async function DigitalSolutionsPage() {
  const [c, company, photos] = await Promise.all([getContent(digitalSection), getContent(companySection), getContent(photosSection)]);
  const hero = photo("digital", photos.digital);
  return (
    <>
      <JsonLd
        data={pageGraph({ ...def, title: c.seo.title, description: c.seo.description }, [
          ...c.lines.map((l) => {
            const node = serviceNode(def.path, l.name, l.line);
            return { ...node, "@id": node["@id"].replace(/#service$/, `#${l.id}`) };
          }),
          faqNode(def.path, c.faq),
        ])}
      />

      {/* Hero */}
      <section className="bg-surface py-section border-b border-outline-variant" aria-labelledby="digital-title">
        <div className={`${CONTAINER} grid grid-cols-1 lg:grid-cols-12 gap-12 items-center`}>
          <div className="lg:col-span-7 flex flex-col gap-5">
            <Breadcrumb current="Digital Solutions" />
            <span className={EYEBROW}>{c.hero.eyebrow}</span>
            <h1 id="digital-title" className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance">
              {c.hero.title}
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">{c.hero.lead}</p>
            <div className="pt-2">
              <Link href="/contact" data-event="cta_lets_talk" className={BTN_PRIMARY}>
                {c.hero.cta}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <SitePhoto src={hero.src} alt={hero.alt} ratio="4/3" priority />
          </div>
        </div>
      </section>

      {/* Service pillars */}
      <section id="lines" className="bg-surface-container-low py-section border-b border-outline-variant" aria-label="Service lines">
        <div className={`${CONTAINER} grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch`}>
          {c.lines.map((l) => (
            <article key={l.id} id={l.id} className="h-full p-8 rounded-lg bg-surface border border-outline-variant flex flex-col gap-5" aria-labelledby={`${l.id}-title`}>
              <div className="flex items-center justify-between gap-4">
                <span className={EYEBROW}>{l.eyebrow}</span>
                <Icon name={LINE_ICON[l.id] ?? "dataset"} className="size-7 text-primary" />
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
                <span className={EYEBROW}>{c.training.eyebrow}</span>
                <Icon name="school" className="size-7 text-primary" />
              </div>
              <h2 id="training-title" className="font-headline text-headline-sm text-on-surface">
                {c.training.name}
              </h2>
              <p className="font-headline text-title-lg text-on-surface">{c.training.title}</p>
              <p className="font-body text-body-md text-on-surface-variant">{c.training.line}</p>
            </div>
            <div className="pt-4 border-t border-outline-variant">
              <a href={company.primeLearningUrl} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
                {c.training.link}
                <Icon name="open_in_new" className="size-5" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          </article>
        </div>
      </section>

      <FaqSection items={c.faq} title={c.faqTitle} id="digital-faq" tone="surface" />

      <CtaBand />
    </>
  );
}
