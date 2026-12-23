import { draftMode } from "next/headers";

/** Shown only in Studio preview (draft mode): the page includes unpublished Site content. */
export async function PreviewBar() {
  if (!(await draftMode()).isEnabled) return null;
  return (
    <div role="status" className="sticky top-0 z-50 bg-accent text-on-accent font-label text-label-md">
      <div className="max-w-7xl mx-auto px-5 xl:px-10 py-2 flex items-center justify-between gap-4">
        <span>Preview: this page shows unpublished changes from Studio.</span>
        {/* A plain link: the exit route clears the preview cookie and comes back to this page. */}
        <a href="/api/cms/exit-preview" className="underline underline-offset-4">
          Exit preview
        </a>
      </div>
    </div>
  );
}
