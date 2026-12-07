/** Site navigation: the audience split (employers / candidates) is labelled literally. */
export type NavLink = { href: string; label: string; note?: string };
export type NavGroup = { id: string; label: string; href: string; columns: { title: string; links: NavLink[] }[] };

export const NAV: NavGroup[] = [
  {
    id: "employers",
    label: "For employers",
    href: "/employers",
    columns: [
      {
        title: "Hiring services",
        links: [
          { href: "/employers/permanent-hiring", label: "Permanent hiring", note: "Direct hire across technology and functions" },
          { href: "/employers/contract-staffing", label: "Contract staffing", note: "Contract, contract-to-hire and surge" },
          { href: "/employers/executive-search", label: "Executive search", note: "CXOs and functional leaders" },
          { href: "/employers/rpo", label: "Recruitment process outsourcing", note: "High-volume and lateral hiring" },
        ],
      },
      {
        title: "Build and deliver",
        links: [
          { href: "/employers/gcc-build-out", label: "GCC build-out", note: "Capability centres and Build-Operate-Transfer" },
          { href: "/employers/global-hiring-eor", label: "Global hiring", note: "Hiring in India and the UAE" },
          { href: "/digital-solutions", label: "Digital solutions", note: "AI data, localization, trust and safety" },
          { href: "/case-studies", label: "Case studies", note: "Three engagements, with their numbers" },
        ],
      },
      {
        title: "Start here",
        links: [
          { href: "/employers", label: "How we hire", note: "Models, process and compliance" },
          { href: "/employers/request-talent", label: "Request talent", note: "Send a structured brief" },
        ],
      },
    ],
  },
  {
    id: "candidates",
    label: "For candidates",
    href: "/candidates",
    columns: [
      {
        title: "Find work",
        links: [
          { href: "/jobs", label: "Search jobs", note: "Open roles across India and the UAE" },
          { href: "/candidates/register", label: "Register your CV", note: "Tell us what you are looking for" },
          { href: "/candidates", label: "How MIYO works for you" },
        ],
      },
      {
        title: "Resources",
        links: [
          { href: "/candidates/resources", label: "Career resources", note: "CV, interview and safe-hiring tips" },
          { href: "/referrals", label: "Refer and earn", note: "Refer a candidate for an open mandate" },
          { href: "/careers", label: "Careers at MIYO" },
        ],
      },
    ],
  },
  {
    id: "industries",
    label: "Industries",
    href: "/industries",
    columns: [
      {
        title: "Industries",
        links: [
          { href: "/industries/technology", label: "Technology" },
          { href: "/industries/gcc-captive-centres", label: "GCC & captive centres" },
          { href: "/industries/healthcare-life-sciences", label: "Healthcare & life sciences" },
          { href: "/industries/ai-data-localization", label: "AI data & localization" },
        ],
      },
    ],
  },
  {
    id: "insights",
    label: "Insights",
    href: "/insights",
    columns: [
      {
        title: "Insights",
        links: [
          { href: "/insights", label: "All insights" },
          { href: "/blog", label: "MIYO Journal" },
          { href: "/insights/salary-guide", label: "Salary guide", note: "Sample data" },
        ],
      },
    ],
  },
  {
    id: "about",
    label: "About",
    href: "/about",
    columns: [
      {
        title: "Company",
        links: [
          { href: "/about", label: "About MIYO Global" },
          { href: "/locations", label: "Locations" },
          { href: "/careers", label: "Careers" },
          { href: "/contact", label: "Contact" },
        ],
      },
    ],
  },
];

export const FOOTER: { title: string; links: NavLink[] }[] = [
  {
    title: "Employers",
    links: [
      { href: "/employers", label: "How we hire" },
      { href: "/employers/permanent-hiring", label: "Permanent hiring" },
      { href: "/employers/contract-staffing", label: "Contract staffing" },
      { href: "/employers/executive-search", label: "Executive search" },
      { href: "/employers/gcc-build-out", label: "GCC build-out" },
      { href: "/digital-solutions", label: "Digital solutions" },
      { href: "/employers/request-talent", label: "Request talent" },
    ],
  },
  {
    title: "Candidates",
    links: [
      { href: "/jobs", label: "Search jobs" },
      { href: "/candidates/register", label: "Register your CV" },
      { href: "/candidates/resources", label: "Career resources" },
      { href: "/referrals", label: "Refer and earn" },
    ],
  },
  {
    title: "Industries",
    links: [
      { href: "/industries/technology", label: "Technology" },
      { href: "/industries/gcc-captive-centres", label: "GCC & captive centres" },
      { href: "/industries/healthcare-life-sciences", label: "Healthcare & life sciences" },
      { href: "/industries/ai-data-localization", label: "AI data & localization" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/case-studies", label: "Case studies" },
      { href: "/insights", label: "Insights" },
      { href: "/locations", label: "Locations" },
      { href: "/careers", label: "Careers" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy-policy", label: "Privacy & cookies" },
      { href: "/terms", label: "Terms" },
      { href: "/disclosure", label: "Disclosure" },
      { href: "/editorial-policy", label: "Editorial policy" },
    ],
  },
];
