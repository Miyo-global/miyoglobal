import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Accordion, ButtonLink, CtaSlab, DossierCard, Eyebrow, PageHero, RoleTable, SampleBadge, SectionHeader } from "@/components/ui";
import { INDUSTRIES, casesFor, modelsFor, type Industry } from "@/content/company";
import { defineMeta, faqNode, pageGraph, serviceNode, type PageDef } from "@/lib/meta";
import { sectorName } from "@/lib/jobs";
import { getBoard } from "@/server/job-board";
import "@/styles/pages/company.css";

export const industryDef = (ind: Industry): PageDef => ({
  path: `/industries/${ind.slug}`,
  title: ind.meta.title,
  description: ind.meta.description,
  crumbs: [
    { name: "Industries", href: "/industries" },
    { name: ind.short, href: `/industries/${ind.slug}` },
  ],
  og: { title: ind.name, eyebrow: "Industries" },
});

export const industryMeta = (ind: Industry) => defineMeta(industryDef(ind));

const ROLE_LIMIT = 6;

/** One template for the four published industry pages (spec 6.5). */
export async function IndustryPage({ industry: ind }: { industry: Industry }) {
  const def = industryDef(ind);
  const { jobs } = await getBoard();
  const related = jobs.filter((j) => j.sector === ind.slug);
  const shown = related.slice(0, ROLE_LIMIT);
  const models = modelsFor(ind.models);
  const cases = casesFor(ind.cases);
  const others = INDUSTRIES.filter((i) => i.slug !== ind.slug);
  const sectorHref = `/jobs/sector/${ind.slug}`;

  return (
    <>
      <JsonLd data={pageGraph(def, [serviceNode(def.path, `${ind.name} staffing`, ind.meta.description), faqNode(def.path, ind.faq)])} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...def.crumbs!]}
        eyebrow={ind.hero.eyebrow}
        title={
          <>
            {ind.hero.title[0]}
            <em>{ind.hero.title[1]}</em>
          </>
        }
        lead={ind.pain}
        actions={
          <>
            <ButtonLink href="/employers/request-talent" data-event="cta_request_talent">
              Request talent
            </ButtonLink>
            <ButtonLink href={sectorHref} variant="ghost">
              {sectorName(ind.slug)} roles
            </ButtonLink>
          </>
        }
        aside={
          <dl className="co-hero-index">
            <div>
              <dt className="mono">Sector</dt>
              <dd>{ind.index} / 04</dd>
            </div>
            <div>
              <dt className="mono">Open roles {related.some((j) => j.isSample) && <SampleBadge />}</dt>
              <dd>{related.length}</dd>
            </div>
            <div>
              <dt className="mono">Models that fit</dt>
              <dd>{models.length}</dd>
            </div>
          </dl>
        }
      />

      <section className="section" aria-labelledby="co-changes">
        <div className="wrap grid split-4-8">
          <div>
            <Eyebrow index="01">What changes</Eyebrow>
            <h2 id="co-changes" className="h2">
              What changes in this sector
            </h2>
          </div>
          <ol className="co-statements">
            {ind.changes.map((c, i) => (
              <li key={c.title}>
                <span className="mono co-statements-n">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h3 className="h4">{c.title}</h3>
                  <p className="muted">{c.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section rule-top" aria-labelledby="co-roles">
        <div className="wrap grid split-5-7">
          <div>
            <Eyebrow index="02">Roles we hire</Eyebrow>
            <h2 id="co-roles" className="h2">
              Example roles
            </h2>
            <p className="lead co-gap">{ind.deliver ? "Titles we hire for in this sector. Your brief sets the exact role." : ind.hero.lead}</p>
          </div>
          <ul className="co-roles">
            {ind.roles.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section rule-top" aria-labelledby="co-models">
        <div className="wrap">
          <SectionHeader index="03" eyebrow="Engagement models" id="co-models" title="Models that fit" link={{ href: "/employers", label: "Compare all four models" }} split />
          <ol className="co-models">
            {models.map((m, i) => (
              <li key={m.name}>
                <span className="mono co-models-n">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="h3">{m.name}</h3>
                <p>{m.line}</p>
                <p className="mono small co-models-meta">
                  {m.unit} · {m.manages}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {cases.length > 0 ? (
        <section className="section rule-top" aria-labelledby="co-proof">
          <div className="wrap">
            <SectionHeader index="04" eyebrow="Case dossier" id="co-proof" title="Delivered in this sector" link={{ href: "/case-studies", label: "All case studies" }} split />
            <div className={`grid co-dossiers${cases.length > 1 ? " grid-2" : ""}`}>
              {cases.map((c) => (
                <DossierCard key={c.id} study={c} link={`/case-studies#${c.id}`} wide={cases.length === 1} />
              ))}
            </div>
          </div>
        </section>
      ) : (
        ind.deliver && (
          <section className="section rule-top" aria-labelledby="co-proof">
            <div className="wrap grid split-5-7">
              <div>
                <Eyebrow index="04">How we deliver</Eyebrow>
                <h2 id="co-proof" className="h2">
                  {ind.deliver.name}
                </h2>
              </div>
              <div className="co-deliver">
                <p className="lead">{ind.deliver.line}</p>
                <ul className="rule-list">
                  {ind.deliver.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )
      )}

      <section className="section rule-top" aria-labelledby="co-jobs">
        <div className="wrap">
          <SectionHeader index="05" eyebrow="Open roles" id="co-jobs" title={`${sectorName(ind.slug)} roles`} link={{ href: sectorHref, label: `All ${sectorName(ind.slug)} roles` }} split />
          {shown.length > 0 ? (
            <>
              <RoleTable jobs={shown} caption={`Open ${sectorName(ind.slug)} roles`} showSector={false} />
              {related.length > shown.length && (
                <p className="small muted co-gap">
                  Showing {shown.length} of {related.length}.{" "}
                  <Link className="link" href={sectorHref}>
                    See every {sectorName(ind.slug)} role
                  </Link>
                </p>
              )}
            </>
          ) : (
            <div className="co-empty">
              <p>No {sectorName(ind.slug)} roles are open right now.</p>
              <p className="muted">
                <Link className="link" href="/candidates/register">
                  Register your CV
                </Link>{" "}
                and we will contact you when a matching role opens.
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="section rule-top" aria-labelledby="co-faq">
        <div className="wrap grid split-4-8">
          <div>
            <Eyebrow index="06">FAQ</Eyebrow>
            <h2 id="co-faq" className="h2">
              Questions buyers ask
            </h2>
          </div>
          <Accordion items={ind.faq} />
        </div>
      </section>

      <nav className="section-tight rule-top" aria-label="Other industries">
        <div className="wrap co-others">
          <p className="mono co-others-label">Other industries</p>
          <ul>
            {others.map((o) => (
              <li key={o.slug}>
                <Link href={`/industries/${o.slug}`}>
                  <span className="mono">{o.index}</span>
                  <span>{o.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <CtaSlab title={`Hiring in ${ind.short}?`} text="Send a brief for one role or a whole team. We come back with a plan and ramp-up timelines, fast." />
    </>
  );
}
