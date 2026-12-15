import type { StaticImageData } from "next/image";
import { PHOTOS } from "@/content/photos";
import type { CmsImage } from "./fields";

export type SitePhotoSrc = { src: StaticImageData | string; alt: string };

/** A Studio-chosen image when one is set, else the built-in photo for that slot. */
export function photo(slot: keyof typeof PHOTOS, chosen: CmsImage | null | undefined): SitePhotoSrc {
  return chosen ? { src: chosen.url, alt: chosen.alt } : PHOTOS[slot];
}
