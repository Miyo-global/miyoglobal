import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Accordion, ButtonLink, CtaSlab, DossierCard, Eyebrow, PageHero } from "@/components/ui";
import { SCOPE_NOTE, type Service } from "@/content/employers";
import { CASES, CONTACT_EMAIL } from "@/content/site";
import { faqNode, pageGraph, serviceNode, type PageDef } from "@/lib/meta";

export const serviceDef = (s: Service): PageDef => ({
  path: `/employers/${s.slug}`,
  title: s.meta.title,
  description: s.meta.description,
  crumbs: [
    { name: "Employers", href: "/employers" },
    { name: s.name, href: `/employers/${s.slug}` },
  ],
  og: { title: s.name, eyebrow: "For employers" },
});

const pad = (i: number) => String(i + 1).padStart(2, "0");

/** One template for every employer service page; all copy comes from src/content/employers.ts. */
export function ServicePage({ service: s }: { service: Service }) {
  const def = serviceDef(s);
  const study = s.dossier ? CASES.find((c) => c.id === s.dossier) : undefined;
  const isSearch = s.slug === "executive-search";
  let n = 0;
  const idx = () => pad(n++);

  return (
    <>
      <JsonLd data={pageGraph(def, [serviceNode(def.path, s.name, s.summary), faqNode(def.path, s.faq)])} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...def.crumbs!]}
        eyebrow={s.eyebrow}
        title={
          <>
            {s.h1.before}
            <em>{s.h1.em}</em>
            {s.h1.after}
          </>
        }
        lead={s.lead}
        actions={
          <>
            <ButtonLink href="/employers/request-talent" data-event="cta_request_talent">
              Request talent
            </ButtonLink>
            <ButtonLink href="/employers" variant="ghost">
              All employer services
            </ButtonLink>
          </>
        }
        aside={
          <dl className="emp-glance" aria-label="At a glance">
            <div>
              <dt className="mono">Commercial model</dt>
              <dd>{s.commercial.map((c) => c.name).join(" · ")}</dd>
            </div>
            <div>
              <dt className="mono">Where</dt>
              <dd>India and the UAE</dd>
            </div>
            <div>
              <dt className="mono">Start with</dt>
              <dd>A brief, then a plan and ramp-up timelines</dd>
            </div>
            {s.ask && (
              <div>
                <dt className="mono">Scope</dt>
                <dd className="emp-scope">{SCOPE_NOTE}</dd>
              </div>
            )}
          </dl>
        }
      />

      <section className="section" aria-labelledby="emp-get">
        <div className="wrap grid split-4-8">
          <div>
            <Eyebrow index={idx()}>What you get</Eyebrow>
            <h2 id="emp-get" className="h2 emp-h2-narrow">
              What the engagement <em>covers.</em>
            </h2>
          </div>
          <ol className="emp-rows" role="list">
            {s.get.map((g, i) => (
              <li key={g.title} className="emp-row">
                <span className="mono emp-row-index">{pad(i)}</span>
                <h3 className="h3 emp-row-title">{g.title}</h3>
                <p className="muted emp-row-text">{g.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section ground-cool rule-top" aria-labelledby="emp-how">
        <div className="wrap">
          <div className="emp-how-head">
            <Eyebrow index={idx()}>{isSearch ? "Method" : "How it works"}</Eyebrow>
            <h2 id="emp-how" className="h2">
              {s.stepsTitle}
            </h2>
            {isSearch && <p className="lead">Each step is how we approach a search, not a promise of a particular result.</p>}
          </div>
          {s.twoWeeks && (
            <p className="emp-axis mono">
              <span>Request</span>
              <span className="emp-axis-line" aria-hidden="true" />
              <span>Live in about two weeks</span>
            </p>
          )}
          <ol className={`emp-steps emp-steps-${s.steps.length}`} role="list" aria-label={s.stepsTitle}>
            {s.steps.map((st, i) => (
              <li key={st.step} className="emp-step">
                <span className="mono emp-step-index">{pad(i)}</span>
                <h3 className="h4 emp-step-name">{st.step}</h3>
                <p className="emp-step-text">{st.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {isSearch && (
        <section className="section" aria-labelledby="emp-conf">
          <div className="wrap grid split-4-8">
            <div>
              <Eyebrow index={idx()}>Confidentiality</Eyebrow>
              <h2 id="emp-conf" className="h2 emp-h2-narrow">
                How a mandate is <em>handled.</em>
              </h2>
            </div>
            <div>
              <dl className="emp-conf">
                <div>
                  <dt className="h4">Your brief</dt>
                  <dd className="muted">
                    We treat a search mandate as confidential business information. What you send us is used to respond to you and to discuss the engagement, and is shared only within the MIYO
                    Global group entities and the email infrastructure that delivers it.
                  </dd>
                </div>
                <div>
                  <dt className="h4">Candidates</dt>
                  <dd className="muted">
                    Our approach is to contact candidates directly and discreetly, and to use their details for the search they were shared for. Recruitment-specific privacy terms may be
                    provided to candidates during the process.
                  </dd>
                </div>
                <div>
                  <dt className="h4">Your rights</dt>
                  <dd className="muted">
                    We do not sell personal data. Depending on where you are, you may have rights under India&apos;s DPDP Act, the EU/UK GDPR, or similar laws, including access, correction and
                    deletion: write to{" "}
                    <a className="link" href={`mailto:${CONTACT_EMAIL}`}>
                      {CONTACT_EMAIL}
                    </a>
                    .
                  </dd>
                </div>
              </dl>
              <p className="small muted emp-conf-note">
                The full terms are in our{" "}
                <Link className="link" href="/privacy-policy">
                  privacy policy
                </Link>
                .
              </p>
            </div>
          </div>
        </section>
      )}

      <section className={`section${isSearch ? " rule-top" : ""}`} aria-labelledby="emp-roles">
        <div className="wrap grid split-7-5 emp-roles-grid">
          <div>
            <Eyebrow index={idx()}>Typical roles</Eyebrow>
            <h2 id="emp-roles" className="h2">
              Who we hire
            </h2>
            <ul className="emp-roles" role="list">
              {s.roles.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            {s.rolesNote && <p className="small muted emp-roles-note">{s.rolesNote}</p>}
          </div>
          <div className="emp-commercial">
            <Eyebrow>Commercial model</Eyebrow>
            <h3 className="h3">How it is contracted</h3>
            <dl>
              {s.commercial.map((c) => (
                <div key={c.name}>
                  <dt className="mono">{c.name}</dt>
                  <dd>{c.text}</dd>
                </div>
              ))}
            </dl>
            <p className="small muted">Terms are agreed per engagement. We do not publish prices.</p>
            {s.ask && <p className="mono emp-scope-tag">{SCOPE_NOTE}</p>}
          </div>
        </div>
      </section>

      {study && (
        <section className="section rule-top" aria-labelledby="emp-proof">
          <div className="wrap">
            <Eyebrow index={idx()}>Proof</Eyebrow>
            <h2 id="emp-proof" className="h2 emp-proof-title">
              Delivered, and measured
            </h2>
            <DossierCard study={study} wide />
          </div>
        </section>
      )}

      <section className="section rule-top" aria-labelledby="emp-faq">
        <div className="wrap grid split-4-8">
          <div>
            <Eyebrow index={idx()}>Questions</Eyebrow>
            <h2 id="emp-faq" className="h2 emp-h2-narrow">
              {s.name}, <em>answered.</em>
            </h2>
          </div>
          <Accordion items={s.faq} />
        </div>
      </section>

      <CtaSlab
        title={`Brief us on ${/^[A-Z]{2}/.test(s.name) ? s.name : s.name.toLowerCase()}.`}
        text="Send a structured brief. We come back with a plan and ramp-up timelines, and you decide where to start."
        secondary={null}
      />
    </>
  );
}
