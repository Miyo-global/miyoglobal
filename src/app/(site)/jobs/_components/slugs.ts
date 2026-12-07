/** Real role slugs end with the sheet's job reference, "-dm053" (or "-dm053-2" when two open rows share a title and ref). */
export const REAL_REF_SLUG = /-dm\d+(?:-\d+)?$/;
export const isRealRefSlug = (slug: string) => REAL_REF_SLUG.test(slug);
/** One path segment under /jobs that could be a role page. */
export const JOB_SLUG_PATH = /^\/jobs\/([a-z0-9-]+)$/;
