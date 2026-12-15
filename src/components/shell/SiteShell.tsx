import type { ReactNode } from "react";
import { CookieBar } from "@/components/cookie-bar";
import { GoogleTag } from "@/components/google-tag";
import { portalEnabled } from "@/server/candidates";
import { PreviewBar } from "./PreviewBar";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { TrackClicks } from "./TrackClicks";

/** Header, main, footer, cookie bar and analytics for every public page (site pages and the blog). */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:rounded-DEFAULT focus:bg-accent focus:text-on-accent font-label text-label-md"
      >
        Skip to content
      </a>
      <PreviewBar />
      <SiteHeader portal={portalEnabled()} />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <SiteFooter />
      <CookieBar />
      <GoogleTag />
      <TrackClicks />
    </div>
  );
}
