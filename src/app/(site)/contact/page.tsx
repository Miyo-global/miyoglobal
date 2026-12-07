import { JsonLd } from "@/components/JsonLd";
import { ButtonLink, CtaSlab, Eyebrow, FormField, FraudNotice, Honeypot, OfficeCard, PageHero, Select, StagingFormBanner, TextArea } from "@/components/ui";
import { SmartForm } from "@/components/ui/SmartForm";
import { Tabs } from "@/components/ui/Tabs";
import { BRIEF_HIRING_TYPES, BRIEF_LOCATIONS } from "@/content/company";
import { CONTACT_EMAIL, OFFICES } from "@/content/site";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import "@/styles/pages/company.css";

const def: PageDef = {
  path: "/contact",
  title: "Contact MIYO Global: Hire Talent, Find Work, Ask Us",
  description: "Send a hiring brief, register as a candidate, or ask a general question. Email staffing@miyoglobal.com or visit our Hyderabad and Ras Al Khaimah offices.",
  crumbs: [{ name: "Contact", href: "/contact" }],
  og: { title: "Tell us what you need", eyebrow: "Contact" },
  type: "ContactPage",
};

export const metadata = defineMeta(def);

const hire = (
  <div className="co-panel">
    <div className="co-panel-intro">
      <h2 className="h3">Send a hiring brief</h2>
      <p className="muted">A role, a pod, a GCC or a digital programme. We come back with a plan and ramp-up timelines.</p>
    </div>
    <SmartForm endpoint="/api/contact" hidden={{ kind: "brief" }} submitLabel="Send brief" event="brief_submit" success={{ title: "Brief received", text: "Thank you. We will reply from staffing@miyoglobal.com with a plan and ramp-up timelines." }}>
      <Honeypot />
      <FormField id="b-name" name="name" label="Your name" required autoComplete="name" maxLength={120} />
      <FormField id="b-email" name="email" type="email" label="Work email" required autoComplete="email" maxLength={160} />
      <FormField id="b-company" name="company" label="Company" autoComplete="organization" maxLength={160} />
      <FormField id="b-role" name="role" label="Role or capability" required full maxLength={200} hint="For example: three data engineers, or a GCC leadership team." />
      <Select id="b-hiringType" name="hiringType" label="Hiring type" options={BRIEF_HIRING_TYPES} />
      <FormField id="b-headcount" name="headcount" label="Headcount" maxLength={40} />
      <Select id="b-location" name="location" label="Location" options={BRIEF_LOCATIONS} />
      <FormField id="b-timeline" name="timeline" label="Timeline" maxLength={120} />
      <TextArea id="b-message" name="message" label="Anything else" rows={4} />
    </SmartForm>
  </div>
);

const candidates = (
  <div className="co-panel">
    <div className="co-panel-intro">
      <h2 className="h3">Looking for work?</h2>
      <p className="muted">Candidate enquiries go through the job board and CV registration, so your details reach the right recruiter.</p>
    </div>
    <ul className="co-cand-links">
      <li>
        <p className="mono co-label">See open roles</p>
        <ButtonLink href="/jobs" variant="primary" data-event="cta_search_jobs">
          Search jobs
        </ButtonLink>
      </li>
      <li>
        <p className="mono co-label">No matching role yet</p>
        <ButtonLink href="/candidates/register" variant="secondary">
          Register your CV
        </ButtonLink>
      </li>
    </ul>
    <FraudNotice />
  </div>
);

const general = (
  <div className="co-panel">
    <div className="co-panel-intro">
      <h2 className="h3">A general question</h2>
      <p className="muted">Partnerships, press or anything else. Keep it short; we reply by email.</p>
    </div>
    <SmartForm endpoint="/api/contact" hidden={{ kind: "general" }} submitLabel="Send message" success={{ title: "Message received", text: "Thank you. We will reply from staffing@miyoglobal.com." }}>
      <Honeypot />
      <FormField id="g-name" name="name" label="Your name" required autoComplete="name" maxLength={120} />
      <FormField id="g-email" name="email" type="email" label="Email" required autoComplete="email" maxLength={160} />
      <FormField id="g-company" name="company" label="Company" autoComplete="organization" maxLength={160} full />
      <TextArea id="g-message" name="message" label="Message" required rows={5} />
    </SmartForm>
  </div>
);

export default function ContactPage() {
  return (
    <>
      <JsonLd data={pageGraph(def)} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...def.crumbs!]}
        eyebrow="Contact"
        title={
          <>
            Tell us <em>what you need</em>
          </>
        }
        lead="Hiring, looking for work, or something else: pick the tab that fits and we will route it."
      />

      <section className="section-tight" aria-label="Contact forms">
        <div className="wrap grid split-8-4 co-contact">
          <div>
            <StagingFormBanner />
            <Tabs
              label="What would you like to do?"
              tabs={[
                { id: "hire", label: "Hire talent", panel: hire },
                { id: "candidates", label: "Candidates", panel: candidates },
                { id: "general", label: "General", panel: general },
              ]}
            />
          </div>
          <aside className="co-contact-aside" aria-labelledby="co-reach">
            <Eyebrow>Direct</Eyebrow>
            <h2 id="co-reach" className="h3">
              Write to us
            </h2>
            <p>
              <a className="link co-email" href={`mailto:${CONTACT_EMAIL}`}>
                {CONTACT_EMAIL}
              </a>
            </p>
            <p className="small muted">For hiring, candidate and general enquiries alike.</p>
            {OFFICES.map((o) => (
              <OfficeCard key={o.slug} office={o} />
            ))}
          </aside>
        </div>
      </section>

      <CtaSlab title="Prefer to start with a role?" text="Browse open roles, or send a brief for one role or a whole team." primary={{ href: "/employers/request-talent", label: "Request talent" }} secondary={{ href: "/jobs", label: "Search jobs" }} />
    </>
  );
}
