import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { FileDrop } from "@/components/ui/FileDrop";
import { SmartForm } from "@/components/ui/SmartForm";
import { Consent, CtaSlab, Eyebrow, FormField, Honeypot, PageHero, SectionHeader, StagingFormBanner, TextArea, Timeline } from "@/components/ui";
import { CAREERS_COPY, CAREERS_PAGE } from "@/content/jobs";
import { WHY } from "@/content/site";
import { defineMeta, pageGraph } from "@/lib/meta";
import "@/styles/pages/jobs.css";

export const metadata = defineMeta(CAREERS_PAGE);

export default function CareersPage() {
  return (
    <>
      <JsonLd data={pageGraph(CAREERS_PAGE)} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Careers", href: "/careers" }]}
        eyebrow="Careers at MIYO"
        title={
          <>
            Do the work that <em>gets delivered.</em>
          </>
        }
        lead={CAREERS_COPY.lead}
        actions={
          <Link href="#register-interest" className="btn btn-primary">
            <span>Register your interest</span>
          </Link>
        }
      />

      <section className="section" aria-labelledby="why-title">
        <div className="wrap grid split-4-8">
          <SectionHeader id="why-title" eyebrow="Why MIYO" title={<>How we <em>work.</em></>} lead="The principles we run client engagements on are the ones you would work by." />
          <ol role="list" className="jobs-steps">
            {WHY.map((w, i) => (
              <li key={w.title} className="jobs-step">
                <span className="mono jobs-step-index">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="h4">{w.title}</h3>
                <p className="muted">{w.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section ground-cool" aria-labelledby="hiring-title">
        <div className="wrap stack-lg">
          <SectionHeader id="hiring-title" eyebrow="Our own hiring" title="How hiring at MIYO works" lead={CAREERS_COPY.noOpenings} split />
          <Timeline steps={CAREERS_COPY.hiringSteps} label="How hiring at MIYO works" />
        </div>
      </section>

      <section className="section" id="register-interest" aria-labelledby="interest-title">
        <div className="wrap grid split-4-8 jobs-form-layout">
          <div className="stack">
            <Eyebrow>Register interest</Eyebrow>
            <h2 id="interest-title" className="h2">
              Tell us about <em>you.</em>
            </h2>
            <p className="muted">Applying to a client role instead? Search open roles on the</p>
            <Link href="/jobs" className="link link-gold">
              jobs board
            </Link>
          </div>
          <div className="jobs-form-main">
            <StagingFormBanner />
            <SmartForm
              endpoint="/api/candidate"
              submitLabel="Register interest"
              hidden={{ kind: "careers", sector: "MIYO team" }}
              success={{ title: "Thank you for your interest", text: "We will contact you when a role on our own team fits your experience." }}
            >
              <Honeypot />
              <FormField name="name" label="Full name" required autoComplete="name" maxLength={120} />
              <FormField name="email" type="email" label="Email" required autoComplete="email" maxLength={160} />
              <FormField name="location" label="Where you are based" autoComplete="address-level2" maxLength={120} full />
              <TextArea name="note" label="The work you want to do with us" rows={4} maxLength={2000} />
              <FileDrop label="CV" />
              <Consent>
                I agree that MIYO Global may use these details to contact me about roles on its team, as described in the{" "}
                <Link className="link" href="/privacy-policy">
                  privacy policy
                </Link>
                .
              </Consent>
            </SmartForm>
          </div>
        </div>
      </section>

      <CtaSlab title="Looking for a client role?" text="Most of the roles we hire for are with the enterprises we work with. Search them, or register your CV." primary={{ href: "/jobs", label: "Search jobs" }} secondary={{ href: "/candidates/register", label: "Register your CV" }} />
    </>
  );
}
