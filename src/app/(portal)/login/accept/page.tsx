import { ActionForm } from "@/components/portal/forms";
import { Notice, words } from "@/components/portal/ui";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { findInvitation } from "@/server/recruit/staff";
import { one, type Search } from "@/server/recruit/web";
import { acceptInvitationAction } from "../../actions";

export const metadata = { title: "Accept your invitation", referrer: "no-referrer" as const };

export default async function AcceptPage({ searchParams }: { searchParams: Search }) {
  const token = one(await searchParams, "token") ?? "";
  const inv = token ? await findInvitation(token) : null;
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto flex w-full max-w-xl flex-col gap-5 px-4 py-12 sm:px-6">
        <h1 className="font-headline text-headline-md-mobile lg:text-headline-md text-on-surface">Join MIYO Desk</h1>
        {inv ? (
          <>
            <p className="font-body text-body-md text-on-surface-variant">
              Hello {inv.name}. This creates a {words(inv.role)} account for <strong className="text-on-surface">{inv.email}</strong>. Next you sign in with an emailed code and set up an authenticator app.
            </p>
            <ActionForm action={acceptInvitationAction} submit="Accept the invitation" busy="Creating your account…">
              <input type="hidden" name="token" value={token} />
            </ActionForm>
          </>
        ) : (
          <Notice tone="err">This invitation has expired or was already used. Ask your Superadmin for a new one.</Notice>
        )}
      </main>
    </>
  );
}
