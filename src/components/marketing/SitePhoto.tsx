import Image, { type StaticImageData } from "next/image";

/** Page photo for the Stitch photo slots (rounded, bordered, fixed ratio). */
export function SitePhoto({ src, alt, ratio, priority = false }: { src: StaticImageData | string; alt: string; ratio: "video" | "4/3"; priority?: boolean }) {
  return (
    <div className={`relative overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low ${ratio === "video" ? "aspect-video" : "aspect-[4/3]"}`}>
      <Image src={src} alt={alt} fill priority={priority} placeholder={typeof src === "string" ? "empty" : "blur"} sizes="(min-width: 1280px) 600px, (min-width: 1024px) 50vw, 100vw" className="object-cover" />
    </div>
  );
}
