import type { Metadata } from "next";
import Link from "next/link";
import { SECTIONS } from "@/cms/sections";
import { formatIst } from "@/lib/ist";
import { can } from "@/lib/roles";
import { SITE_URL } from "@/lib/seo";
import { listEntries } from "@/server/cms";
import { promotionConfig } from "@/server/cms-promote";
import { requireStaff } from "@/server/guards";

export const metadata: Metadata = { title: "Site content" };

const GROUPS = [
  { id: "Pages", title: "Pages", text: "The words on each page of the site." },
  { id: "Shared", title: "Shared blocks", text: "Content that appears on more than one page." },
  { id: "Company", title: "Company", text: "Contact details, offices, people and the footer." },
] as const;

export default async function ContentPage() {
  const me = await requireStaff("editContent");
  const entries = await listEntries();
  const promo = promotionConfig();
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Site content</h1>
          <p className="muted">
            Edit the copy on {new URL(SITE_URL).host}. Changes stay as a draft until you publish; every publish is kept in history.
          </p>
        </div>
        {can(me.role, "promoteContent") && (
          <Link href="/content/promote" className="btn secondary">
            Promote to production
          </Link>
        )}
      </div>
      {can(me.role, "promoteContent") && !promo.enabled && <p className="hint">Production promotion is off. {promo.reason}</p>}
      {GROUPS.map((g) => (
        <section className="card flush" key={g.id} aria-labelledby={`grp-${g.id}`}>
          <div className="card-head">
            <div>
              <h2 id={`grp-${g.id}`}>{g.title}</h2>
              <p className="muted small">{g.text}</p>
            </div>
          </div>
          <ul className="list">
            {SECTIONS.filter((s) => s.group === g.id).map((s) => {
              const e = entries.get(s.key);
              const status = e?.draft ? "draft" : e?.published ? "published" : "default";
              return (
                <li key={s.key}>
                  <span className="grow">
                    <Link href={`/content/${encodeURIComponent(s.key)}`} className="list-title">
                      {s.label}
                    </Link>
                    <span className="muted small block">{s.description}</span>
                  </span>
                  <span className={`pill ${status === "default" ? "archived" : status}`}>
                    {status === "draft" ? "Unpublished changes" : status === "published" ? "Edited" : "Original"}
                  </span>
                  <span className="muted small nowrap">{e?.publishedAt ? `Published ${formatIst(e.publishedAt)}` : "Never published"}</span>
                  <Link href={`/content/${encodeURIComponent(s.key)}`} className="btn secondary sm" aria-label={`Edit ${s.label}`}>
                    Edit
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
