import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { inArray } from "drizzle-orm";
import { can } from "@/lib/roles";
import { SITE_URL } from "@/lib/seo";
import { editorState, previewToken } from "@/server/cms";
import { db } from "@/server/db";
import { user } from "@/server/db/schema";
import { requireStaff } from "@/server/guards";
import { listMedia } from "@/server/services/media";
import { ContentEditor } from "./content-editor";

export const metadata: Metadata = { title: "Edit site content" };

export default async function EditContentPage({ params }: { params: Promise<{ key: string }> }) {
  const me = await requireStaff("editContent");
  const { key } = await params;
  const state = await editorState(decodeURIComponent(key));
  if (!state) notFound();
  const { section } = state;
  const ids = [...new Set(state.history.map((h) => h.userId).filter((x): x is string => !!x && !x.includes("@")))];
  const names = ids.length ? await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, ids)) : [];
  const who = (id: string | null) => (id ? (names.find((n) => n.id === id)?.name ?? id) : "Unknown");
  const media = (await listMedia()).map((m) => ({ id: m.id, url: m.url, alt: m.alt, width: m.width, height: m.height }));
  const token = previewToken();
  const preview = section.paths.map((p) => ({ path: p, url: `${SITE_URL}/api/cms/preview?${new URLSearchParams({ token, path: p })}`, live: `${SITE_URL}${p}` }));

  return (
    <>
      <p className="muted small">
        <Link href="/content">Site content</Link> / {section.label}
      </p>
      <ContentEditor
        sectionKey={section.key}
        label={section.label}
        description={section.description}
        fields={section.fields}
        live={state.live}
        draft={state.draft}
        isCustom={state.isCustom}
        publishedAt={state.publishedAt?.toISOString() ?? null}
        canPublish={can(me.role, "publishContent")}
        media={media}
        preview={preview}
        history={state.history.map((h) => ({ id: h.id, action: h.action, by: who(h.userId), at: h.createdAt.toISOString() }))}
      />
    </>
  );
}
