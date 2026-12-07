import { JsonLd } from "@/components/JsonLd";
import { Breadcrumb, Eyebrow } from "@/components/company/Breadcrumb";
import { CtaBand } from "@/components/company/CtaBand";
import { PersonCard } from "@/components/company/PersonCard";
import { Icon } from "@/components/ui/Icon";
import { APPROACH_POINTS, COMPLIANCE_INDIA, OFFICES, PEOPLE } from "@/content/site";
import { defineMeta, pageGraph, personNode, type PageDef } from "@/lib/meta";

const def: PageDef = {
  path: "/about",
  title: "About MIYO Global: Operators Who Have Lived It at Scale",
  description: "MIYO Global is an enterprise staffing and digital delivery company founded by veteran operators, with hubs in Hyderabad, India and Ras Al Khaimah, UAE.",
  crumbs: [{ name: "About", href: "/about" }],
  og: { title: "Operators who have lived it at scale", eyebrow: "About" },
  type: "AboutPage",
};

export const metadata = defineMeta(def);

const STORY = [
  "MIYO Global is an enterprise staffing and digital delivery company founded by veteran operators. We know the process because we have run it in leading organisations.",
  "Enterprises and staffing partners hand us their hardest roles and their digital operations. We find the right people, prove them out, and put them to work inside your process. You keep the client and the brand.",
] as const;

const leaders = PEOPLE.filter((p) => p.group === "leadership");
const advisors = PEOPLE.filter((p) => p.group === "advisor");
const india = OFFICES.find((o) => o.countryCode === "IN")!;
const uae = OFFICES.find((o) => o.countryCode === "AE")!;

export default function AboutPage() {
  const people = [
    ...leaders.map((p) => personNode(p.name, p.role.replace(" · ", ", "), p.bio, "worksFor")),
    ...advisors.map((p) => personNode(p.name, p.role.replace(" · ", ", "), p.bio, "affiliation")),
  ];
  return (
    <>
      <JsonLd data={pageGraph(def, people)} />

      <section className="bg-surface py-section border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <Breadcrumb current="About" />
            <Eyebrow>Who we are</Eyebrow>
            <h1 className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance">Operators who have lived it at scale</h1>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose">{STORY[0]}</p>
          </div>
          <div className="lg:col-span-5 p-8 rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-4">
            <Eyebrow>Our approach</Eyebrow>
            <h2 className="font-headline text-headline-sm text-on-surface">We carry the delivery</h2>
            <p className="font-body text-body-sm text-on-surface-variant">{STORY[1]}</p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-4 border-t border-outline-variant font-body text-body-sm text-on-surface">
              {APPROACH_POINTS.map((p) => (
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
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="max-w-2xl mb-10 flex flex-col gap-2">
            <Eyebrow>Our presence</Eyebrow>
            <h2 id="about-presence" className="font-headline text-headline-lg-mobile lg:text-headline-md text-on-surface">
              Two delivery hubs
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
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="max-w-2xl mb-10 flex flex-col gap-2">
            <Eyebrow>Leadership</Eyebrow>
            <h2 id="about-leaders" className="font-headline text-headline-lg-mobile lg:text-headline-md text-on-surface">
              The people accountable for delivery
            </h2>
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 items-stretch">
            {leaders.map((p) => (
              <li key={p.name}>
                <PersonCard person={p} />
              </li>
            ))}
          </ul>

          <h2 id="about-advisors" className="mb-6 font-label text-label-sm uppercase text-on-surface-variant">
            Domain advisors
          </h2>
          <ul aria-labelledby="about-advisors" className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch mb-10">
            {advisors.map((p) => (
              <li key={p.name}>
                <PersonCard person={p} />
              </li>
            ))}
          </ul>

          <p className="p-6 rounded-lg bg-surface-container-low border border-outline-variant font-body text-body-sm text-on-surface-variant">
            <strong className="text-on-surface">Full compliance shield.</strong> {COMPLIANCE_INDIA.join(", ")}. India: Miyo Global Private Limited. UAE: Prime Assets Education &amp; Training Ltd., operating as
            Prime Learning.
          </p>
        </div>
      </section>

      <CtaBand />
    </>
  );
}
