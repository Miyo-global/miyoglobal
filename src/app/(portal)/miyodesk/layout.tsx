import { Shell } from "@/components/portal/Shell";
import type { NavItem } from "@/components/portal/NavLinks";
import { words } from "@/components/portal/ui";
import { can } from "@/server/recruit/authz";
import { unreadCount } from "@/server/recruit/notify";
import { pageActor } from "@/server/recruit/web";

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const actor = await pageActor("miyodesk");
  const nav: (NavItem | false)[] = [
    { href: "/miyodesk/dashboard", label: "Dashboard", icon: "speed" },
    { href: "/miyodesk/jobs", label: "Jobs", icon: "work" },
    { href: "/miyodesk/applications", label: "Applications", icon: "description" },
    { href: "/miyodesk/candidates", label: "Candidates", icon: "person_search" },
    can(actor, "companies.review") && { href: "/miyodesk/companies", label: "Companies", icon: "corporate_fare" },
    { href: "/miyodesk/requirements", label: "Requirements", icon: "filter_list" },
    can(actor, "staff.manage") && { href: "/miyodesk/team", label: "Team", icon: "groups" },
    can(actor, "audit.view") && { href: "/miyodesk/audit-logs", label: "Audit logs", icon: "gavel" },
    { href: "/miyodesk/notifications", label: "Notifications", icon: "mail", badge: await unreadCount(actor) },
    { href: "/miyodesk/settings", label: "Settings", icon: "shield" },
  ];
  return (
    <Shell area="MIYO Desk" person={actor.name} detail={words(actor.role)} nav={nav.filter((n): n is NavItem => Boolean(n))}>
      {children}
    </Shell>
  );
}
