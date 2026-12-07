/**
 * Authored copy for /employers, the service pages, /employers/request-talent and /digital-solutions.
 * Every claim here restates a fact from src/content/site.ts (CAPABILITIES, MODELS, PROCESS, CASES, COMPLIANCE_INDIA,
 * OFFICES, DIGITAL_LINES, HOME_FAQ, EMPLOYER_FAQ, WHY) or the privacy policy. No prices, counts, guarantees or durations
 * beyond "about two weeks". RPO and global hiring are ASK items (spec ASK 1): capability-level copy only.
 */
import type { CaseStudy, Faq } from "./site";
import { COMPLIANCE_INDIA, CONTACT_EMAIL, INDIA_HUBS } from "./site";

const HUBS = `${INDIA_HUBS.slice(0, -1).join(", ")}, and ${INDIA_HUBS[INDIA_HUBS.length - 1]}`;
const STATUTES = `${COMPLIANCE_INDIA.slice(0, -1).join(", ")}, and ${COMPLIANCE_INDIA[COMPLIANCE_INDIA.length - 1]}`;

export type ServiceSlug = "permanent-hiring" | "contract-staffing" | "executive-search" | "gcc-build-out" | "rpo" | "global-hiring-eor";

export type Service = {
  slug: ServiceSlug;
  /** Short name used in nav lists, breadcrumbs and the Service JSON-LD. */
  name: string;
  column: "specialist" | "executive" | "managed";
  meta: { title: string; description: string };
  eyebrow: string;
  /** H1 split so the one italic emphasis is data, not markup. */
  h1: { before: string; em: string; after?: string };
  lead: string;
  /** One-line summary for the hub and the JSON-LD description. */
  summary: string;
  get: { title: string; text: string }[];
  steps: { step: string; text: string }[];
  stepsTitle: string;
  /** Show the "about two weeks" axis on the mini timeline (only where the published claim applies). */
  twoWeeks?: boolean;
  roles: string[];
  rolesNote?: string;
  commercial: { name: string; text: string }[];
  dossier?: CaseStudy["id"];
  faq: Faq[];
  /** ASK items carry a visible "Scope confirmed per engagement." note. */
  ask?: boolean;
};

export const SCOPE_NOTE = "Scope confirmed per engagement.";

export const SERVICES: Service[] = [
  {
    slug: "permanent-hiring",
    name: "Permanent hiring",
    column: "specialist",
    meta: {
      title: "Permanent Hiring for Technology Roles in India | MIYO Global",
      description: "Permanent and lateral hiring for engineers, data scientists, cloud architects and product managers, technically screened before you ever see a profile.",
    },
    eyebrow: "Specialist hiring · Permanent",
    h1: { before: "Permanent hiring for roles that keep ", em: "staying open." },
    lead: "Software engineers, data scientists, cloud architects, and product managers across modern stacks, screened with role-specific technical evaluation before you ever see a profile.",
    summary: "Direct and lateral hiring for technology and specialist roles, screened before submission.",
    get: [
      { title: "Technical screening before submission", text: "Every profile is screened with role-specific technical evaluation before it reaches you." },
      { title: "Testing and reference checks", text: "Role-specific testing, technical screening, and reference checks are part of vetting, not an extra." },
      { title: "Backout management", text: "Backout management with pre-screened alternates, kept ready while the search runs." },
      { title: "Machinery for large funnels", text: "High-volume and lateral recruitment, without losing quality or time-to-hire." },
      { title: "One named delivery lead", text: "One partner, one named delivery lead. No handoffs between vendors." },
    ],
    stepsTitle: "From brief to hire",
    steps: [
      { step: "Brief", text: "You share the role, the bar it has to clear, and the location." },
      { step: "Source", text: "Targeted sourcing across specialist networks to find the right people, fast." },
      { step: "Vet", text: "Role-specific testing, technical screening, and reference checks." },
      { step: "Hire", text: "You interview a screened shortlist and make the hire." },
    ],
    roles: ["Software engineers", "Data scientists", "Cloud architects", "Product managers", "Cloud, data, AI, and platform engineers", "High-volume and lateral hires"],
    commercial: [
      { name: "Direct hire", text: "The person joins your team and your payroll." },
      { name: "Contract-to-hire", text: "The person starts on contract, with the option to move to a direct hire." },
    ],
    faq: [
      { q: "Do you screen candidates before we see them?", a: "Yes. Technology profiles are screened with role-specific technical evaluation before you see them, alongside role-specific testing and reference checks." },
      { q: "What happens if a candidate backs out?", a: "We run backout management with pre-screened alternates." },
      { q: "Can you hire at volume?", a: "Yes. Our high-volume and lateral practice runs recruitment for large funnels, without losing quality or time-to-hire." },
      { q: "Where do you hire?", a: `Across India's tech hubs, ${HUBS}, run from our operations HQ in Hyderabad, and in the UAE from our Ras Al Khaimah office.` },
    ],
  },
  {
    slug: "contract-staffing",
    name: "Contract staffing",
    column: "specialist",
    meta: {
      title: "Contract Staffing for Tech and Clinical Teams | MIYO Global",
      description: "Vetted contract specialists for launches, backlogs and overflow: engineers, clinicians and reviewers embedded in your team in about two weeks from request.",
    },
    eyebrow: "Specialist hiring · Contract",
    h1: { before: "Contract staffing for launches, backlogs and ", em: "overflow." },
    lead: "Flex capacity from vetted specialists embedded into your team, under your direction. Specialist teams are deployed in about two weeks from request to live.",
    summary: "Vetted specialists for surge, backlog and overflow, embedded under your direction.",
    get: [
      { title: "Specialists embedded in your team", text: "Vetted people work inside your tools, process, and platform, under your direction and your brand." },
      { title: "Live in about two weeks", text: "Specialist teams are typically deployed in about two weeks from request to live." },
      { title: "Clinical and technical depth", text: "Licensed physicians, NPs and PAs, medical coders, and clinical reviewers, vetted and credentialed, alongside engineering talent." },
      { title: "Quality held while they work", text: "Human-in-the-loop QA, escalation paths, and regular reporting." },
      { title: "Compliance-backed in India", text: `Engagements are compliant with the ${STATUTES} requirements.` },
    ],
    stepsTitle: "From request to live",
    twoWeeks: true,
    steps: [
      { step: "Source", text: "Targeted sourcing across specialist networks to find the right people, fast." },
      { step: "Vet", text: "Role-specific testing, technical screening, and reference checks." },
      { step: "Deploy", text: "People work inside your tools, process, and platform, under your brand." },
      { step: "Manage", text: "Human-in-the-loop QA, escalation paths, and regular reporting." },
    ],
    roles: ["Licensed physicians, NPs and PAs", "Board-certified radiologists", "Medical coders and clinical reviewers", "Software engineers and cloud architects", "Data labelling and annotation specialists", "Surge capacity for launches and backlogs"],
    commercial: [
      { name: "Contract", text: "Specialists for a defined period, under your direction." },
      { name: "Contract-to-hire", text: "Start on contract, with the option to move to a direct hire." },
      { name: "Managed pod", text: "A full pod with our PM and QA layer. We own SLAs and reporting." },
    ],
    dossier: "radiology",
    faq: [
      { q: "How fast can contract specialists start?", a: "Specialist teams are typically deployed in about two weeks from request to live. In our healthcare engagement, licensed physicians went live two weeks after the request." },
      { q: "Who directs the work?", a: "With staff augmentation, specialists are embedded into your team, under your direction. With a managed pod, our PM and QA layer owns SLAs and reporting." },
      { q: "Do you cover Indian labour-law compliance for contract staff?", a: `Yes. Engagements are compliant with the ${STATUTES} requirements.` },
      { q: "Can contract staff work under our brand?", a: "Yes. White-label is built into how we work: we deliver behind the scenes, under your brand, and your client sees your team." },
    ],
  },
  {
    slug: "executive-search",
    name: "Executive search",
    column: "executive",
    meta: {
      title: "Executive Search for CXOs in India and the UAE | MIYO Global",
      description: "Executive search for CXOs and functional leaders in India and the UAE: a confidential brief, a mapped market and a shortlist you can assess with confidence.",
    },
    eyebrow: "Executive search",
    h1: { before: "Executive search for leaders who know local operations and ", em: "global standards." },
    lead: "CXOs and functional leaders who understand local operations and global standards, found through a discreet search run by one named lead.",
    summary: "CXOs and functional leaders who understand local operations and global standards.",
    get: [
      { title: "CXO and functional leadership", text: "Searches for chief officers and the leaders of functions, in India and the UAE." },
      { title: "Leadership and anchor hires for new centres", text: "For capability centres, leadership and anchor hires come first, before the team is built." },
      { title: "A discreet process", text: "Mandates and candidate details are handled as confidential business information, as set out below." },
      { title: "One named lead", text: "One partner, one named delivery lead. No handoffs between vendors." },
    ],
    stepsTitle: "From brief to shortlist",
    steps: [
      { step: "Brief", text: "We agree the role, the context it sits in, and what success looks like with you." },
      { step: "Market map", text: "We map where the people who could do the role sit today." },
      { step: "Approach", text: "We approach candidates directly and discreetly, on your behalf." },
      { step: "Assessment", text: "We assess each candidate against the brief, including reference checks." },
      { step: "Shortlist", text: "You meet a short, assessed list and decide who to take forward." },
    ],
    roles: ["CXO roles", "Functional heads", "Leadership and anchor hires for capability centres", "Senior leaders for India and UAE operations"],
    commercial: [{ name: "Search mandate", text: "A direct hire, run as a search mandate with terms agreed per engagement." }],
    faq: [
      { q: "Which roles do you search for?", a: "CXOs and functional leaders who understand local operations and global standards, including the leadership and anchor hires for new capability centres." },
      { q: "How do you keep a search confidential?", a: "We treat the mandate as confidential business information. Enquiry details are used to respond to you and discuss the engagement, and are shared only within the MIYO Global group entities." },
      { q: "How does a search run?", a: "In five steps: brief, market map, approach, assessment, and shortlist. Each is run by one named lead." },
      { q: "Can you hire the leadership for a new capability centre?", a: "Yes. When we plan a GCC build-out, leadership and anchor hires come first, and the team is built around them." },
    ],
  },
  {
    slug: "gcc-build-out",
    name: "GCC build-out",
    column: "managed",
    meta: {
      title: "GCC Build-Out and Captive Centres in India | MIYO Global",
      description: "Stand up a global capability centre in India: talent mapping, leadership hires, ramp plans and a Build-Operate-Transfer path to full ownership on plan.",
    },
    eyebrow: "Managed teams and GCC · Build-Operate-Transfer",
    h1: { before: "GCC build-out: a capability centre in India ", em: "you will own." },
    lead: `Turnkey talent mapping, leadership hiring, and team build-outs across ${HUBS}, with a structured path from first hires to a scaled, independent centre.`,
    summary: "Talent mapping, leadership hiring and team build-outs, with transfer to your ownership.",
    get: [
      { title: "Talent mapping and location strategy", text: `A view of where the talent you need sits across ${HUBS}.` },
      { title: "Leadership and anchor hires first", text: "The people who will run the centre are hired before the team around them." },
      { title: "Ramp plans with clear milestones", text: "A plan with clear milestones, from first hires to a scaled, independent centre." },
      { title: "Transfer, planned from day one", text: "We stand up and run your centre, then transfer to full ownership on plan." },
    ],
    stepsTitle: "Plan, stand up, scale, transfer",
    steps: [
      { step: "Map", text: "Talent mapping and location strategy across India's tech hubs." },
      { step: "Lead", text: "Leadership and anchor hires first." },
      { step: "Ramp", text: "Team build-out against a ramp plan with clear milestones." },
      { step: "Transfer", text: "Transfer to your ownership, planned from day one." },
    ],
    roles: ["Centre leadership and anchor hires", "Software engineers", "Data scientists", "Cloud architects", "Product managers", "Cloud, data, AI, and platform engineering teams"],
    commercial: [
      { name: "Build-Operate-Transfer", text: "We stand up and run your centre, then transfer to full ownership on plan." },
      { name: "Managed teams", text: "A full pod with our PM and QA layer while the centre ramps. We own SLAs and reporting." },
      { name: "Staff augmentation", text: "Vetted specialists embedded into your team, under your direction." },
    ],
    faq: [
      { q: "Where can the centre be located?", a: `Across India's tech hubs: ${HUBS}. Our operations HQ is in Hyderabad.` },
      { q: "What is Build-Operate-Transfer?", a: "We stand up and run your centre, then transfer it to your full ownership on plan. The transfer is planned from day one." },
      { q: "Who owns SLAs before the transfer?", a: "MIYO Global, until the centre transfers to you." },
      { q: "How do we start?", a: "Start with a GCC conversation. We plan the build-out from the first leadership hires and come back with a plan and ramp-up timelines." },
    ],
  },
  {
    slug: "rpo",
    name: "RPO",
    column: "specialist",
    ask: true,
    meta: {
      title: "Recruitment Process Outsourcing, India and UAE | MIYO Global",
      description: "Recruitment process outsourcing built on our source, vet, deploy and manage method: high-volume hiring run inside your process and under your brand if needed.",
    },
    eyebrow: "Specialist hiring · Recruitment process outsourcing",
    h1: { before: "Recruitment process outsourcing when hiring ", em: "outgrows", after: " your team." },
    lead: "We can take on recruitment inside your process, run with the same Source, Vet, Deploy, Manage method we use on every mandate and, where you need it, under your brand.",
    summary: "Recruitment run inside your process with our method, under your brand where needed.",
    get: [
      { title: "Machinery for large funnels", text: "High-volume and lateral recruitment, without losing quality or time-to-hire." },
      { title: "Vetting to one standard", text: "Role-specific testing, technical screening, and reference checks on every candidate." },
      { title: "Under your brand", text: "White-label by design: we work inside your tools and process, so candidates see your team." },
      { title: "Named ownership and reporting", text: "One named delivery lead, with escalation paths and regular reporting." },
    ],
    stepsTitle: "How an engagement runs",
    steps: [
      { step: "Source", text: "Targeted sourcing across specialist networks to find the right people, fast." },
      { step: "Vet", text: "Role-specific testing, technical screening, and reference checks." },
      { step: "Deploy", text: "People work inside your tools, process, and platform, under your brand." },
      { step: "Manage", text: "Human-in-the-loop QA, escalation paths, and regular reporting." },
    ],
    roles: ["High-volume and lateral hiring", "Technology roles across modern stacks", "Native-speaker and multilingual contributors", "Clinical reviewers and medical coders"],
    commercial: [
      { name: "Managed team", text: "A recruitment pod with our PM and QA layer. We own SLAs and reporting." },
      { name: "White-label", text: "Delivered behind the scenes, under your brand." },
    ],
    dossier: "ai-data",
    faq: [
      { q: "What does an RPO engagement include?", a: "Scope is confirmed per engagement. We build it from our existing models, a managed team or white-label delivery, and our Source, Vet, Deploy, Manage method." },
      { q: "Can you recruit under our brand?", a: "Yes. We work under your brand, inside your tools and process, so candidates and clients see your team." },
      { q: "Can you handle large funnels?", a: "Yes. Our high-volume and lateral practice runs recruitment for large funnels, without losing quality or time-to-hire." },
      { q: "Who owns delivery?", a: "Every engagement has named delivery ownership. With managed teams, our PM and QA layer owns SLAs and reporting." },
    ],
  },
  {
    slug: "global-hiring-eor",
    name: "Global hiring",
    column: "managed",
    ask: true,
    meta: {
      title: "Global Hiring in India and the UAE, No Entity | MIYO Global",
      description: "Talk to us about building a team in India or the UAE before you set up an entity, through staff augmentation, a managed team or Build-Operate-Transfer.",
    },
    eyebrow: "Managed teams and GCC · Global hiring",
    h1: { before: "Build a team in India or the UAE ", em: "before", after: " you set up an entity." },
    lead: "Talk to us about hiring in India or the UAE without first setting up an entity. We use our existing models, staff augmentation, managed teams, white-label and Build-Operate-Transfer, so people can work for you while you decide on a long-term structure.",
    summary: "Hiring in India or the UAE without first setting up an entity, through our existing models.",
    get: [
      { title: "Specialists in your team", text: "Staff augmentation: vetted specialists embedded into your team, under your direction." },
      { title: "A managed pod", text: "A full pod with our PM and QA layer. We own SLAs and reporting." },
      { title: "A centre you will own", text: "Build-Operate-Transfer: we stand up and run your centre, then transfer to full ownership on plan." },
      { title: "Compliance-backed in India", text: `Engagements are compliant with the ${STATUTES} requirements. UAE compliance detail on request.` },
    ],
    stepsTitle: "How an engagement runs",
    steps: [
      { step: "Brief", text: "You tell us the roles, the country and how you want the work run." },
      { step: "Model", text: "We agree the model: staff augmentation, a managed pod, or Build-Operate-Transfer." },
      { step: "Deploy", text: "People work inside your tools, process, and platform, under your brand." },
      { step: "Manage", text: "Human-in-the-loop QA, escalation paths, and regular reporting, or a planned transfer." },
    ],
    roles: ["Software engineers and cloud architects", "Data scientists and product managers", "Licensed clinicians and clinical reviewers", "Multilingual data and localization specialists"],
    rolesNote: "Locations: India (Hyderabad, Bangalore, Pune, Noida, Chennai) and the UAE (Ras Al Khaimah office).",
    commercial: [
      { name: "Staff augmentation", text: "Specialists embedded into your team, under your direction." },
      { name: "Managed pod", text: "A full pod with our PM and QA layer. We own SLAs and reporting." },
      { name: "Build-Operate-Transfer", text: "A centre we run, then transfer to full ownership on plan." },
    ],
    dossier: "healthcare",
    faq: [
      { q: "Do we need an entity in India to start?", a: "Talk to us first. Depending on the work, specialists can join through staff augmentation or a managed pod, and a centre can be built through Build-Operate-Transfer. Scope is confirmed per engagement." },
      { q: "Which compliance requirements apply in India?", a: `Engagements are compliant with the ${STATUTES} requirements.` },
      { q: "What about the UAE?", a: "Our UAE office is at the RAK DAO Business Centre in Ras Al Khaimah, operated by Prime Assets Education & Training Ltd., operating as Prime Learning. UAE compliance detail is shared on request." },
      { q: "Can we take the team in-house later?", a: "Yes, through Build-Operate-Transfer: we stand up and run your centre, then transfer it to your full ownership on plan." },
    ],
  },
];

export const getService = (slug: string) => SERVICES.find((s) => s.slug === slug);

/* ---------- /employers hub ---------- */

export const HUB = {
  meta: {
    title: "Staffing, Executive Search and GCC Build-Outs | MIYO Global",
    description: "Hire with an accountable partner in India and the UAE: specialist hiring, executive search, managed teams and GCC build-outs, with named delivery ownership.",
  },
  lead: "From a single hard-to-fill role to a complete capability centre, we source, vet, and deploy teams that plug into your operations and own outcomes.",
};

export type ArchColumn = { id: Service["column"]; name: string; line: string; links: { label: string; href: string }[] };

export const ARCHITECTURE: ArchColumn[] = [
  {
    id: "specialist",
    name: "Specialist hiring",
    line: "Permanent, contract and high-volume hiring, with healthcare and clinical specialists vetted and credentialed.",
    links: [
      { label: "Permanent hiring", href: "/employers/permanent-hiring" },
      { label: "Contract staffing", href: "/employers/contract-staffing" },
      { label: "Recruitment process outsourcing", href: "/employers/rpo" },
    ],
  },
  {
    id: "executive",
    name: "Executive search",
    line: "CXOs and functional leaders who understand local operations and global standards.",
    links: [
      { label: "Executive search", href: "/employers/executive-search" },
      { label: "Leadership hires for a new centre", href: "/employers/gcc-build-out" },
    ],
  },
  {
    id: "managed",
    name: "Managed teams and GCC",
    line: "Staff augmentation, managed pods, white-label delivery, and Build-Operate-Transfer capability centres.",
    links: [
      { label: "GCC build-out", href: "/employers/gcc-build-out" },
      { label: "Global hiring", href: "/employers/global-hiring-eor" },
      { label: "Managed digital delivery", href: "/digital-solutions" },
    ],
  },
];

/** Compliance matrix rows. UAE cells go only as far as published copy (entity, office); statutes are on request. */
export const COMPLIANCE_ROWS: { label: string; india: string | readonly string[]; uae: string | readonly string[] }[] = [
  { label: "Entity", india: "Miyo Global Private Limited", uae: "Prime Assets Education & Training Ltd., operating as Prime Learning" },
  { label: "Office", india: "Operations HQ, Madhapur, Hyderabad, Telangana", uae: "Office A, RAK DAO Business Centre, Ras Al Khaimah" },
  { label: "Delivery", india: `${HUBS}`, uae: "UAE delivery hub for MIYO Global and Prime Learning" },
  { label: "Compliance", india: COMPLIANCE_INDIA, uae: "UAE compliance detail on request" },
];

export const PRIME_STAFFING_LINE = "Our India staff augmentation practice also operates under Prime Learning.";

/* ---------- /employers/request-talent ---------- */

export const BRIEF = {
  meta: {
    title: "Request Talent: Send a Hiring Brief to MIYO Global Today",
    description: "Send a structured hiring brief for a role, a managed team or a GCC build-out in India or the UAE. We come back with a plan and ramp-up timelines for the work.",
  },
  lead: "A structured brief lets us come back with a plan and ramp-up timelines. Share what you know; only your name, work email and the role are required.",
  next: [
    { title: "We read your brief", text: "Your brief goes to our staffing team, who look at the role, the model and the location." },
    { title: "We come back with a plan", text: "A plan and ramp-up timelines for the work, and the questions we still need answered." },
    { title: "You choose where to start", text: "A pilot role, a managed pod, or a GCC conversation." },
  ],
  rungs: [
    { name: "Pilot role", commit: "One role and a brief", keep: "Direction of the work, inside your team" },
    { name: "Managed pod", commit: "A defined scope for a pod", keep: "Outcomes, with SLAs and reporting owned by us" },
    { name: "GCC conversation", commit: "A conversation about your centre", keep: "Full ownership of the centre, on plan" },
  ],
  hiringTypes: [
    { value: "permanent", label: "Permanent" },
    { value: "contract", label: "Contract" },
    { value: "executive-search", label: "Executive search" },
    { value: "managed-team", label: "Managed team" },
    { value: "gcc-build-out", label: "GCC build-out" },
    { value: "not-sure", label: "Not sure yet" },
  ],
  locations: [
    { value: "india", label: "India" },
    { value: "uae", label: "UAE" },
    { value: "both", label: "India and the UAE" },
  ],
  email: CONTACT_EMAIL,
};

/* ---------- /digital-solutions ---------- */

export const DIGITAL = {
  meta: {
    title: "AI Data, Localization and Trust and Safety | MIYO Global",
    description: "Managed digital delivery from India and the UAE: AI data services, localization in 120+ languages, healthcare AI review, trust and safety, and training.",
  },
  lead: "Beyond seats, we deliver the work: AI data operations, multilingual localization, trust and safety, and enterprise training, run as managed services with measurable quality.",
  faq: [
    { q: "What do you deliver as a managed service?", a: "AI data services, localization and multilingual work, healthcare AI review, and trust and safety operations, with human review and QA built in." },
    { q: "How many languages do you cover?", a: "Our localization pipelines run across 120+ languages: translation, review, LQA, terminology, and subtitling, with human review at every step." },
    { q: "Who reviews health-related AI output?", a: "Licensed clinicians review AI health output for safety and accuracy. In one engagement, licensed US physicians reviewed AI-generated health answers, and a 10-day pilot extended to three months on performance." },
    { q: "Can the work run inside our platform?", a: "Yes. Native speakers and trained annotators collect, label, and validate data inside your platform, and people work inside your tools and process, under your brand." },
  ] satisfies Faq[],
};
