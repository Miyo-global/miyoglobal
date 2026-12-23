import { JsonLd } from "@/components/JsonLd";
import { Breadcrumb, Eyebrow } from "@/components/company/Breadcrumb";
import { CtaBand } from "@/components/company/CtaBand";
import { PersonCard } from "@/components/company/PersonCard";
import { Icon } from "@/components/ui/Icon";
import { aboutSection, companySection, leadershipSection, officesSection } from "@/cms/sections";
import type { Person } from "@/content/site";
import { cmsMeta, pageGraph, personNode, type PageDef } from "@/lib/meta";
import { getContent } from "@/server/cms";

const def: PageDef = {
  path: "/about",
  title: "About MIYO Global: Operators Who Have Lived It at Scale",
  description: "MIYO Global is an enterprise staffing and digital delivery company founded by veteran operators, with hubs in Hyderabad, India and Ras Al Khaimah, UAE.",
  crumbs: [{ name: "About", href: "/about" }],
  og: { title: "Operators who have lived it at scale", eyebrow: "About" },
  type: "AboutPage",
};

export async function generateMetadata() {
  return cmsMeta(def, (await getContent(aboutSection)).seo);
}

export default async function AboutPage() {
  const [c, company, { offices }, { people: team }] = await Promise.all([getContent(aboutSection), getContent(companySection), getContent(officesSection), getContent(leadershipSection)]);
  const leaders = team.map((p) => ({ ...p, group: "leadership" }) as Person);
  const india = offices.find((o) => o.countryCode === "IN") ?? offices[0];
  const uae = offices.find((o) => o.countryCode === "AE") ?? offices[1];
  const people = leaders.map((p) => personNode(p.name, p.role.replace(" · ", ", "), p.bio, "worksFor"));
  return (
    <>
      <JsonLd data={pageGraph({ ...def, title: c.seo.title, description: c.seo.description }, people)} />

      <section className="bg-surface py-section border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-5 xl:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <Breadcrumb current="About" />
            <Eyebrow>{c.hero.eyebrow}</Eyebrow>
            <h1 className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance">{c.hero.title}</h1>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose">{c.hero.lead}</p>
          </div>
          <div className="lg:col-span-5 p-8 rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-4">
            <Eyebrow>{c.approach.eyebrow}</Eyebrow>
            <h2 className="font-headline text-headline-sm text-on-surface">{c.approach.title}</h2>
            <p className="font-body text-body-sm text-on-surface-variant">{c.approach.text}</p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-4 border-t border-outline-variant font-body text-body-sm text-on-surface">
              {c.approach.points.map((p) => (
                <li key={p} className="flex items-center gap-2">
                  <Icon name="check_circle" className="size-5 shrink-0 text-primary" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="bg-surface-container-low py-section border-b border-outline-variant" aria-labelledby="about-presence">
        <div className="max-w-7xl mx-auto px-5 xl:px-10">
          <div className="max-w-2xl mb-10 flex flex-col gap-2">
            <Eyebrow>{c.presence.eyebrow}</Eyebrow>
            <h2 id="about-presence" className="font-headline text-headline-lg-mobile lg:text-headline-md text-on-surface">
              {c.presence.title}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[india, uae].map((o) => (
              <article key={o.slug} className="p-8 rounded-lg bg-surface border border-outline-variant flex flex-col gap-3">
                <Eyebrow>{o.region}</Eyebrow>
                <h3 className="font-headline text-headline-sm text-on-surface">{o.city}</h3>
                <address className="not-italic font-body text-body-md text-on-surface-variant">{o.address}</address>
                <p className="font-body text-body-sm text-on-surface-variant">{o.covers}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-surface py-section border-b border-outline-variant" aria-labelledby="about-leaders">
        <div className="max-w-7xl mx-auto px-5 xl:px-10">
          <div className="max-w-2xl mb-10 flex flex-col gap-2">
            <Eyebrow>{c.leaders.eyebrow}</Eyebrow>
            <h2 id="about-leaders" className="font-headline text-headline-lg-mobile lg:text-headline-md text-on-surface">
              {c.leaders.title}
            </h2>
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 items-stretch">
            {leaders.map((p) => (
              <li key={p.name}>
                <PersonCard person={p} />
              </li>
            ))}
          </ul>

          <p className="p-6 rounded-lg bg-surface-container-low border border-outline-variant font-body text-body-sm text-on-surface-variant">
            <strong className="text-on-surface">{c.leaders.complianceTitle}</strong> {company.complianceIndia.join(", ")}. {c.leaders.complianceText}
          </p>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
