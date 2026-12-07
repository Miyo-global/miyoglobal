import homeDelivery from "@/assets/photos/home-delivery.webp";
import homeHero from "@/assets/photos/home-hero.webp";
import staffing from "@/assets/photos/staffing.webp";
import digital from "@/assets/photos/digital.webp";

/** Stitch photo slots. Illustrative, AI-generated images supplied by MIYO on 2026-12-07; replace with real photos when available. */
export const PHOTOS = {
  homeHero: { src: homeHero, alt: "A team working together around a table in a bright, modern office" },
  homeDelivery: { src: homeDelivery, alt: "Three delivery leads reviewing charts on a large screen" },
  staffing: { src: staffing, alt: "An engineering and finance team at their desks in an open-plan office" },
  digital: { src: digital, alt: "Specialists with headsets reviewing audio data on a monitor" },
} as const;
