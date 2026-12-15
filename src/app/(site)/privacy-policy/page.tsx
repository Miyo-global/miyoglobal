import { JsonLd } from "@/components/JsonLd";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";
import { legalSection } from "@/cms/sections";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import { getContent } from "@/server/cms";

const def: PageDef = {
  path: "/privacy-policy",
  title: "Privacy & Cookie Policy for miyoglobal.com | MIYO Global",
  description:
    "How MIYO Global collects, uses and protects what you submit through this website's contact form, how cookies and local storage are used, and your data rights.",
  crumbs: [{ name: "Privacy & Cookies", href: "/privacy-policy" }],
  og: { title: "Privacy & Cookie Policy", eyebrow: "Legal" },
};

export async function generateMetadata() {
  const c = (await getContent(legalSection)).privacy;
  return defineMeta({ ...def, title: c.metaTitle, description: c.metaDescription });
}

const mail = (
  <a href="mailto:staffing@miyoglobal.com">staffing@miyoglobal.com</a>
);

const sections: LegalSection[] = [
  {
    id: "who-we-are",
    heading: "1. Who we are",
    body: (
      <p>
        This website is operated by Miyo Global Private Limited (India) and
        Prime Assets Education &amp; Training Ltd. (UAE), operating as Prime
        Learning (&quot;MIYO Global&quot;, &quot;we&quot;). Registered offices:
        MIYO Global Office (Trendz Trinity), Plot No. 21, Madhapur, Gafoornagar,
        Hyderabad, Telangana 500081, India; and Office A, RAK DAO Business
        Centre, Al Riffa, Ras Al Khaimah, UAE. Contact: {mail}.
      </p>
    ),
  },
  {
    id: "what-we-collect",
    heading: "2. What we collect",
    body: (
      <p>
        Through the contact form we collect your name, work email, and
        optionally company, phone, and message. Through the apply form we collect
        your name, email, phone, location, the details you add about your
        experience, notice period, expected salary and LinkedIn URL, and your
        CV. Through the referral form we collect your name, email and phone, and
        the referred person&apos;s name, email, phone and CV. We also use Google Analytics, through a Google tag, to
        measure how visitors use the site (described below). We do not run
        advertising scripts on this site.
      </p>
    ),
  },
  {
    id: "how-we-use-it",
    heading: "3. How we use it",
    body: (
      <p>
        Contact form submissions are emailed to our staffing team and used
        solely to respond to your enquiry and, where relevant, to discuss a
        potential engagement. Applications and referrals are used to consider
        candidates for open roles and to contact them about those roles. We do not sell
        personal data, and we do not use it for marketing without your consent.
      </p>
    ),
  },
  {
    id: "legal-basis-and-retention",
    heading: "4. Legal basis and retention",
    body: (
      <p>
        We process enquiry data on the basis of legitimate interest (responding
        to a business enquiry you initiated) or, where applicable, consent.
        Enquiry emails are retained for as long as needed to handle the enquiry
        and any resulting engagement, after which they are deleted in the normal
        course. Applications and referrals are processed on the basis of the
        consent you give when you submit the form. You can withdraw consent and
        ask us to delete that data at any time by emailing {mail}.
      </p>
    ),
  },
  {
    id: "sharing",
    heading: "5. Sharing",
    body: (
      <p>
        Enquiry data is shared only within the MIYO Global group entities named
        above and with the email infrastructure that delivers it. Applications,
        referrals and CVs are shared with our recruiters and, for a specific
        role, with the hiring client for that role. We do not share
        personal data with advertisers or data brokers.
      </p>
    ),
  },
  {
    id: "cookies-and-local-storage",
    heading: "6. Cookies and local storage",
    body: (
      <p>
        Google Analytics sets first-party cookies (such as &quot;_ga&quot;) to
        tell visits apart and measure page views. This site does not set
        advertising cookies. We use one item of browser local storage
        (&quot;miyo-consent&quot;) to remember that you dismissed the cookie
        notice. That is all.
      </p>
    ),
  },
  {
    id: "third-parties",
    heading: "7. Third parties",
    body: (
      <p>
        Google Analytics, loaded through Google Tag Manager, receives page views
        and standard request data (such as your IP address, browser and device
        type) under Google&apos;s privacy policy. Form emails are delivered by
        our email provider (Zoho ZeptoMail), and referrals are logged in our
        referral tracker (Google Workspace). No other third-party resources load
        on this site.
      </p>
    ),
  },
  {
    id: "your-rights",
    heading: "8. Your rights",
    body: (
      <p>
        Depending on your location, you may have rights under India&apos;s
        Digital Personal Data Protection Act (DPDP), the EU/UK GDPR, or similar
        laws, including access, correction, and deletion of your personal data.
        To exercise them, email {mail} and we will respond within a reasonable
        period.
      </p>
    ),
  },
  {
    id: "security",
    heading: "9. Security",
    body: (
      <p>
        Form submissions are validated and filtered before processing, and this
        site is served over HTTPS. No system is perfectly secure; if we become
        aware of a breach affecting your data, we will notify you as required by
        law.
      </p>
    ),
  },
  {
    id: "candidates",
    heading: "10. Candidates",
    body: (
      <p>
        If you apply for a role through us, additional
        recruitment-specific privacy terms may be provided during the process.
        Note: MIYO Global never asks candidates for money, original documents,
        or cheques at any stage of hiring.
      </p>
    ),
  },
  {
    id: "changes",
    heading: "11. Changes",
    body: (
      <p>
        We may update this policy from time to time. The date above reflects the
        latest revision.
      </p>
    ),
  },
];

export default async function PrivacyPolicyPage() {
  const c = (await getContent(legalSection)).privacy;
  return (
    <>
      <JsonLd data={pageGraph({ ...def, title: c.metaTitle, description: c.metaDescription })} />
      <LegalPage
        crumb="Privacy & Cookies"
        path={def.path}
        title={c.title}
        lead={c.lead}
        updated={c.updated}
        sections={sections}
        ctaTitle={c.ctaTitle}
      />
    </>
  );
}
