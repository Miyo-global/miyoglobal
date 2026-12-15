/**
 * Every block of site copy that Studio can edit. Defaults are the words the site ships with today (most of them still
 * live in src/content/site.ts); a published edit in Studio replaces a field, and "Reset to defaults" brings these back.
 * Client-safe: imported by the Studio editor as well as the public pages.
 */
import { CASES, CTA_LINE, CONTACT_EMAIL, DEPLOY_CLAIM, DIGITAL_LINES, EMPLOYER_FAQ, ENTITIES, HERO_LEAD, HOME_FAQ, LINKEDIN_URL, MODELS, OFFICES, PEOPLE, POSITIONING, PRIME_LEARNING_STAFFING_URL, PRIME_LEARNING_URL, PROCESS, PROOF, RECRUITMENT_NOTICE, TRAINING, WHY, APPROACH_POINTS, CAPABILITIES, INDIA_HUBS, COMPLIANCE_INDIA, type Faq } from "@/content/site";
import type { CmsImage, Field, Values } from "./fields";

export type Section<T extends Values = Values> = {
  key: string;
  label: string;
  group: "Pages" | "Company" | "Shared";
  description: string;
  /** Public paths that show this content (shown in Studio as preview links). */
  paths: string[];
  fields: Field[];
  defaults: T;
};

function define<T extends Values>(s: Section<T>): Section<T> {
  return s;
}

/* ---------- Reusable field sets ---------- */

const seo = (title: string, description: string) => ({ title, description });
const seoField: Field = {
  type: "group",
  key: "seo",
  label: "Search & sharing",
  help: "Title: 50-60 characters. Description: 140-158 characters. Shown in Google results and link previews.",
  fields: [
    { type: "text", key: "title", label: "Page title", max: 70 },
    { type: "textarea", key: "description", label: "Meta description", max: 170 },
  ],
};
const faqFields: Field[] = [
  { type: "text", key: "q", label: "Question", max: 200 },
  { type: "textarea", key: "a", label: "Answer", max: 1200 },
];
const faqItems = (key: string, label: string): Field => ({ type: "items", key, label, fields: faqFields, titleKey: "q", itemLabel: "question", min: 1, max: 12 });
const metric: Field[] = [
  { type: "text", key: "value", label: "Value", max: 20 },
  { type: "text", key: "label", label: "Label", max: 60 },
];

/* ---------- Company & shared ---------- */

export const companySection = define({
  key: "company",
  label: "Company, footer & call to action",
  group: "Company",
  description: "Contact details, the footer, the recruitment notice and the navy “Ready to build your team?” band used across the site.",
  paths: ["/", "/contact", "/about"],
  fields: [
    { type: "email", key: "contactEmail", label: "Contact email", help: "Shown on the contact page and in the footer." },
    { type: "url", key: "linkedinUrl", label: "LinkedIn URL" },
    { type: "url", key: "primeLearningUrl", label: "Prime Learning URL" },
    { type: "url", key: "primeLearningStaffingUrl", label: "Prime Learning Staff Augmentation URL" },
    { type: "textarea", key: "footerBlurb", label: "Footer description", max: 300 },
    { type: "textarea", key: "recruitmentNotice", label: "Recruitment notice (footer)", max: 400 },
    { type: "text", key: "entities", label: "Legal entities line (footer)", max: 200 },
    { type: "text", key: "ctaTitle", label: "Call to action band: heading", max: 80 },
    { type: "textarea", key: "ctaLine", label: "Call to action band: text", max: 300 },
    { type: "text", key: "ctaButton", label: "Call to action band: button", max: 40 },
    { type: "list", key: "indiaHubs", label: "India delivery cities", help: "One per line.", min: 1, max: 10 },
    { type: "list", key: "complianceIndia", label: "India compliance list", help: "One per line.", min: 1, max: 8 },
  ],
  defaults: {
    contactEmail: CONTACT_EMAIL,
    linkedinUrl: LINKEDIN_URL,
    primeLearningUrl: PRIME_LEARNING_URL,
    primeLearningStaffingUrl: PRIME_LEARNING_STAFFING_URL,
    footerBlurb:
      "Enterprise staffing and digital delivery from India and the UAE. GCC build-outs, technology talent, and managed digital services, under your brand.",
    recruitmentNotice: RECRUITMENT_NOTICE,
    entities: ENTITIES,
    ctaTitle: "Ready to build your team?",
    ctaLine: CTA_LINE,
    ctaButton: "Let's Talk",
    indiaHubs: [...INDIA_HUBS] as string[],
    complianceIndia: [...COMPLIANCE_INDIA] as string[],
  },
});

export const officesSection = define({
  key: "offices",
  label: "Offices",
  group: "Company",
  description: "The two delivery hubs, shown on About and Contact.",
  paths: ["/about", "/contact"],
  fields: [
    {
      type: "items",
      key: "offices",
      label: "Offices",
      titleKey: "city",
      fixed: true,
      fields: [
        { type: "text", key: "region", label: "Label above the city", max: 60 },
        { type: "text", key: "city", label: "City", max: 60 },
        { type: "textarea", key: "address", label: "Full address", max: 300 },
        { type: "textarea", key: "covers", label: "What this office covers", max: 300 },
      ],
    },
  ],
  defaults: { offices: OFFICES.map((o) => ({ ...o })) },
});

export const leadershipSection = define({
  key: "leadership",
  label: "Leadership team",
  group: "Company",
  description: "Leader cards on the About page. Add, remove or reorder people here.",
  paths: ["/about"],
  fields: [
    {
      type: "items",
      key: "people",
      label: "People",
      titleKey: "name",
      itemLabel: "person",
      min: 1,
      max: 12,
      itemDefaults: { group: "leadership" },
      fields: [
        { type: "text", key: "name", label: "Name", max: 80 },
        { type: "text", key: "initials", label: "Initials", max: 3 },
        { type: "text", key: "role", label: "Role", max: 80 },
        { type: "textarea", key: "bio", label: "Bio", max: 600 },
      ],
    },
  ],
  defaults: { people: PEOPLE.filter((p) => p.group === "leadership").map((p) => ({ ...p })) },
});

const CASE_BODY: Record<string, string> = {
  healthcare:
    "Vetted and deployed licensed US physicians to review AI-generated health answers for safety and accuracy at a global AI services firm. A 10-day pilot extended to three months on performance.",
  radiology: "Board-certified radiologists producing comprehensive CT and MRI reports in English, with full findings and impressions, delivered on the OneForma platform.",
  "ai-data": "Sourced, trained, and managed 100+ native-speaker contributors labeling multilingual text in images, held to a strict accuracy bar with daily checks.",
};

export const casesSection = define({
  key: "cases",
  label: "Case studies",
  group: "Shared",
  description: "The delivery dossiers on the Case studies page, also summarised on Home.",
  paths: ["/case-studies", "/"],
  fields: [
    {
      type: "items",
      key: "cases",
      label: "Case studies",
      titleKey: "title",
      itemLabel: "case study",
      min: 1,
      max: 12,
      fields: [
        { type: "text", key: "id", label: "Anchor id", help: "Lower-case letters, numbers and dashes, e.g. ai-data. Used in links like /case-studies#ai-data.", max: 40 },
        { type: "text", key: "sector", label: "Sector", max: 80 },
        { type: "text", key: "title", label: "Title", max: 160 },
        { type: "textarea", key: "summary", label: "Summary (Home page card)", max: 400 },
        { type: "textarea", key: "body", label: "Body (Case studies page)", max: 1200 },
        { type: "items", key: "metrics", label: "Three metrics", titleKey: "label", itemLabel: "metric", min: 3, max: 3, fields: metric },
      ],
    },
    { type: "textarea", key: "note", label: "Note under the list", max: 300 },
  ],
  defaults: {
    cases: CASES.map((c) => ({ id: c.id, sector: c.sector, title: c.title, summary: c.summary, body: CASE_BODY[c.id] ?? c.summary, metrics: c.metrics.map((m) => ({ ...m })) })),
    note: "Delivered by our practice teams, led by the domain consultants on the About page.",
  },
});

export const photosSection = define({
  key: "photos",
  label: "Page photos",
  group: "Shared",
  description: "The four photo slots. Leave a slot on “Built-in photo” to keep the image shipped with the site.",
  paths: ["/", "/staffing-solutions", "/digital-solutions"],
  fields: [
    { type: "image", key: "homeHero", label: "Home: hero photo (4:3)" },
    { type: "image", key: "homeDelivery", label: "Home: “How we deliver” photo (16:9)" },
    { type: "image", key: "staffing", label: "Staffing solutions: hero photo (4:3)" },
    { type: "image", key: "digital", label: "Digital solutions: hero photo (4:3)" },
  ],
  defaults: { homeHero: null as CmsImage | null, homeDelivery: null as CmsImage | null, staffing: null as CmsImage | null, digital: null as CmsImage | null },
});

/* ---------- Pages ---------- */

const checklist = (key: string, label: string, max = 12): Field => ({ type: "list", key, label, help: "One per line.", min: 1, max });

export const homeSection = define({
  key: "page.home",
  label: "Home",
  group: "Pages",
  description: "Hero, proof numbers, service lines, why MIYO, delivery steps, FAQ and the closing banners.",
  paths: ["/"],
  fields: [
    seoField,
    {
      type: "group",
      key: "hero",
      label: "Hero",
      fields: [
        { type: "text", key: "badge", label: "Badge", max: 80 },
        { type: "text", key: "title", label: "Heading", max: 80 },
        { type: "textarea", key: "lead", label: "Intro", max: 400 },
        checklist("points", "Checklist", 5),
        { type: "text", key: "primaryCta", label: "Main button", max: 40 },
        { type: "text", key: "secondaryCta", label: "Second button", max: 50 },
        { type: "text", key: "note", label: "Small print under the buttons", max: 160 },
        { type: "text", key: "statValue", label: "Photo card: number", max: 12 },
        { type: "text", key: "statLabel", label: "Photo card: label", max: 60 },
        { type: "text", key: "deployClaim", label: "Photo card: deploy claim", max: 80 },
        { type: "text", key: "citiesLabel", label: "City strip label", max: 40 },
      ],
    },
    {
      type: "group",
      key: "metrics",
      label: "Key metrics",
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 60 },
        { type: "text", key: "aside", label: "Right-hand label", max: 60 },
        {
          type: "items",
          key: "items",
          label: "Metrics",
          titleKey: "label",
          itemLabel: "metric",
          min: 1,
          max: 6,
          fields: [
            { type: "text", key: "value", label: "Number", max: 12 },
            { type: "text", key: "label", label: "Label", max: 60 },
          ],
        },
      ],
    },
    {
      type: "group",
      key: "capabilities",
      label: "Capabilities we build",
      fields: [{ type: "text", key: "title", label: "Heading", max: 60 }, checklist("chips", "Chips", 16)],
    },
    {
      type: "group",
      key: "lines",
      label: "Two service lines",
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 40 },
        { type: "text", key: "title", label: "Heading", max: 100 },
        { type: "textarea", key: "lead", label: "Intro", max: 400 },
        {
          type: "items",
          key: "items",
          label: "Service lines",
          titleKey: "title",
          fixed: true,
          fields: [
            { type: "text", key: "title", label: "Title", max: 60 },
            { type: "textarea", key: "text", label: "Text", max: 400 },
            checklist("points", "Points", 8),
            { type: "text", key: "cta", label: "Button", max: 40 },
          ],
        },
      ],
    },
    {
      type: "group",
      key: "why",
      label: "Why MIYO",
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 40 },
        { type: "text", key: "title", label: "Heading", max: 100 },
        { type: "textarea", key: "lead", label: "Intro", max: 400 },
        { type: "text", key: "calloutEyebrow", label: "Navy card: eyebrow", max: 40 },
        { type: "text", key: "calloutText", label: "Navy card: text", max: 160 },
        {
          type: "items",
          key: "items",
          label: "Reasons",
          titleKey: "title",
          fixed: true,
          fields: [
            { type: "text", key: "title", label: "Title", max: 60 },
            { type: "textarea", key: "text", label: "Text", max: 300 },
          ],
        },
      ],
    },
    {
      type: "group",
      key: "deliver",
      label: "How we deliver",
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 40 },
        { type: "text", key: "title", label: "Heading", max: 100 },
        { type: "textarea", key: "lead", label: "Intro", max: 400 },
        {
          type: "items",
          key: "steps",
          label: "Steps",
          titleKey: "step",
          itemLabel: "step",
          min: 1,
          max: 6,
          fields: [
            { type: "text", key: "step", label: "Step", max: 40 },
            { type: "textarea", key: "text", label: "Text", max: 300 },
          ],
        },
      ],
    },
    {
      type: "group",
      key: "proof",
      label: "Proof (case study cards)",
      help: "The cards themselves come from Case studies.",
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 40 },
        { type: "text", key: "title", label: "Heading", max: 100 },
        { type: "text", key: "link", label: "Link text", max: 60 },
      ],
    },
    { type: "text", key: "faqTitle", label: "FAQ heading", max: 80 },
    faqItems("faq", "FAQ"),
    {
      type: "group",
      key: "referral",
      label: "Referral banner",
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 40 },
        { type: "text", key: "title", label: "Heading", max: 100 },
        { type: "textarea", key: "text", label: "Text", max: 400 },
        { type: "text", key: "link", label: "Link text", max: 60 },
      ],
    },
    {
      type: "group",
      key: "closing",
      label: "Closing call to action",
      fields: [
        { type: "text", key: "title", label: "Heading", max: 100 },
        { type: "textarea", key: "text", label: "Text", max: 400 },
        { type: "text", key: "button", label: "Button", max: 40 },
      ],
    },
  ],
  defaults: {
    seo: seo("MIYO Global | Enterprise Staffing in India and the UAE", "Enterprise staffing and managed digital delivery from Hyderabad and Ras Al Khaimah: GCC build-outs, tech talent and specialist teams live in about two weeks."),
    hero: {
      badge: POSITIONING,
      title: "Build teams that own outcomes",
      lead: HERO_LEAD,
      points: ["GCC build-outs and technology talent", "Managed digital delivery with human-in-the-loop QA", "Under your brand, inside your process"],
      primaryCta: "Get started",
      secondaryCta: "Explore staffing solutions",
      note: "Start with a pilot role, a managed pod, or a GCC conversation.",
      statValue: "120+",
      statLabel: "Languages in digital delivery",
      deployClaim: DEPLOY_CLAIM,
      citiesLabel: "Delivering from",
    },
    metrics: {
      eyebrow: "Talent · Delivery · Capability",
      aside: "India & UAE Delivery Hubs",
      items: PROOF.map((p) => ({ value: `${p.value}${p.suffix}`, label: p.label === "Delivery regions" ? "Delivery regions (India & UAE)" : p.label })),
    },
    capabilities: {
      title: "Capabilities we build",
      chips: ["GCC & Captive Centres", "IT & Technology Staffing", "Executive Search", "High-Volume Hiring", "Healthcare & Clinical Staffing", "AI Data Services", "Localization", "Trust & Safety", "Corporate Training"],
    },
    lines: {
      eyebrow: "What we do",
      title: "Two service lines, one accountable partner",
      lead: "Staffing solutions to build and scale your teams, backed by managed digital delivery when you need work done, not just seats filled.",
      items: [
        {
          title: "Staffing Solutions",
          text: "From single specialists to full GCC build-outs, we source, vet, and deploy teams that plug into your operations.",
          points: ["GCC & Captive Centres", "IT & Technology Staffing", "Executive Search", "High-Volume & Lateral", "Healthcare & Clinical Staffing", "Surge & Contract"],
          cta: "Explore staffing",
        },
        {
          title: "Digital Solutions",
          text: "Managed delivery for the digital work behind global products: AI data, multilingual localization, trust & safety, and enterprise training.",
          points: ["AI Data Services", "Localization & Multilingual", "Trust & Safety Operations", "Healthcare AI Data", "Corporate Training", "Quality & LQA Programs"],
          cta: "Explore digital",
        },
      ],
    },
    why: {
      eyebrow: "Why MIYO",
      title: "Execution-first, not advisory-heavy",
      lead: "We own delivery, not just recommendations. Built by operators who have run this at scale.",
      calloutEyebrow: "Speed on demand",
      calloutText: "Specialist teams deployed in about two weeks, not months.",
      items: WHY.map((w) => ({ ...w })),
    },
    deliver: {
      eyebrow: "How we deliver",
      title: "Sourced, vetted, deployed, managed",
      lead: "Named delivery ownership at every stage, from targeted sourcing to human-in-the-loop QA.",
      steps: PROCESS.map((p) => ({ ...p })),
    },
    proof: { eyebrow: "Proof", title: "Delivered, not promised", link: "See all case studies" },
    faqTitle: "Questions, answered",
    faq: HOME_FAQ.map((f) => ({ ...f })),
    referral: {
      eyebrow: "Referral program",
      title: "Refer talent. Earn ₹15,000.",
      text: "Refer a candidate for an open MIYO Global mandate. When they are hired and onboarded, you earn a ₹15,000 referral reward under our published policy.",
      link: "View open mandates & refer",
    },
    closing: { title: "Ready to build your team?", text: CTA_LINE, button: "Let's Talk" },
  },
});

const DIGITAL_FAQ: Faq[] = [
  { q: "What do you deliver as a managed service?", a: "AI data services, localization and multilingual work, healthcare AI review, and trust and safety operations, with human review and QA built in." },
  { q: "How many languages do you cover?", a: "Our localization pipelines run across 120+ languages: translation, review, LQA, terminology, and subtitling, with human review at every step." },
  {
    q: "Who reviews health-related AI output?",
    a: "Licensed clinicians review AI health output for safety and accuracy. In one engagement, licensed US physicians reviewed AI-generated health answers, and a 10-day pilot extended to three months on performance.",
  },
  { q: "Can the work run inside our platform?", a: "Yes. Native speakers and trained annotators collect, label, and validate data inside your platform, and people work inside your tools and process, under your brand." },
];

const heroFields = (button = true): Field => ({
  type: "group",
  key: "hero",
  label: "Hero",
  fields: [
    { type: "text", key: "eyebrow", label: "Eyebrow", max: 40 },
    { type: "text", key: "title", label: "Heading", max: 100 },
    { type: "textarea", key: "lead", label: "Intro", max: 500 },
    ...(button ? [{ type: "text", key: "cta", label: "Button", max: 50 } as Field] : []),
  ],
});

const gcc = CAPABILITIES.find((c) => c.id === "gcc")!;
const tech = CAPABILITIES.find((c) => c.id === "technology")!;

export const staffingSection = define({
  key: "page.staffing",
  label: "Staffing solutions",
  group: "Pages",
  description: "Hero, the GCC and technology features, specialisms, engagement models and FAQ.",
  paths: ["/staffing-solutions"],
  fields: [
    seoField,
    heroFields(),
    {
      type: "items",
      key: "featured",
      label: "Featured capabilities",
      titleKey: "name",
      fixed: true,
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 60 },
        { type: "text", key: "name", label: "Name", max: 60 },
        { type: "text", key: "title", label: "Headline", max: 100 },
        { type: "textarea", key: "line", label: "Text", max: 500 },
        checklist("points", "Points", 8),
      ],
    },
    {
      type: "group",
      key: "more",
      label: "More specialisms",
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 40 },
        { type: "text", key: "title", label: "Heading", max: 100 },
        {
          type: "items",
          key: "items",
          label: "Specialisms",
          titleKey: "name",
          fixed: true,
          fields: [
            { type: "text", key: "name", label: "Name", max: 60 },
            { type: "textarea", key: "line", label: "Text", max: 300 },
          ],
        },
        { type: "text", key: "complianceTitle", label: "Compliance card: heading", max: 60 },
        { type: "textarea", key: "complianceText", label: "Compliance card: text", max: 300 },
        { type: "text", key: "groupTitle", label: "Group card: heading", max: 60 },
        { type: "textarea", key: "groupText", label: "Group card: text", max: 300 },
        { type: "text", key: "groupLink", label: "Group card: link text", max: 80 },
      ],
    },
    {
      type: "group",
      key: "models",
      label: "Engagement models",
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 40 },
        { type: "text", key: "title", label: "Heading", max: 100 },
        {
          type: "items",
          key: "items",
          label: "Models",
          titleKey: "name",
          itemLabel: "model",
          min: 1,
          max: 6,
          fields: [
            { type: "text", key: "name", label: "Name", max: 60 },
            { type: "textarea", key: "line", label: "Text", max: 300 },
            { type: "text", key: "manages", label: "Who manages", max: 80 },
            { type: "text", key: "bestFor", label: "Best for", max: 100 },
          ],
        },
      ],
    },
    { type: "text", key: "faqTitle", label: "FAQ heading", max: 80 },
    faqItems("faq", "FAQ"),
  ],
  defaults: {
    seo: seo("Staffing Solutions: GCC, Tech and Clinical Hiring in India", "GCC and captive centre build-outs, IT and technology staffing, executive search, high-volume hiring, and clinical staffing across India and the UAE."),
    hero: {
      eyebrow: "Staffing Solutions",
      title: "Build teams with precision and full ownership",
      lead: "From a single hard-to-fill role to a complete capability centre, we source, vet, and deploy teams that plug into your operations and own outcomes.",
      cta: "Discuss your hiring plan",
    },
    featured: [
      { id: gcc.id, eyebrow: "Plan · Stand up · Scale", name: gcc.name, title: "Stand up your capability centre in India", line: gcc.line, points: [...gcc.points] },
      { id: tech.id, eyebrow: "Rigorously screened", name: tech.name, title: "Engineering talent that clears your bar", line: tech.line, points: [...tech.points] },
    ],
    more: {
      eyebrow: "More specialisms",
      title: "The full staffing engine",
      items: CAPABILITIES.filter((c) => !["gcc", "technology"].includes(c.id)).map((c) => ({ id: c.id, name: c.name, line: c.line })),
      complianceTitle: "Full compliance shield",
      complianceText: "100% compliant with Indian labour law: Contract Labour (R&A) Act, EPF / ESI, and Shop & Establishment.",
      groupTitle: "Staff augmentation, group-wide",
      groupText: "Our India staff augmentation practice also operates under Prime Learning.",
      groupLink: "See Prime Learning Staff Augmentation",
    },
    models: { eyebrow: "Engagement models", title: "Models that fit how you operate", items: MODELS.map((m) => ({ name: m.name, line: m.line, manages: m.manages, bestFor: m.bestFor })) },
    faqTitle: "Hiring with MIYO, answered",
    faq: EMPLOYER_FAQ.map((f) => ({ ...f })),
  },
});

export const digitalSection = define({
  key: "page.digital",
  label: "Digital solutions",
  group: "Pages",
  description: "Hero, the service pillars, corporate training and FAQ.",
  paths: ["/digital-solutions"],
  fields: [
    seoField,
    heroFields(),
    {
      type: "items",
      key: "lines",
      label: "Service pillars",
      titleKey: "name",
      fixed: true,
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 40 },
        { type: "text", key: "name", label: "Name", max: 60 },
        { type: "text", key: "title", label: "Headline", max: 100 },
        { type: "textarea", key: "line", label: "Text", max: 500 },
        checklist("points", "Points", 8),
      ],
    },
    {
      type: "group",
      key: "training",
      label: "Corporate training card",
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 60 },
        { type: "text", key: "name", label: "Name", max: 60 },
        { type: "text", key: "title", label: "Headline", max: 100 },
        { type: "textarea", key: "line", label: "Text", max: 500 },
        { type: "text", key: "link", label: "Link text", max: 60 },
      ],
    },
    { type: "text", key: "faqTitle", label: "FAQ heading", max: 80 },
    faqItems("faq", "FAQ"),
  ],
  defaults: {
    seo: seo("AI Data, Localization and Trust and Safety | MIYO Global", "Managed digital delivery from India and the UAE: AI data services, localization in 120+ languages, healthcare AI review, trust and safety, and training."),
    hero: {
      eyebrow: "Digital Solutions",
      title: "Managed delivery for your digital operations",
      lead: "Beyond seats, we deliver the work: AI data operations, multilingual localization, trust & safety, and enterprise training, run as managed services with measurable quality.",
      cta: "Scope a managed program",
    },
    lines: DIGITAL_LINES.map((l) => ({ id: l.id, eyebrow: { "ai-data": "Model-ready data", localization: "120+ languages", "healthcare-ai": "Clinician-led" }[l.id], name: l.name, title: l.title, line: l.line, points: [...l.points] })),
    training: { eyebrow: TRAINING.name, name: "Corporate Training", title: TRAINING.title, line: TRAINING.line, link: "Visit Prime Learning" },
    faqTitle: "Managed delivery, answered",
    faq: DIGITAL_FAQ.map((f) => ({ ...f })),
  },
});

export const caseStudiesPageSection = define({
  key: "page.case-studies",
  label: "Case studies page",
  group: "Pages",
  description: "The page header. The dossiers themselves are under Case studies.",
  paths: ["/case-studies"],
  fields: [seoField, heroFields(false)],
  defaults: {
    seo: seo("Case Studies: Clinical Review, Radiology, AI Data Work", "Three delivery dossiers: 11 US physicians live in two weeks, 3,750 CT and MRI reports by 45 radiologists, and 95%+ accuracy held by 100+ data contributors."),
    hero: { eyebrow: "Proof", title: "Delivered, not promised", lead: "Specialist teams stood up fast, held to measurable quality. A sample of engagements delivered by our practice teams." },
  },
});

export const aboutSection = define({
  key: "page.about",
  label: "About",
  group: "Pages",
  description: "Story, approach, presence and leadership headings. People are under Leadership team, offices under Offices.",
  paths: ["/about"],
  fields: [
    seoField,
    heroFields(false),
    {
      type: "group",
      key: "approach",
      label: "Our approach card",
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 40 },
        { type: "text", key: "title", label: "Heading", max: 80 },
        { type: "textarea", key: "text", label: "Text", max: 600 },
        checklist("points", "Points", 8),
      ],
    },
    {
      type: "group",
      key: "presence",
      label: "Our presence",
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 40 },
        { type: "text", key: "title", label: "Heading", max: 80 },
      ],
    },
    {
      type: "group",
      key: "leaders",
      label: "Leadership section",
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 40 },
        { type: "text", key: "title", label: "Heading", max: 100 },
        { type: "text", key: "complianceTitle", label: "Compliance note: lead-in", max: 60 },
        { type: "textarea", key: "complianceText", label: "Compliance note: entities", max: 300 },
      ],
    },
  ],
  defaults: {
    seo: seo("About MIYO Global: Operators Who Have Lived It at Scale", "MIYO Global is an enterprise staffing and digital delivery company founded by veteran operators, with hubs in Hyderabad, India and Ras Al Khaimah, UAE."),
    hero: {
      eyebrow: "Who we are",
      title: "Operators who have lived it at scale",
      lead: "MIYO Global is an enterprise staffing and digital delivery company founded by veteran operators. We know the process because we have run it in leading organisations.",
    },
    approach: {
      eyebrow: "Our approach",
      title: "We carry the delivery",
      text: "Enterprises and staffing partners hand us their hardest roles and their digital operations. We find the right people, prove them out, and put them to work inside your process. You keep the client and the brand.",
      points: [...APPROACH_POINTS] as string[],
    },
    presence: { eyebrow: "Our presence", title: "Two delivery hubs" },
    leaders: {
      eyebrow: "Leadership",
      title: "The people accountable for delivery",
      complianceTitle: "Full compliance shield.",
      complianceText: "India: Miyo Global Private Limited. UAE: Prime Assets Education & Training Ltd., operating as Prime Learning.",
    },
  },
});

export const contactSection = define({
  key: "page.contact",
  label: "Contact",
  group: "Pages",
  description: "Header and form copy. Email comes from Company, addresses from Offices.",
  paths: ["/contact"],
  fields: [
    seoField,
    heroFields(false),
    { type: "text", key: "emailNote", label: "Under the email address", max: 160 },
    { type: "text", key: "formTitle", label: "Form heading", max: 80 },
    { type: "text", key: "formLead", label: "Form intro", max: 200 },
  ],
  defaults: {
    seo: seo("Contact MIYO Global: Send a Hiring Brief or a Question", "Send MIYO Global a hiring brief or a general question. Email staffing@miyoglobal.com, or find our Hyderabad and Ras Al Khaimah office addresses."),
    hero: {
      eyebrow: "Get in touch",
      title: "Let’s build your team",
      lead: "Tell us what you need, a role, a pod, a GCC, or a digital programme, and we will come back with a plan and ramp-up timelines.",
    },
    emailNote: "For hiring, candidate and general enquiries alike.",
    formTitle: "Send an enquiry",
    formLead: "A general question, or a brief for one role or a whole team. We reply by email.",
  },
});

export const referralsSection = define({
  key: "page.referrals",
  label: "Referrals",
  group: "Pages",
  description: "Hero, policy at a glance, how it works and the employer banner. Open roles come from the jobs sheet.",
  paths: ["/referrals"],
  fields: [
    seoField,
    {
      type: "group",
      key: "hero",
      label: "Hero",
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 40 },
        { type: "text", key: "title", label: "Heading", max: 100 },
        { type: "textarea", key: "lead", label: "Intro", max: 500 },
        { type: "text", key: "cta", label: "Main button", max: 40 },
        { type: "text", key: "policyButton", label: "Policy button", max: 40 },
      ],
    },
    {
      type: "group",
      key: "policy",
      label: "Policy at a glance",
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 40 },
        { type: "text", key: "title", label: "Heading", max: 80 },
        { type: "textarea", key: "lead", label: "Intro", max: 300 },
        { type: "text", key: "tableTitle", label: "Table heading", max: 60 },
        {
          type: "items",
          key: "rows",
          label: "Rows",
          titleKey: "label",
          itemLabel: "row",
          min: 1,
          max: 10,
          fields: [
            { type: "text", key: "label", label: "Label", max: 60 },
            { type: "text", key: "value", label: "Value", max: 80 },
          ],
        },
      ],
    },
    {
      type: "group",
      key: "how",
      label: "How it works",
      fields: [
        { type: "text", key: "title", label: "Heading", max: 60 },
        {
          type: "items",
          key: "steps",
          label: "Steps",
          titleKey: "title",
          itemLabel: "step",
          min: 1,
          max: 6,
          fields: [
            { type: "text", key: "title", label: "Step", max: 40 },
            { type: "textarea", key: "text", label: "Text", max: 300 },
          ],
        },
        { type: "textarea", key: "note", label: "Note under the steps", max: 300 },
      ],
    },
    {
      type: "group",
      key: "employers",
      label: "Employer banner",
      fields: [
        { type: "text", key: "eyebrow", label: "Eyebrow", max: 40 },
        { type: "text", key: "title", label: "Heading", max: 80 },
        { type: "textarea", key: "text", label: "Text", max: 400 },
      ],
    },
  ],
  defaults: {
    seo: seo("Refer a Candidate and Earn a Referral Reward | MIYO Global", "Refer a candidate for an open MIYO Global mandate. Pick the role, add their CV, and when they are hired and onboarded you earn a ₹15,000 referral reward."),
    hero: {
      eyebrow: "Referral program",
      title: "Refer talent. Earn ₹15,000.",
      lead: "Know someone great? Refer a candidate for an open MIYO Global mandate. When they are hired and onboarded, you earn a referral reward.",
      cta: "Start a referral",
      policyButton: "Read full policy",
    },
    policy: {
      eyebrow: "Referral Policy 2026",
      title: "Clear terms, no small print",
      lead: "Every referral runs on the same published policy. These are the numbers that matter.",
      tableTitle: "Policy at a glance",
      rows: [
        { label: "Reward amount", value: "₹15,000 (subject to TDS)" },
        { label: "Profile validity", value: "90 days from submission" },
        { label: "Payout timeline", value: "45 days from onboarding" },
        { label: "Payment mode", value: "NEFT / IMPS bank transfer" },
        { label: "Manager approval", value: "Required before payout" },
      ],
    },
    how: {
      title: "How it works",
      steps: [
        { title: "Submit", text: "Send us your details, the candidate's details, and their resume against an open mandate." },
        { title: "Screen", text: "The candidate goes through our standard evaluation. Being referred does not skip a step or guarantee selection." },
        { title: "Onboard", text: "Your candidate is hired and joins the team. The hiring manager signs off on the referral payout." },
        { title: "Get paid", text: "₹15,000 by NEFT or IMPS within 45 days of onboarding, subject to TDS." },
      ],
      note: "Referrals must be submitted within 30 days of the candidate coming under consideration.",
    },
    employers: {
      eyebrow: "For employers",
      title: "Hiring for your own team?",
      text: "We build teams the same way we reward referrals: sourced, vetted, deployed, and managed, with one named delivery lead.",
    },
  },
});

const legalGroup = (key: string, label: string, withCta: boolean): Field => ({
  type: "group",
  key,
  label,
  fields: [
    { type: "text", key: "metaTitle", label: "Page title (search)", max: 70 },
    { type: "textarea", key: "metaDescription", label: "Meta description", max: 170 },
    { type: "text", key: "title", label: "Heading", max: 80 },
    { type: "textarea", key: "lead", label: "Intro", max: 300 },
    { type: "text", key: "updated", label: "Last updated", help: "As printed, e.g. December 2026.", max: 40 },
    ...(withCta ? [{ type: "text", key: "ctaTitle", label: "Questions band heading", max: 80 } as Field] : []),
  ],
});

export const legalSection = define({
  key: "page.legal",
  label: "Legal pages",
  group: "Pages",
  description: "Headings, intros, dates and search text of the four legal pages, and the questions band under them. The policy wording itself is reviewed copy and stays in code.",
  paths: ["/privacy-policy", "/terms", "/disclosure", "/editorial-policy"],
  fields: [
    legalGroup("privacy", "Privacy & Cookie Policy", true),
    legalGroup("terms", "Terms of Use", true),
    legalGroup("disclosure", "Disclosure", false),
    legalGroup("editorial", "Editorial Policy", true),
    { type: "textarea", key: "ctaText", label: "Questions band text", help: "{email} is replaced by the contact email.", max: 300 },
    { type: "text", key: "ctaButton", label: "Questions band: email button", max: 40 },
    { type: "text", key: "ctaSecondary", label: "Questions band: contact button", max: 40 },
  ],
  defaults: {
    privacy: {
      metaTitle: "Privacy & Cookie Policy for miyoglobal.com | MIYO Global",
      metaDescription: "How MIYO Global collects, uses and protects what you submit through this website's contact form, how cookies and local storage are used, and your data rights.",
      title: "Privacy & Cookie Policy",
      lead: "How MIYO Global collects, uses, and protects information on this website.",
      updated: "December 2026",
      ctaTitle: "Questions about this policy?",
    },
    terms: {
      metaTitle: "Website Terms of Use for miyoglobal.com | MIYO Global",
      metaDescription: "The terms that apply when you use the MIYO Global website: information-only content, intellectual property, acceptable use and external links.",
      title: "Terms of Use",
      lead: "The terms that apply when you use this website.",
      updated: "November 2026",
      ctaTitle: "Questions about these terms?",
    },
    disclosure: {
      metaTitle: "Disclosure of Commercial Relationships | MIYO Global",
      metaDescription: "How MIYO Global handles commercial relationships in its content: articles may mention our own staffing and digital services, and we take no paid placements.",
      title: "Our Disclosure",
      lead: "How commercial relationships affect what we publish.",
      updated: "November 2026",
    },
    editorial: {
      metaTitle: "Editorial Policy: How Articles Are Reviewed | MIYO Global",
      metaDescription: "How MIYO Global researches, writes, reviews, updates and corrects its blog articles: named authors, cited sources, no paid placements and prompt corrections.",
      title: "Editorial Policy",
      lead: "How the MIYO Global blog is researched, written, reviewed and corrected.",
      updated: "November 2026",
      ctaTitle: "Questions about this policy?",
    },
    ctaText: "Write to {email} and the team will come back to you, or use the contact page.",
    ctaButton: "Email the team",
    ctaSecondary: "Contact us",
  },
});

/** Display order in Studio. */
export const SECTIONS: Section[] = [
  homeSection,
  staffingSection,
  digitalSection,
  caseStudiesPageSection,
  referralsSection,
  aboutSection,
  contactSection,
  legalSection,
  companySection,
  officesSection,
  leadershipSection,
  casesSection,
  photosSection,
] as Section[];

export function findSection(key: string): Section | undefined {
  return SECTIONS.find((s) => s.key === key);
}
