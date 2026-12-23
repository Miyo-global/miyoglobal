import Link from "next/link";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { Notice } from "@/components/portal/ui";
import { safeNext } from "@/server/recruit/identity";
import { currentState, one, type Search } from "@/server/recruit/web";
import { CodeForm } from "./CodeForm";

export const TABS = {
  candidate: { label: "Candidates", title: "Find work through MIYO", text: "Apply for open roles, keep your CV in one place and follow each application.", email: "Email address", help: "New here? The same code creates your account. There is no password." },
  company: { label: "Companies", title: "Hire with MIYO", text: "Send hiring briefs to our desk, follow their progress and review the people we shortlist for you.", email: "Work email", help: "New companies start here too. Use your work address, not a personal one." },
  miyodesk: { label: "MIYO Desk", title: "MIYO Desk", text: "For MIYO Global's recruitment team. Accounts are by invitation, and every sign-in needs an authenticator app.", email: "Work email", help: "No invitation yet? Ask your Superadmin." },
} as const;
export type Tab = keyof typeof TABS;
export const isTab = (s: string): s is Tab => Object.hasOwn(TABS, s);

export async function LoginScreen({ kind, searchParams }: { kind: Tab; searchParams: Search }) {
  const sp = await searchParams;
  const next = one(sp, "next") ?? "";
  const s = await currentState();
  if (s.state === "mfa") redirect("/login/authenticator");
  if (s.state === "ok") redirect(safeNext(next, s.actor.role));
  const t = TABS[kind];
  return (
    <>
      <SiteHeader />
      <main id="main" className="bg-surface-container-low min-h-[calc(100vh-5rem)]">
        <div className="mx-auto grid w-full max-w-6xl items-start gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-16 lg:px-8 lg:py-20">
          <div className="flex flex-col gap-3 lg:pt-6">
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface text-balance">{t.title}</h1>
            <p className="max-w-[34rem] font-body text-body-lg text-on-surface-variant">{t.text}</p>
          </div>
          <div className="min-w-0 rounded-xl border border-outline-variant bg-surface p-5 sm:p-7">
            <nav aria-label="Kind of account" className="grid grid-cols-3 gap-1 rounded-md bg-surface-container p-1">
              {(Object.keys(TABS) as Tab[]).map((k) => (
                <Link key={k} href={`/login/${k}`} aria-current={k === kind ? "page" : undefined} className={`flex min-h-11 items-center justify-center rounded-DEFAULT px-1 text-center font-label text-label-md ${k === kind ? "bg-surface text-on-surface font-semibold shadow-sm" : "text-on-surface-variant hover:text-on-surface"}`}>
                  {TABS[k].label}
                </Link>
              ))}
            </nav>
            <div className="mt-6 flex flex-col gap-5">
              {one(sp, "accepted") && <Notice tone="ok">Invitation accepted. Get a code to sign in, then set up your authenticator app.</Notice>}
              {next.startsWith("/apply") && kind === "candidate" && <Notice>Confirm your email to continue. Your chosen role and details are waiting on the application form.</Notice>}
              <CodeForm key={kind} kind={kind === "miyodesk" ? "staff" : kind} label={t.email} help={t.help} next={next} email={one(sp, "email") ?? ""} />
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
