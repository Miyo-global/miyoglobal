import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Accordion, Arrow, ButtonLink, CtaSlab, Eyebrow, PageHero, ProofBand, SectionHeader, Timeline } from "@/components/ui";
import { ARCHITECTURE, COMPLIANCE_ROWS, HUB, PRIME_STAFFING_LINE } from "@/content/employers";
import { APPROACH_POINTS, EMPLOYER_FAQ, MODELS, PRIME_LEARNING_STAFFING_URL, PROCESS, PROOF } from "@/content/site";
import { defineMeta, faqNode, pageGraph, type PageDef } from "@/lib/meta";
import "@/styles/pages/employers.css";

const def: PageDef = {
  path: "/employers",
  title: HUB.meta.title,
  description: HUB.meta.description,
  crumbs: [{ name: "Employers", href: "/employers" }],
  og: { title: "Hire with an accountable partner", eyebrow: "For employers" },
  type: "CollectionPage",
};

export const metadata = defineMeta(def);

const cell = (v: string | readonly string[]) =>
  typeof v === "string" ? (
    v
  ) : (
    <ul className="emp-matrix-list" role="list">
      {v.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ul>
  );

export default function EmployersPage() {
  return (
    <>
      <JsonLd data={pageGraph(def, [faqNode(def.path, EMPLOYER_FAQ)])} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...def.crumbs!]}
        eyebrow="For employers"
        title={
          <>
            Hire with an <em>accountable partner.</em>
          </>
        }
        lead={HUB.lead}
        actions={
          <>
            <ButtonLink href="/employers/request-talent" data-event="cta_request_talent">
              Request talent
            </ButtonLink>
            <ButtonLink href="#models" variant="ghost">
              Compare engagement models
            </ButtonLink>
          </>
        }
        aside={
          <div className="emp-promise">
            <p className="mono emp-promise-label">How every engagement runs</p>
            <ul role="list">
              {APPROACH_POINTS.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        }
      />

      <section className="section" aria-labelledby="emp-arch">
        <div className="wrap">
          <SectionHeader id="emp-arch" eyebrow="How we hire" index="01" title={<>Three ways in, <em>one</em> partner.</>} lead="Pick the column that matches the problem. Every route starts with the same brief, and every engagement has named delivery ownership." split />
          <div className="emp-arch">
            {ARCHITECTURE.map((col, i) => (
              <div key={col.id} className="emp-arch-col">
                <p className="mono emp-arch-index">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="h3">{col.name}</h3>
                <p className="muted emp-arch-line">{col.line}</p>
                <ul className="emp-arch-links" role="list">
                  {col.links.map((l) => (
                    <li key={l.href + l.label}>
                      <Link href={l.href}>
                        <span>{l.label}</span>
                        <Arrow />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="models" className="section ground-cool rule-top" aria-labelledby="emp-models">
        <div className="wrap">
          <SectionHeader id="emp-models" eyebrow="Engagement models" index="02" title={<>Four models, <em>compared.</em></>} lead="Who manages the work and who owns the SLAs changes with the model. Prices are agreed per engagement and not published." split />
          <table className="emp-models">
            <caption className="sr-only">Engagement models compared by commercial unit, management, SLA ownership and best fit</caption>
            <thead>
              <tr>
                <th scope="col" className="mono">Model</th>
                <th scope="col" className="mono">Commercial unit</th>
                <th scope="col" className="mono">Who manages</th>
                <th scope="col" className="mono">Who owns SLAs</th>
                <th scope="col" className="mono">Best for</th>
              </tr>
            </thead>
            <tbody>
              {MODELS.map((m, i) => (
                <tr key={m.name}>
                  <th scope="row">
                    <div className="emp-models-name">
                      <span className="mono emp-models-index">{String(i + 1).padStart(2, "0")}</span>
                      <span className="emp-models-title">{m.name}</span>
                      <span className="emp-models-line">{m.line}</span>
                    </div>
                  </th>
                  <td data-label="Commercial unit">{m.unit}</td>
                  <td data-label="Who manages">{m.manages}</td>
                  <td data-label="Who owns SLAs">{m.slas}</td>
                  <td data-label="Best for">{m.bestFor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="section" aria-labelledby="emp-compliance">
        <div className="wrap grid split-4-8">
          <div>
            <Eyebrow index="03">Compliance</Eyebrow>
            <h2 id="emp-compliance" className="h2 emp-h2-narrow">
              Two entities, <em>named.</em>
            </h2>
            <p className="lead emp-compliance-lead">Who you contract with in each region, and the requirements engagements are run against.</p>
          </div>
          <div>
            <table className="emp-matrix">
              <caption className="sr-only">Compliance matrix for India and the UAE</caption>
              <thead>
                <tr>
                  <td />
                  <th scope="col" className="mono">India</th>
                  <th scope="col" className="mono">UAE</th>
                </tr>
              </thead>
              <tbody>
                {COMPLIANCE_ROWS.map((r) => (
                  <tr key={r.label}>
                    <th scope="row" className="mono">{r.label}</th>
                    <td data-label="India">{cell(r.india)}</td>
                    <td data-label="UAE">{cell(r.uae)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="emp-prime">
              {PRIME_STAFFING_LINE}{" "}
              <a className="link link-gold" href={PRIME_LEARNING_STAFFING_URL} target="_blank" rel="noopener">
                Prime Learning staff augmentation<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </p>
          </div>
        </div>
      </section>

      <section className="section on-navy" aria-labelledby="emp-process">
        <div className="wrap">
          <SectionHeader id="emp-process" eyebrow="Process" index="04" title={<>Source, vet, deploy, <em>manage.</em></>} lead="The same four steps run under every model, from a single role to a capability centre." split />
          <Timeline steps={PROCESS} variant="navy" axis={{ start: "Request", end: "Live in about two weeks" }} label="Source, vet, deploy, manage" />
        </div>
      </section>

      <section className="section" aria-labelledby="emp-proofs">
        <div className="wrap">
          <Eyebrow index="05">In numbers</Eyebrow>
          <h2 id="emp-proofs" className="sr-only">
            MIYO Global in numbers
          </h2>
          <ProofBand items={PROOF} label="MIYO Global in numbers" source="As stated across this site. Case-level results are on the case studies page." />
        </div>
      </section>

      <section className="section rule-top" aria-labelledby="emp-faq">
        <div className="wrap grid split-4-8">
          <div>
            <Eyebrow index="06">Questions</Eyebrow>
            <h2 id="emp-faq" className="h2 emp-h2-narrow">
              What buyers <em>ask first.</em>
            </h2>
          </div>
          <Accordion items={EMPLOYER_FAQ} />
        </div>
      </section>

      <CtaSlab />
    </>
  );
}
