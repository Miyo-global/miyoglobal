import type { ReactNode } from "react";
import { CookieBar } from "@/components/cookie-bar";
import { GoogleTag } from "@/components/google-tag";
import { TrackClicks } from "./TrackClicks";
import { MobileActions } from "./MobileActions";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/** Header, main, footer, cookie bar and analytics for every public page (site pages and the blog). */
export function SiteShell({ children, active }: { children: ReactNode; active?: string }) {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <SiteHeader active={active} />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter />
      <MobileActions />
      <CookieBar />
      <GoogleTag />
      <TrackClicks />
    </>
  );
}
