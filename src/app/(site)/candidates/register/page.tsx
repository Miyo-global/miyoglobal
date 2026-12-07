import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { FileDrop } from "@/components/ui/FileDrop";
import { SmartForm } from "@/components/ui/SmartForm";
import { Consent, CtaSlab, Eyebrow, FormField, FraudNotice, Honeypot, PageHero, Select, StagingFormBanner, TextArea } from "@/components/ui";
import { REGISTER_COPY, REGISTER_PAGE } from "@/content/jobs";
import { CONTACT_EMAIL } from "@/content/site";
import { LEVELS, SECTORS } from "@/lib/jobs";
import { defineMeta, pageGraph } from "@/lib/meta";
import "@/styles/pages/jobs.css";

export const metadata = defineMeta(REGISTER_PAGE);

export default function RegisterPage() {
  return (
    <>
      <JsonLd data={pageGraph(REGISTER_PAGE)} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...REGISTER_PAGE.crumbs!]}
        eyebrow="Candidates · Register"
        title={
          <>
            Register once, <em>hear first.</em>
          </>
        }
        lead={REGISTER_COPY.lead}
      />
      <section className="section">
        <div className="wrap grid split-4-8 jobs-form-layout">
          <div className="stack-lg jobs-form-aside">
            <div className="stack">
              <Eyebrow>How we use your details</Eyebrow>
              <ul role="list" className="rule-list small">
                {REGISTER_COPY.dataUse.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
              <p className="small muted">
                Read the{" "}
                <Link className="link" href="/privacy-policy">
                  privacy policy
                </Link>{" "}
                or email{" "}
                <a className="link" href={`mailto:${CONTACT_EMAIL}`}>
                  {CONTACT_EMAIL}
                </a>{" "}
                with any question about your data.
              </p>
            </div>
            <FraudNotice />
          </div>
          <div className="jobs-form-main">
            <h2 className="h3">Your details</h2>
            <p className="small muted jobs-senior-note">{REGISTER_COPY.seniorNote}</p>
            <StagingFormBanner />
            <SmartForm
              endpoint="/api/candidate"
              submitLabel="Register"
              hidden={{ kind: "register" }}
              success={{ title: "You are registered", text: "Thank you. A recruiter will contact you when a role fits your experience." }}
            >
              <Honeypot />
              <FormField name="name" label="Full name" required autoComplete="name" maxLength={120} />
              <FormField name="email" type="email" label="Email" required autoComplete="email" maxLength={160} />
              <Select name="level" label="Current role level" options={LEVELS.map((l) => ({ value: l.slug, label: l.name }))} />
              <Select name="sector" label="Preferred sector" options={SECTORS.map((s) => ({ value: s.slug, label: s.name }))} />
              <FormField name="location" label="Where you want to work" hint="A city, country or Remote." autoComplete="address-level2" maxLength={120} full />
              <TextArea name="note" label="Current role, in a line or two" rows={3} maxLength={2000} hint="Useful if you are skipping the CV." />
              <FileDrop label="CV" />
              <Consent>
                I agree that MIYO Global may use these details to contact me about suitable roles, as described in the{" "}
                <Link className="link" href="/privacy-policy">
                  privacy policy
                </Link>
                .
              </Consent>
            </SmartForm>
          </div>
        </div>
      </section>
      <CtaSlab title="Prefer to browse first?" text="See the roles we are hiring for now and apply to any of them directly." primary={{ href: "/jobs", label: "Search jobs" }} secondary={{ href: "/candidates/resources", label: "Candidate tips" }} />
    </>
  );
}
