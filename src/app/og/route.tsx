import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { BRAND } from "@/lib/brand";

// One generator for every page's 1200x630 share image: navy ground, serif title, real logo. Cached at the edge for a day.
export const runtime = "nodejs";

let logo: string | null = null;
let serif: Buffer | null = null;
async function logoData() {
  logo ??= `data:image/png;base64,${(await readFile(join(process.cwd(), "public/images/logo-web.png"))).toString("base64")}`;
  return logo;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const title = (url.searchParams.get("t") ?? "MIYO Global").slice(0, 90);
  const eyebrow = (url.searchParams.get("e") ?? "MIYO Global").slice(0, 40).toUpperCase();
  // Instrument Serif (SIL Open Font License), bundled so the image never depends on a network fetch.
  serif ??= await readFile(join(process.cwd(), "src/assets/InstrumentSerif-Regular.ttf")).catch(() => null);
  const font = serif;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: BRAND.navy, color: BRAND.onNavy }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={await logoData()} width={133} height={72} alt="" style={{ background: BRAND.paper, padding: 8 }} />
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, color: BRAND.gold }}>{eyebrow}</div>
        </div>
        <div style={{ display: "flex", fontFamily: font ? "Instrument Serif" : "serif", fontSize: title.length > 60 ? 64 : 80, lineHeight: 1.05, maxWidth: 1000 }}>{title}</div>
        <div style={{ display: "flex", height: 2, width: 120, background: BRAND.gold }} />
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: font ? [{ name: "Instrument Serif", data: font, style: "normal", weight: 400 }] : undefined,
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800, immutable" },
    },
  );
}
