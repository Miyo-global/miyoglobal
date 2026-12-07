import Image, { type StaticImageData } from "next/image";

/**
 * Page photo for the Stitch photo slots. The current set is illustrative (AI-generated, not real
 * MIYO people or offices), so every photo carries a visible "Illustrative image" label.
 * Set `illustrative={false}` only for real MIYO photos shared with consent.
 */
export function SitePhoto({
  src,
  alt,
  ratio,
  priority = false,
  illustrative = true,
}: {
  src: StaticImageData;
  alt: string;
  ratio: "video" | "4/3";
  priority?: boolean;
  illustrative?: boolean;
}) {
  return (
    <figure className={`relative overflow-hidden rounded-lg border border-outline-variant bg-surface-container-low ${ratio === "video" ? "aspect-video" : "aspect-[4/3]"}`}>
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        placeholder="blur"
        sizes="(min-width: 1280px) 600px, (min-width: 1024px) 50vw, 100vw"
        className="object-cover"
      />
      {illustrative && (
        <figcaption className="absolute bottom-2 left-2 rounded-DEFAULT bg-primary/80 px-2 py-1 font-label text-label-sm text-on-primary">
          Illustrative image
        </figcaption>
      )}
    </figure>
  );
}
