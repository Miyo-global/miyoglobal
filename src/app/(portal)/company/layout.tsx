import { Shell } from "@/components/portal/Shell";
import type { NavItem } from "@/components/portal/NavLinks";
import { unreadCount } from "@/server/recruit/notify";
import { pageActor } from "@/server/recruit/web";

export default async function CompanyLayout({ children }: { children: React.ReactNode }) {
  const actor = await pageActor("company");
  const nav: NavItem[] = actor.company
    ? [
        { href: "/company/dashboard", label: "Dashboard", icon: "domain" },
        { href: "/company/requirements", label: "Hiring briefs", icon: "description" },
        { href: "/company/jobs", label: "Your jobs", icon: "work" },
        { href: "/company/profile", label: "Company profile", icon: "corporate_fare" },
        { href: "/company/verification", label: "Verification", icon: "verified_user" },
        { href: "/company/notifications", label: "Notifications", icon: "mail", badge: await unreadCount(actor) },
        { href: "/company/settings", label: "Settings", icon: "shield" },
      ]
    : [
        { href: "/company/onboarding", label: "Set up", icon: "domain" },
        { href: "/company/settings", label: "Settings", icon: "shield" },
      ];
  return (
    <Shell area="Company" person={actor.name} detail={actor.company ? actor.email : "Setting up"} nav={nav}>
      {children}
    </Shell>
  );
}
