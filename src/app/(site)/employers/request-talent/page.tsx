import { JsonLd } from "@/components/JsonLd";
import { SmartForm } from "@/components/ui/SmartForm";
import { CtaSlab, Eyebrow, FormField, Honeypot, PageHero, Select, StagingFormBanner, TextArea } from "@/components/ui";
import { BRIEF } from "@/content/employers";
import { OFFICES } from "@/content/site";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import "@/styles/pages/employers.css";

const def: PageDef = {
  path: "/employers/request-talent",
  title: BRIEF.meta.title,
  description: BRIEF.meta.description,
  crumbs: [
    { name: "Employers", href: "/employers" },
    { name: "Request talent", href: "/employers/request-talent" },
  ],
  og: { title: "Request talent", eyebrow: "For employers" },
  type: "ContactPage",
};

export const metadata = defineMeta(def);

export default function RequestTalentPage() {
  return (
    <>
      <JsonLd data={pageGraph(def)} />
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, ...def.crumbs!]}
        eyebrow="Request talent"
        title={
          <>
            Tell us what you need to <em>build.</em>
          </>
        }
        lead={BRIEF.lead}
      />

      <section className="section emp-brief-section" aria-labelledby="emp-brief">
        <div className="wrap grid split-7-5 emp-brief-grid">
          <div className="emp-brief-form">
            <Eyebrow index="01">The brief</Eyebrow>
            <h2 id="emp-brief" className="h3 emp-brief-title">
              Your hiring brief
            </h2>
            <StagingFormBanner />
            <SmartForm
              endpoint="/api/contact"
              hidden={{ kind: "brief" }}
              event="brief_submit"
              submitLabel="Send the brief"
              success={{ title: "Your brief is with us.", text: "We will review it and come back with a plan and ramp-up timelines. If anything is urgent, email " + BRIEF.email + "." }}
            >
              <Honeypot />
              <p className="mono emp-fieldset-label field-full">About you</p>
              <FormField name="name" label="Name" required autoComplete="name" maxLength={120} />
              <FormField name="email" type="email" label="Work email" required autoComplete="email" maxLength={160} />
              <FormField name="company" label="Company" autoComplete="organization" full maxLength={160} />
              <p className="mono emp-fieldset-label field-full">The need</p>
              <FormField name="role" label="Role or capability needed" required full maxLength={200} hint="For example: a data engineering pod, two cloud architects, or a centre head." />
              <Select name="hiringType" label="Hiring type" options={BRIEF.hiringTypes} />
              <FormField name="headcount" label="Headcount" maxLength={40} hint="A number or a range is fine." />
              <Select name="location" label="Location" options={BRIEF.locations} />
              <FormField name="timeline" label="Timeline" maxLength={120} hint="When you would like people to start." />
              <TextArea name="message" label="Notes" rows={5} hint="Anything else: the stack, the bar, the model you have in mind." />
            </SmartForm>
          </div>

          <aside className="emp-brief-aside" aria-label="What happens next">
            <div className="emp-aside-block">
              <h2 className="mono emp-aside-title">What happens next</h2>
              <ol className="emp-next" role="list">
                {BRIEF.next.map((n, i) => (
                  <li key={n.title}>
                    <span className="mono emp-next-index">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <h3 className="h4">{n.title}</h3>
                      <p className="small muted">{n.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="emp-aside-block">
              <h2 className="mono emp-aside-title">Start where it makes sense</h2>
              <ol className="emp-rungs" role="list">
                {BRIEF.rungs.map((r, i) => (
                  <li key={r.name}>
                    <p className="mono emp-rung-step">Step {String(i + 1).padStart(2, "0")}</p>
                    <h3 className="h3">{r.name}</h3>
                    <dl>
                      <div>
                        <dt className="mono">You commit</dt>
                        <dd>{r.commit}</dd>
                      </div>
                      <div>
                        <dt className="mono">You keep</dt>
                        <dd>{r.keep}</dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ol>
            </div>

            <div className="emp-aside-block">
              <h2 className="mono emp-aside-title">Offices</h2>
              <ul className="emp-offices" role="list">
                {OFFICES.map((o) => (
                  <li key={o.slug}>
                    <h3 className="h4">{o.city}</h3>
                    <p className="mono emp-office-region">{o.region}</p>
                    <address className="small">{o.address}</address>
                  </li>
                ))}
              </ul>
              <p className="small">
                Prefer email?{" "}
                <a className="link" href={`mailto:${BRIEF.email}`}>
                  {BRIEF.email}
                </a>
              </p>
            </div>
          </aside>
        </div>
      </section>

      <CtaSlab title="Not ready to brief yet?" text="Read how the four engagement models compare, or look at the roles we are hiring for today." primary={{ href: "/employers", label: "Compare models" }} secondary={{ href: "/jobs", label: "Search jobs" }} />
    </>
  );
}
