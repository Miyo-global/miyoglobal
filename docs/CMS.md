# Site content (CMS)

The site's copy is edited in the **CMS** at `NEXT_PUBLIC_CMS_URL` (default `https://cms.miyoglobal.com`, served by the
staging project). The CMS runs the Studio screens (Site content, posts, media, categories, authors) on its own host and
sign-in: only `tarun@miyoglobal.com` and `kalyan@miyoglobal.com` (`src/lib/cms-access.ts`), by a 6-digit code or a
one-time link sent by email (ZeptoMail). No passwords, no Google, no user management; both people are admins. Studio on
`NEXT_PUBLIC_ADMIN_URL` (`adm-staging.` / `adm.`) keeps password and Google sign-in for the blog and has no Site content.

## How it works

- `src/cms/sections.ts` lists every editable block (13 sections: one per page, plus company, offices, leadership, case
  studies, photos). Each section has fields and **defaults**: the wording the site ships with. Adding an editable field
  = add it to the section and read it in the page.
- `src/cms/fields.ts` turns the field list into the Studio form, the validation on save, and a safe merge: a stored
  value that is missing or invalid falls back to the default for that one field, so a page always renders.
- Storage: `cms_entries` (one row per section: `draft`, `published`) and `cms_revisions` (every publish, reset and
  promotion). Migration `drizzle/0003_cms.sql`.
- Pages read content with `getContent(section)` (`src/server/cms.ts`). Published content is cached (tag `cms`) and the
  pages stay static; **Publish** revalidates the whole site, so changes are live within seconds.
- **Save draft** keeps edits private. **Preview** opens the public page in draft mode (signed link, 1 hour) with a
  yellow "Preview" bar. **Reset to original** puts the shipped wording back. **History → Load as draft** restores
  any earlier publish for review.
- Images: picked from the Studio media library. Where R2 keys are not set (staging) uploads are stored in Postgres
  (`media_objects`) and served from `/media/<name>`, the same URLs R2 uses.
- Access: Site content, publish and promote exist only on the CMS host, for the two CMS emails (both admins).
- Not editable in the CMS (by design): legal policy wording (reviewed text, stays in code), header menu, jobs (Google
  sheet), blog posts (Studio → Posts).

## Staging → production

Content is authored on staging and promoted to production. Promotion copies `cms_entries.published` for the chosen
sections and the image bytes they use into the production database, writes a `promote` revision there, and calls
production's `/api/cms/revalidate`. Drafts, posts, users and candidate data never move.

It is **off** until all of these are set on the staging Vercel project (`miyoglobal-staging`):

| Variable | Value |
| --- | --- |
| `CMS_PROMOTE_ENABLED` | `true` |
| `CMS_PROMOTE_TARGET_DATABASE_URL` | production `DATABASE_URL` |
| `CMS_PROMOTE_TARGET_SITE_URL` | `https://www.miyoglobal.com` |
| `CMS_REVALIDATE_SECRET` | 24+ random characters, the **same** value on the production project |
| `CMS_PROMOTE_MODE` (optional) | `auto` to promote each section as soon as it is published on staging; default `manual` |

Production also needs `drizzle/0003_cms.sql` applied and this code on `main`. Then: Studio → Site content → **Promote
to production** shows a diff and copies the selected sections. From a terminal (dry run first):

```sh
SOURCE_DATABASE_URL=<staging> TARGET_DATABASE_URL=<production> pnpm cms:promote          # diff only
SOURCE_DATABASE_URL=<staging> TARGET_DATABASE_URL=<production> pnpm cms:promote --apply  # copy
```
