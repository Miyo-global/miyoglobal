import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { BRAND } from "@/lib/brand";
import { getPostBySlug } from "@/server/services/public";

// Per-post 1200x630 share image, drawn like /og: navy ground, Instrument Serif title, the real logo, one gold rule.
export const runtime = "nodejs";

let logo: string | null = null;
let serif: Buffer | null = null;

/** Never cut a title mid-word: keep whole words up to `max` characters and close with an ellipsis only when cut. */
function fit(title: string, max: number) {
  const t = title.trim().replace(/\s+/g, " ");
  if (t.length <= max) return t;
  const head = t.slice(0, max);
  const space = head.lastIndexOf(" ");
  return `${(space > 0 ? head.slice(0, space) : head).replace(/[\s,;:|–—-]+$/, "")}…`;
}

export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const data = await getPostBySlug((await ctx.params).slug);
  if (!data) return new Response(null, { status: 404 });
  logo ??= `data:image/png;base64,${(await readFile(join(process.cwd(), "public/images/logo-web.png"))).toString("base64")}`;
  // Instrument Serif (SIL Open Font License), bundled so the image never depends on a network fetch.
  serif ??= await readFile(join(process.cwd(), "src/assets/InstrumentSerif-Regular.ttf")).catch(() => null);
  const font = serif;
  const title = fit(data.post.ogTitle || data.post.title, 120);
  const size = title.length > 90 ? 56 : title.length > 60 ? 66 : 80;
  const eyebrow = `MIYO JOURNAL${data.categoryName ? ` · ${data.categoryName.toUpperCase()}` : ""}`.slice(0, 48);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: BRAND.navy, color: BRAND.onNavy }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo} width={133} height={72} alt="" style={{ background: BRAND.paper, padding: 8 }} />
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, color: BRAND.gold }}>{eyebrow}</div>
        </div>
        <div style={{ display: "flex", fontFamily: font ? "Instrument Serif" : "serif", fontSize: size, lineHeight: 1.05, maxWidth: 1040 }}>{title}</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", height: 2, width: 120, background: BRAND.gold }} />
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 2, color: BRAND.onNavy, opacity: 0.72 }}>miyoglobal.com/blog</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: font ? [{ name: "Instrument Serif", data: font, style: "normal", weight: 400 }] : undefined,
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" },
    },
  );
}
