import { signOut } from "@/app/candidate/actions";
import { Logo } from "@/components/candidate/Logo";
import { PortalNav } from "@/components/candidate/PortalNav";
import { getMe } from "@/server/candidates";

export const dynamic = "force-dynamic";

/** Stitch candidate portal header (dashboard, profile, referrals). Redirects to /candidate/login without a valid session. */
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = await getMe();
  return (
    <>
      <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <Logo href="/candidate" label="Candidate Portal" />
            <PortalNav />
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline font-body text-body-sm text-on-surface-variant">
              {me.profile.fullName}
            </span>
            <form action={signOut}>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-DEFAULT border border-outline-variant font-label text-label-sm text-on-surface hover:bg-surface-container-low"
              >
                Logout
              </button>
            </form>
          </div>
        </div>
      </header>
      <main id="main" className="flex-1 py-10">
        {children}
      </main>
    </>
  );
}
