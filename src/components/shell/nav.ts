/** The header links. public/home/index.html has the same ones, in the same order (checked in e2e/site.spec.ts). */
export const NAV = [
  { href: "/staffing-solutions", label: "Staffing" },
  { href: "/digital-solutions", label: "Digital" },
  { href: "/case-studies", label: "Case studies" },
  { href: "/about", label: "About" },
  { href: "/apply", label: "Apply" },
  { href: "/login", label: "Login" },
] as const;

/** The menu on small screens. */
export const MENU = [
  { href: "/", label: "Home" },
  ...NAV.slice(0, 4),
  { href: "/blog", label: "Blog" },
  { href: "/referrals", label: "Referrals" },
  ...NAV.slice(4),
] as const;

export const FOOTER_NEXT = [
  { href: "/staffing-solutions", label: "Hire", text: "Explore staffing solutions" },
  { href: "/apply", label: "Apply", text: "Find an open role" },
  { href: "/referrals", label: "Refer", text: "Recommend someone you know" },
] as const;

export const FOOTER_COMPANY = [
  { href: "/staffing-solutions", label: "Staffing Solutions" },
  { href: "/digital-solutions", label: "Digital Solutions" },
  { href: "/case-studies", label: "Case studies" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About us" },
  { href: "/contact", label: "Contact" },
] as const;

export const FOOTER_LEGAL = [
  { href: "/editorial-policy", label: "Editorial policy" },
  { href: "/privacy-policy", label: "Privacy & Cookies" },
  { href: "/terms", label: "Terms" },
  { href: "/disclosure", label: "Disclosure" },
] as const;

export const isActive = (href: string, path: string) => (href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`));
