import { signOutAction, signOutEverywhereAction, markReadAction } from "@/app/(portal)/actions";
import type { Actor } from "@/server/recruit/authz";
import { myNotifications } from "@/server/recruit/notify";
import Link from "next/link";
import { ActionForm } from "./forms";
import { BTN, Empty, Facts, PageHead, Section, When, words } from "./ui";

export function AccountSettings({ actor }: { actor: Actor }) {
  return (
    <>
      <PageHead title="Account settings" />
      <Section title="Sign-in">
        <Facts items={[["Email", actor.email], ["Account", words(actor.role)], ["How you sign in", actor.role === "CANDIDATE" || actor.role === "COMPANY" ? "A code sent to your email" : "A code sent to your email, then your authenticator app"]]} />
      </Section>
      <Section title="Sessions">
        <p className="max-w-prose font-body text-body-md text-on-surface-variant">Used a shared computer, or lost a device? Sign it out from here.</p>
        <div className="flex flex-wrap gap-3">
          <ActionForm action={signOutEverywhereAction} submit="Log out other devices" busy="Logging out…" variant="secondary">
            <input type="hidden" name="keep" value="1" />
          </ActionForm>
          <ActionForm action={signOutEverywhereAction} submit="Log out everywhere" busy="Logging out…" variant="danger" />
          <form action={signOutAction}>
            <button className={BTN.secondary}>Log out</button>
          </form>
        </div>
      </Section>
    </>
  );
}

export async function Notifications({ actor }: { actor: Actor }) {
  const rows = await myNotifications(actor);
  return (
    <>
      <PageHead title="Notifications">
        {rows.some((n) => !n.readAt) && (
          <form action={markReadAction}>
            <button className={BTN.secondary}>Mark all as read</button>
          </form>
        )}
      </PageHead>
      {rows.length ? (
        <ul className="border-t border-outline-variant">
          {rows.map((n) => (
            <li key={n.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-outline-variant py-4 font-body text-body-md">
              <div className="min-w-0">
                {n.href ? <Link href={n.href} className={`underline-offset-4 hover:underline ${n.readAt ? "" : "font-semibold"}`}>{n.title}</Link> : <span className={n.readAt ? "" : "font-semibold"}>{n.title}</span>}
                {!n.readAt && <span className="sr-only"> (unread)</span>}
                {n.body && <p className="break-words text-body-sm text-on-surface-variant">{n.body}</p>}
              </div>
              <span className="text-body-sm text-on-surface-variant"><When at={n.createdAt} /></span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Nothing yet. Updates about your work with MIYO appear here.</Empty>
      )}
    </>
  );
}
