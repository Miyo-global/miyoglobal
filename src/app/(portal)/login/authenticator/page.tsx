import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { homeFor } from "@/server/recruit/identity";
import { currentState } from "@/server/recruit/web";
import { signOutAction } from "../../actions";
import { MfaForm } from "./MfaForm";

export const metadata = { title: "Authenticator" };

export default async function AuthenticatorPage() {
  const s = await currentState();
  if (s.state === "none") redirect("/login/miyodesk");
  if (s.state === "ok") redirect(homeFor(s.actor.role));
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto flex w-full max-w-xl flex-col gap-5 px-4 py-12 sm:px-6">
        <h1 className="font-headline text-headline-md-mobile lg:text-headline-md text-on-surface">{s.enrolled ? "Enter your authenticator code" : "Set up your authenticator app"}</h1>
        <MfaForm enrolled={s.enrolled} />
        <form action={signOutAction}>
          <button className="min-h-11 font-label text-label-md text-on-surface-variant underline underline-offset-4">Cancel and log out</button>
        </form>
      </main>
    </>
  );
}
