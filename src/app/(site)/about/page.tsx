import { JsonLd } from "@/components/JsonLd";
import { CtaSlab, Eyebrow, OfficeCard, PageHero, PersonCard } from "@/components/ui";
import { ABOUT_STORY } from "@/content/company";
import { APPROACH_POINTS, COMPLIANCE_INDIA, ENTITIES, OFFICES, PEOPLE, PROCESS, WHY } from "@/content/site";
import { defineMeta, pageGraph, personNode, type PageDef } from "@/lib/meta";
import "@/styles/pages/company.css";

const def: PageDef = {
  path: "/about",
  title: "About MIYO Global: Operators Who Have Lived It at Scale",
  description: "MIYO Global is an enterprise staffing and digital delivery company founded by veteran operators, with hubs in Hyderabad, India and Ras Al Khaimah, UAE.",
  crumbs: [{ name: "About", href: "/about" }],
  og: { title: "Operators who have lived it at scale", eyebrow: "About" },
  type: "AboutPage",
};

export const metadata = defineMeta(def);

const leaders = PEOPLE.filter((p) => p.group === "leadership");
const advisors = PEOPLE.filter((p) => p.group === "advisor");
const manage = PROCESS.find((p) => p.step === "Manage")!;
const accountability = WHY.find((w) => w.title === "End-to-end accountability")!;

export default function AboutPage() {
  const people = [...leaders.map((p) => personNode(p.name, p.role.replace(" · ", ", "), p.bio, "worksFor")), ...advisors.map((p) => personNode(p.name, p.role.replace(" · ", ", "), p.bio, "affiliation"))];
  return (
    <>
      <JsonLd data={pageGraph(def, people)} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...def.crumbs!]}
        eyebrow="About MIYO Global"
        title={
          <>
            Operators who have <em>lived it at scale</em>
          </>
        }
        lead={ABOUT_STORY[0]}
      />

      <section className="section" aria-labelledby="co-story">
        <div className="wrap grid split-4-8">
          <div>
            <Eyebrow index="01">The story</Eyebrow>
            <h2 id="co-story" className="h2">
              We carry the delivery
            </h2>
          </div>
          <div className="co-story">
            <p className="co-story-lede">{ABOUT_STORY[1]}</p>
            <dl className="co-story-facts">
              <div>
                <dt className="mono">Lines of business</dt>
                <dd>Staffing Solutions · Digital Solutions</dd>
              </div>
              <div>
                <dt className="mono">Delivery hubs</dt>
                <dd>India &amp; the UAE</dd>
              </div>
              <div>
                <dt className="mono">Way of working</dt>
                <dd>Sourced · Vetted · Managed</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className="section rule-top" aria-labelledby="co-approach">
        <div className="wrap grid split-4-8">
          <div>
            <Eyebrow index="02">Our approach</Eyebrow>
            <h2 id="co-approach" className="h2">
              Six commitments, <em>in plain words</em>
            </h2>
          </div>
          <div className="stack-lg">
            <ol className="co-points">
              {APPROACH_POINTS.map((p, i) => (
                <li key={p}>
                  <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                  <span>{p}</span>
                </li>
              ))}
            </ol>
            <dl className="co-why">
              {WHY.map((w) => (
                <div key={w.title}>
                  <dt className="h4">{w.title}</dt>
                  <dd className="muted">{w.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="section rule-top" aria-labelledby="co-governed">
        <div className="wrap grid split-4-8">
          <div>
            <Eyebrow index="03">Governance</Eyebrow>
            <h2 id="co-governed" className="h2">
              How we are governed
            </h2>
          </div>
          <dl className="co-facts">
            <div>
              <dt className="mono">Delivery ownership</dt>
              <dd>
                {accountability.text} {manage.text}
              </dd>
            </div>
            <div>
              <dt className="mono">Compliance · India</dt>
              <dd>
                <ul className="co-inline">
                  {COMPLIANCE_INDIA.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </dd>
            </div>
            <div>
              <dt className="mono">Legal entities</dt>
              <dd>{ENTITIES}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="section rule-top" aria-labelledby="co-leaders">
        <div className="wrap grid split-4-8">
          <div>
            <Eyebrow index="04">Leadership</Eyebrow>
            <h2 id="co-leaders" className="h2">
              The people accountable for delivery
            </h2>
          </div>
          <div className="stack-lg">
            <div className="co-people">
              {leaders.map((p) => (
                <PersonCard key={p.name} person={p} />
              ))}
            </div>
            <div>
              <h2 className="mono co-label co-advisors-title">Domain advisors</h2>
              <div className="co-people co-people-2">
                {advisors.map((p) => (
                  <PersonCard key={p.name} person={p} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section rule-top" aria-labelledby="co-hubs">
        <div className="wrap grid split-4-8">
          <div>
            <Eyebrow index="05">Our presence</Eyebrow>
            <h2 id="co-hubs" className="h2">
              Two delivery hubs
            </h2>
          </div>
          <div className="grid grid-2 co-offices">
            {OFFICES.map((o) => (
              <OfficeCard key={o.slug} office={o} />
            ))}
          </div>
        </div>
      </section>

      <CtaSlab />
    </>
  );
}
