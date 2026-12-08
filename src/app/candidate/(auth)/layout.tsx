import Link from "next/link";
import { Logo } from "@/components/candidate/Logo";

/** Stitch candidate_login_registration header and centred card area, shared by sign in, verify and reset. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const ats = (process.env.ATS_URL ?? "").replace(/\/+$/, "");
  return (
    <>
      <header className="bg-surface border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 h-20 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-4">
            <Link href="/careers" className="font-label text-label-md text-on-surface-variant hover:text-on-surface">
              Browse Open Positions
            </Link>
            <a href={`${ats}/sign-in`} className="font-label text-label-sm text-on-surface-variant hover:text-on-surface">
              Internal ATS Login
            </a>
          </div>
        </div>
      </header>
      <main id="main" className="flex-1 flex items-center justify-center py-12 px-6">
        <div className="w-full max-w-md p-8 rounded-lg bg-surface border border-outline-variant flex flex-col gap-6">{children}</div>
      </main>
    </>
  );
}
