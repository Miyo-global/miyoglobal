/**
 * Authored copy for the company group (industries, locations, case studies, about, contact).
 * Every fact here restates src/content/site.ts; nothing new is claimed. Pain statements and "what changes" lines are
 * plain descriptions of the work, with no numbers or outcomes. Content approver: check the lines marked AUTHORED.
 */
import { CAPABILITIES, CASES, DIGITAL_LINES, MODELS, type CaseStudy, type Faq, type Model } from "./site";

export type IndustrySlug = "technology" | "gcc-captive-centres" | "healthcare-life-sciences" | "ai-data-localization";

export type Industry = {
  slug: IndustrySlug;
  index: string;
  name: string;
  /** Short name for breadcrumbs and links. */
  short: string;
  meta: { title: string; description: string };
  hero: { eyebrow: string; title: [string, string]; lead: string };
  /** AUTHORED: two-line pain statement for the hub. */
  pain: string;
  /** AUTHORED: plain statements restating published capability copy. */
  changes: { title: string; text: string }[];
  /** Example titles taken from CAPABILITIES / DIGITAL_LINES copy. */
  roles: string[];
  models: Model["name"][];
  /** Case dossiers to show, or a capability block when no case exists. */
  cases: CaseStudy["id"][];
  deliver?: { name: string; line: string; points: readonly string[] };
  faq: Faq[];
};

const cap = (id: (typeof CAPABILITIES)[number]["id"]) => CAPABILITIES.find((c) => c.id === id)!;
const dig = (id: (typeof DIGITAL_LINES)[number]["id"]) => DIGITAL_LINES.find((d) => d.id === id)!;

export const INDUSTRIES: Industry[] = [
  {
    slug: "technology",
    index: "01",
    name: "Technology",
    short: "Technology",
    meta: {
      title: "Technology Staffing in India & the UAE | MIYO Global",
      description: "Software engineers, data scientists, cloud architects and product managers, screened with role-specific technical evaluation before you see a profile.",
    },
    hero: {
      eyebrow: "Industries · Technology",
      title: ["Engineers screened ", "before you see them"],
      lead: cap("technology").line,
    },
    pain: "Modern stacks move faster than hiring cycles. Teams need people who can work in the codebase early, and a fallback when a hire falls through.",
    changes: [
      { title: "Several hiring types in one team", text: "Contract, contract-to-hire, and direct hire often sit side by side. We run all three." },
      { title: "Screening happens first", text: "Every profile passes a role-specific technical evaluation before it reaches you." },
      { title: "Backouts are planned for", text: "Pre-screened alternates are held for the role, so a late backout does not reset the search." },
      { title: "The work spans the stack", text: "Cloud, data, AI, and platform engineering across modern stacks." },
    ],
    roles: ["Software engineer", "Data scientist", "Cloud architect", "Product manager", "Platform engineer", "AI engineer"],
    models: ["Staff augmentation", "Managed teams", "White-label"],
    cases: [],
    deliver: cap("technology"),
    faq: [
      { q: "Which hiring types do you cover for technology roles?", a: "Contract, contract-to-hire, and direct hire, across cloud, data, AI, and platform engineering." },
      { q: "How are technology candidates screened?", a: "Every candidate goes through a role-specific technical evaluation before you ever see a profile." },
      { q: "What happens if a selected candidate backs out?", a: "We run backout management with pre-screened alternates, so the role keeps moving." },
      { q: "How fast can a technology team start?", a: "Specialist teams are typically deployed in about two weeks from request to live." },
    ],
  },
  {
    slug: "gcc-captive-centres",
    index: "02",
    name: "GCC & Captive Centres",
    short: "GCC & Captive Centres",
    meta: {
      title: "GCC & Captive Centre Hiring in India | MIYO Global",
      description: "Talent mapping, leadership and anchor hires, and team build-outs across Hyderabad, Bangalore, Pune, Noida and Chennai, with transfer to your ownership.",
    },
    hero: {
      eyebrow: "Industries · GCC & Captive Centres",
      title: ["A centre built in the ", "order it is hired"],
      lead: cap("gcc").line,
    },
    pain: "A captive centre is built in the order of its hires. Leadership comes first, and the plan has to end with the centre in your hands.",
    changes: [
      { title: "Location comes before the first offer", text: "Talent mapping and location strategy across Hyderabad, Bangalore, Pune, Noida, and Chennai." },
      { title: "Leadership is hired first", text: "Leadership and anchor hires come first, and they shape the teams that follow." },
      { title: "The ramp follows a plan", text: "Ramp plans with clear milestones, from first hires to a scaled centre." },
      { title: "Ownership is the end state", text: "Transfer to your ownership is planned from day one." },
    ],
    roles: ["Leadership and anchor hires", "CXOs and functional leaders", "Software engineers", "Data scientists", "Cloud architects", "Product managers"],
    models: ["Build-Operate-Transfer", "Managed teams", "Staff augmentation"],
    cases: [],
    deliver: cap("gcc"),
    faq: [
      { q: "Which cities do you cover for a GCC build-out?", a: "Hyderabad, Bangalore, Pune, Noida, and Chennai, starting with talent mapping and location strategy." },
      { q: "Who do you hire first?", a: "Leadership and anchor hires first. The ramp plan then sets clear milestones for the teams behind them." },
      { q: "How does Build-Operate-Transfer work?", a: "We stand up and run your centre, then transfer to full ownership on plan. Transfer is planned from day one." },
      { q: "Which compliance requirements do you cover in India?", a: "Contract Labour (R&A) Act, EPF / ESI, and Shop & Establishment." },
    ],
  },
  {
    slug: "healthcare-life-sciences",
    index: "03",
    name: "Healthcare & Life Sciences",
    short: "Healthcare",
    meta: {
      title: "Healthcare & Clinical Staffing, India & UAE | MIYO Global",
      description: "Licensed physicians, NPs and PAs, medical coders and clinical reviewers, vetted and credentialed, plus clinician review of AI health output for safety.",
    },
    hero: {
      eyebrow: "Industries · Healthcare & Life Sciences",
      title: ["Clinicians who are ", "vetted and credentialed"],
      lead: cap("healthcare").line,
    },
    pain: "Clinical work needs licensed people, vetted and credentialed, and review that holds up on safety and accuracy.",
    changes: [
      { title: "Credentials are checked first", text: "Every clinician is vetted and credentialed before deployment." },
      { title: "AI output gets clinical review", text: "Licensed clinicians review AI health output for safety and accuracy." },
      { title: "Work happens on your platform", text: "Reviews and reports are delivered inside the tools and platform the programme already uses." },
      { title: "Data is checked as well as reviewed", text: "Health data structuring and QA, with escalation workflows and reporting." },
    ],
    roles: ["Licensed physicians", "Nurse practitioners and physician assistants", "Medical coders", "Clinical reviewers", "Board-certified radiologists", "Medical AI reviewers"],
    models: ["Staff augmentation", "Managed teams", "White-label"],
    cases: ["healthcare", "radiology"],
    faq: [
      { q: "Which clinical roles do you staff?", a: "Licensed physicians, NPs and PAs, medical coders, and clinical reviewers, vetted and credentialed." },
      { q: "Do you review AI-generated health content?", a: "Yes. Licensed clinicians review AI health output for safety and accuracy, with health data structuring and QA alongside." },
      { q: "How quickly have clinicians gone live?", a: "In our healthcare engagement, licensed physicians went live two weeks after the request. A 10-day pilot extended to three months on performance." },
    ],
  },
  {
    slug: "ai-data-localization",
    index: "04",
    name: "AI Data & Localization",
    short: "AI Data & Localization",
    meta: {
      title: "AI Data & Localization Teams, 120+ Languages | MIYO Global",
      description: "Native-speaker contributors and trained annotators who label, collect and validate multilingual training data, and localization pipelines in 120+ languages.",
    },
    hero: {
      eyebrow: "Industries · AI Data & Localization",
      title: ["Training data, ", "labelled by native speakers"],
      lead: dig("ai-data").line,
    },
    pain: "Training data is only as good as the people labelling it. Multilingual work needs native speakers, held to an accuracy bar every day.",
    changes: [
      { title: "Contributors are native speakers", text: "Native speakers and trained annotators collect, label, and validate the data." },
      { title: "Accuracy is checked daily", text: "Work is held to a strict accuracy bar with daily checks, not a review at the end." },
      { title: "The work runs in your platform", text: "Contributors work inside your platform, tools, and guidelines." },
      { title: "Every language gets human review", text: "Localization pipelines across 120+ languages, with human review at every step." },
    ],
    roles: ["Data annotators", "Native-speaker contributors", "Prompt and response evaluators", "RLHF and preference raters", "Localization QA specialists", "Data operations leads"],
    models: ["Managed teams", "White-label", "Staff augmentation"],
    cases: ["ai-data"],
    faq: [
      { q: "What AI data work do you run?", a: "Data labeling and annotation, multilingual data collection, prompt and response evaluation, RLHF and preference rating, and red-teaming and safety review." },
      { q: "How many languages do you cover?", a: "Our localization pipelines run across 120+ languages: translation, review, LQA, terminology, and subtitling, with human review at every step." },
      { q: "How is accuracy held?", a: "With daily checks against a strict accuracy bar. In our AI data engagement, 95%+ accuracy was held across 4 label types." },
      { q: "Can the team work inside our platform?", a: "Yes. Contributors work inside your platform, under your brand if you prefer, with our QA layer on top." },
    ],
  },
];

export const industryBySlug = (slug: string) => INDUSTRIES.find((i) => i.slug === slug);
export const modelsFor = (names: Model["name"][]) => names.map((n) => MODELS.find((m) => m.name === n)!).filter(Boolean);
export const casesFor = (ids: CaseStudy["id"][]) => ids.map((id) => CASES.find((c) => c.id === id)!).filter(Boolean);

/** Industry page slug for each case study. */
export const CASE_INDUSTRY: Record<CaseStudy["id"], IndustrySlug> = {
  healthcare: "healthcare-life-sciences",
  radiology: "healthcare-life-sciences",
  "ai-data": "ai-data-localization",
};

export const ABOUT_STORY = [
  "MIYO Global is an enterprise staffing and digital delivery company founded by veteran operators. We know the process because we have run it in leading organisations.",
  "Enterprises and staffing partners hand us their hardest roles and their digital operations. We find the right people, prove them out, and put them to work inside your process. You keep the client and the brand.",
] as const;

export const BRIEF_HIRING_TYPES = [
  { value: "permanent", label: "Permanent hire" },
  { value: "contract", label: "Contract" },
  { value: "executive-search", label: "Executive search" },
  { value: "managed-team", label: "Managed team" },
  { value: "gcc-build-out", label: "GCC build-out" },
  { value: "not-sure", label: "Not sure yet" },
];

export const BRIEF_LOCATIONS = [
  { value: "india", label: "India" },
  { value: "uae", label: "UAE" },
  { value: "both", label: "India and the UAE" },
];
