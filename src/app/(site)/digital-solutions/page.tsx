import { JsonLd } from "@/components/JsonLd";
import { Accordion, ButtonLink, CtaSlab, DossierCard, Eyebrow, PageHero, SectionHeader } from "@/components/ui";
import { DIGITAL } from "@/content/employers";
import { CASES, DIGITAL_LINES, PRIME_LEARNING_URL, TRAINING } from "@/content/site";
import { defineMeta, faqNode, pageGraph, serviceNode, type PageDef } from "@/lib/meta";
import "@/styles/pages/employers.css";

const def: PageDef = {
  path: "/digital-solutions",
  title: DIGITAL.meta.title,
  description: DIGITAL.meta.description,
  crumbs: [{ name: "Digital solutions", href: "/digital-solutions" }],
  og: { title: "Managed digital delivery", eyebrow: "Digital solutions" },
};

export const metadata = defineMeta(def);

const study = CASES.find((c) => c.id === "ai-data")!;

export default function DigitalSolutionsPage() {
  return (
    <>
      <JsonLd
        data={pageGraph(def, [
          ...DIGITAL_LINES.map((l) => {
            const node = serviceNode(def.path, l.name, l.line);
            return { ...node, "@id": node["@id"].replace(/#service$/, `#${l.id}`) };
          }),
          faqNode(def.path, DIGITAL.faq),
        ])}
      />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...def.crumbs!]}
        eyebrow="Digital solutions · Managed delivery"
        title={
          <>
            Managed delivery for your <em>digital operations.</em>
          </>
        }
        lead={DIGITAL.lead}
        actions={
          <>
            <ButtonLink href="/employers/request-talent" data-event="cta_request_talent">
              Request talent
            </ButtonLink>
            <ButtonLink href="#lines" variant="ghost">
              See the service lines
            </ButtonLink>
          </>
        }
        aside={
          <dl className="emp-glance emp-glance-big" aria-label="Digital delivery at a glance">
            <div>
              <dt className="mono">Languages in digital delivery</dt>
              <dd className="emp-glance-num">120+</dd>
            </div>
            <div>
              <dt className="mono">Service lines</dt>
              <dd>{DIGITAL_LINES.map((l) => l.name).join(" · ")}</dd>
            </div>
          </dl>
        }
      />

      <section id="lines" className="section" aria-labelledby="emp-lines">
        <div className="wrap">
          <SectionHeader id="emp-lines" eyebrow="Service lines" index="01" title={<>Beyond seats, <em>the work.</em></>} lead="Each line runs as a managed service: our people, inside your platform, with human review and QA at every step." split />
          <div className="emp-lines">
            {DIGITAL_LINES.map((l, i) => (
              <article key={l.id} id={l.id} className="emp-line">
                <div className="emp-line-head">
                  <p className="mono emp-line-index">
                    {String(i + 1).padStart(2, "0")} · {l.name}
                  </p>
                  <h3 className="h3">{l.title}</h3>
                </div>
                <p className="emp-line-text">{l.line}</p>
                <ul className="emp-line-points" role="list" aria-label={`${l.name}: what we cover`}>
                  {l.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section rule-top" aria-labelledby="emp-dossier">
        <div className="wrap">
          <Eyebrow index="02">Proof</Eyebrow>
          <h2 id="emp-dossier" className="h2 emp-proof-title">
            Accuracy held, <em>daily.</em>
          </h2>
          <DossierCard study={study} wide />
        </div>
      </section>

      <section id="training" className="section ground-cool rule-top" aria-labelledby="emp-training">
        <div className="wrap grid split-5-7 emp-training">
          <div>
            <Eyebrow index="03">{TRAINING.name}</Eyebrow>
            <h2 id="emp-training" className="h2">
              {TRAINING.title}
            </h2>
          </div>
          <div className="emp-training-body">
            <p className="lead">{TRAINING.line}</p>
            <ButtonLink href={PRIME_LEARNING_URL} variant="secondary" arrow>
              Visit Prime Learning<span className="sr-only"> (opens in a new tab)</span>
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="section rule-top" aria-labelledby="emp-faq">
        <div className="wrap grid split-4-8">
          <div>
            <Eyebrow index="04">Questions</Eyebrow>
            <h2 id="emp-faq" className="h2 emp-h2-narrow">
              Managed delivery, <em>answered.</em>
            </h2>
          </div>
          <Accordion items={DIGITAL.faq} />
        </div>
      </section>

      <CtaSlab title="Scope a managed pod." text="Start with a pilot role, a managed pod, or a GCC conversation. We come back with a plan and ramp-up timelines, fast." />
    </>
  );
}
