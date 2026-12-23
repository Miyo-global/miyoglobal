import { Shell } from "@/components/portal/Shell";
import { unreadCount } from "@/server/recruit/notify";
import { pageActor } from "@/server/recruit/web";

export default async function CandidateLayout({ children }: { children: React.ReactNode }) {
  const actor = await pageActor("candidate");
  return (
    <Shell
      area="Candidate"
      person={actor.name}
      detail={actor.email}
      nav={[
        { href: "/candidate/dashboard", label: "Dashboard", icon: "groups" },
        { href: "/apply", label: "Browse jobs", icon: "search" },
        { href: "/candidate/applications", label: "Applications", icon: "work" },
        { href: "/candidate/profile", label: "Profile and CV", icon: "description" },
        { href: "/candidate/notifications", label: "Notifications", icon: "mail", badge: await unreadCount(actor) },
        { href: "/candidate/settings", label: "Settings", icon: "shield" },
      ]}
    >
      {children}
    </Shell>
  );
}
