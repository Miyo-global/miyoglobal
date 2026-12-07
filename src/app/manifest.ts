import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";
import { SITE_NAME } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "MIYO",
    start_url: "/",
    display: "browser",
    background_color: BRAND.paper,
    theme_color: BRAND.navy,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
