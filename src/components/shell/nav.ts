/** The two sides of the homepage. `pages` belong to one side and mark it in the header. */
export const WHO = [
  { href: "/", label: "Employers", pages: ["/staffing-solutions", "/digital-solutions", "/case-studies"] },
  { href: "/?for=jobseekers", label: "Jobseekers", pages: ["/apply", "/referrals"] },
];

/** The header links and their picture menus (public/home/assets/menu). public/home/index.html has the same ones, in the same order (checked in e2e/site.spec.ts). */
export const NAV = [
  {
    href: "/staffing-solutions",
    label: "Staffing",
    menu: [
      { href: "/staffing-solutions#gcc", label: "GCC centres", img: "gcc" },
      { href: "/staffing-solutions#technology", label: "IT & technology", img: "technology" },
      { href: "/staffing-solutions#executive-search", label: "Executive search", img: "executive-search" },
      { href: "/staffing-solutions#high-volume", label: "High volume", img: "high-volume" },
      { href: "/staffing-solutions#healthcare", label: "Healthcare", img: "healthcare" },
      { href: "/staffing-solutions#surge", label: "Surge & contract", img: "surge" },
    ],
  },
  {
    href: "/digital-solutions",
    label: "Digital",
    menu: [
      { href: "/digital-solutions#ai-data", label: "AI data services", img: "ai-data" },
      { href: "/digital-solutions#localization", label: "Localization", img: "localization" },
      { href: "/digital-solutions#healthcare-ai", label: "Healthcare AI & safety", img: "trust-safety" },
      { href: "/digital-solutions#training", label: "Corporate training", img: "training" },
    ],
  },
  {
    href: "/case-studies",
    label: "Case studies",
    menu: [
      { href: "/case-studies#healthcare", label: "Physician AI review", img: "healthcare" },
      { href: "/case-studies#radiology", label: "Radiology reporting", img: "radiology" },
      { href: "/case-studies#ai-data", label: "Multilingual labelling", img: "ai-data" },
    ],
  },
  {
    href: "/about",
    label: "About",
    menu: [
      { href: "/about", label: "Our approach", img: "about" },
      { href: "/about#about-presence", label: "Offices", img: "office" },
      { href: "/about#about-leaders", label: "Leadership", img: "leaders" },
      { href: "/blog", label: "Blog", img: "blog" },
    ],
  },
  {
    href: "/apply",
    label: "Apply",
    menu: [
      { href: "/apply#apply-form", label: "Open roles", img: "roles" },
      { href: "/apply#apply-steps", label: "How it works", img: "steps" },
      { href: "/referrals", label: "Refer someone", img: "refer" },
    ],
  },
] as const;

/** Its own pill, not one of the links. */
export const LOGIN = { href: "/login", label: "Login" } as const;

/** The menu on small screens. */
export const MENU = [
  { href: "/", label: "Home" },
  ...NAV.slice(0, 4),
  { href: "/blog", label: "Blog" },
  { href: "/referrals", label: "Referrals" },
  ...NAV.slice(4),
  LOGIN,
] as const;

/** Footer columns. public/home/index.html has the same ones (checked in e2e/site.spec.ts). */
export const FOOTER = [
  {
    title: "Services",
    links: [
      { href: "/staffing-solutions", label: "Staffing solutions" },
      { href: "/digital-solutions", label: "Digital solutions" },
      { href: "/case-studies", label: "Case studies" },
      { href: "/contact", label: "Hire a team" },
    ],
  },
  {
    title: "Candidates",
    links: [
      { href: "/apply", label: "Open roles" },
      { href: "/referrals", label: "Refer someone" },
      { href: "/login", label: "Login" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/blog", label: "Blog" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/editorial-policy", label: "Editorial policy" },
      { href: "/privacy-policy", label: "Privacy & Cookies" },
      { href: "/terms", label: "Terms" },
      { href: "/disclosure", label: "Disclosure" },
    ],
  },
] as const;

export const isActive = (href: string, path: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
