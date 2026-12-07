import type { Metadata } from "next";
import { FileDrop } from "@/components/ui/FileDrop";
import { SmartForm } from "@/components/ui/SmartForm";
import { Tabs } from "@/components/ui/Tabs";
import {
  Accordion, ButtonLink, Callout, Consent, CtaSlab, DossierCard, Eyebrow, FormField, FraudNotice, Honeypot, InsightCard, Ladder, OfficeCard, PageHero, PersonCard, ProofBand, RoleCard, RoleTable, RouteArc, SampleBadge, SearchBox, SectionHeader, Select, Skeleton, StatBand, TextArea, Timeline,
} from "@/components/ui";
import { CASES, HOME_FAQ, OFFICES, PEOPLE, PROCESS, PROOF } from "@/content/site";
import { getBoard } from "@/server/job-board";

// Component review sheet. Excluded from sitemaps, noindex everywhere; delete before the redesign PR merges.
export const metadata: Metadata = { title: { absolute: "Design review | MIYO Global" }, robots: { index: false, follow: false } };

export default async function DesignPage() {
  const board = await getBoard();
  return (
    <>
      <PageHero crumbs={[{ name: "Home", href: "/" }, { name: "Design", href: "/_design" }]} eyebrow="Design system" title={<>Components, <em>one set.</em></>} lead="Every component in src/components/ui, on paper and on navy." actions={<><ButtonLink href="/employers/request-talent">Primary</ButtonLink><ButtonLink href="/jobs" variant="secondary">Secondary</ButtonLink><ButtonLink href="/about" variant="ghost">Ghost link</ButtonLink></>} />
      <section className="section"><div className="wrap stack-lg">
        <SectionHeader eyebrow="Section header" index="01" title={<>A headline that <em>reads well.</em></>} lead="Lead paragraph explaining the section in one or two lines." link={{ href: "/", label: "Optional link" }} split />
        <ProofBand items={PROOF} label="Proof" source="As stated across this site." />
        <StatBand items={[{ value: "11", label: "Physicians" }, { value: "2 wks", label: "Request to live" }]} />
        <SearchBox count={board.jobs.length} />
        <RoleTable jobs={board.jobs.slice(0, 4)} caption="Roles" />
        <div className="grid grid-3">{board.jobs.slice(0, 3).map((j) => <RoleCard key={j.id} job={j} />)}</div>
        <Timeline steps={PROCESS} axis={{ start: "Request", end: "Live in about two weeks" }} label="Process" />
        <Ladder rungs={[{ name: "Pilot role", text: "One role.", commit: "One role", keep: "The hire", href: "/" }, { name: "Managed pod", text: "A pod.", commit: "A pod", keep: "Outcomes", href: "/" }, { name: "GCC conversation", text: "A centre.", commit: "A plan", keep: "The centre", href: "/" }]} />
        <div className="grid grid-2"><DossierCard study={CASES[0]} /><DossierCard study={CASES[1]} /></div>
        <DossierCard study={CASES[2]} wide />
        <div className="grid grid-3">{PEOPLE.slice(0, 3).map((p) => <PersonCard key={p.name} person={p} />)}</div>
        <div className="grid grid-2">{OFFICES.map((o) => <OfficeCard key={o.slug} office={o} />)}</div>
        <RouteArc />
        <div className="grid grid-3"><InsightCard href="/blog" title="What is a GCC, and when should you build one?" category="GCC" date="1 Dec 2026" minutes={6} excerpt="Excerpt." /><InsightCard href="/insights/salary-guide" title="Salary guide" sample /></div>
        <Accordion items={HOME_FAQ.slice(0, 3)} />
        <FraudNotice />
        <Callout title="Info" tone="info"><p>Callout body.</p></Callout>
        <p>Badge <SampleBadge /></p>
        <Skeleton />
        <Tabs label="Demo" tabs={[{ id: "a", label: "Tab one", panel: <p>One</p> }, { id: "b", label: "Tab two", panel: <p>Two</p> }]} />
        <SmartForm endpoint="/api/contact" submitLabel="Send" success={{ title: "Thanks", text: "Done" }} hidden={{ kind: "general" }}>
          <Honeypot /><FormField name="name" label="Name" required autoComplete="name" /><FormField name="email" type="email" label="Work email" required /><Select name="hiringType" label="Hiring type" options={[{ value: "permanent", label: "Permanent" }]} /><TextArea name="message" label="Message" required /><FileDrop /><Consent>I agree.</Consent>
        </SmartForm>
      </div></section>
      <section className="section on-navy"><div className="wrap stack-lg"><Eyebrow>On navy</Eyebrow><h2 className="h2">Navy <em>section</em></h2><Timeline steps={PROCESS} variant="navy" axis={{ start: "Request", end: "Live" }} label="Process" /><SearchBox count={board.jobs.length} onNavy idPrefix="n" /><RouteArc onNavy /><ButtonLink href="/" variant="on-navy">Primary on navy</ButtonLink></div></section>
      <CtaSlab />
    </>
  );
}
