import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListingHero, journalCrumbs } from "@/components/blog-index";
import { notFoundMetadata } from "@/components/not-found-view";
import { PostGrid } from "@/components/post-card";
import { isGenericAuthor } from "@/components/post-view";
import { blogListingMetadata } from "@/lib/page-meta";
import { absolute, jsonLdScript, SITE_NAME, siteGraph } from "@/lib/seo";
import { byAuthorId, getAuthor } from "@/server/services/public";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = await getAuthor((await params).slug);
  if (!a) return notFoundMetadata;
  // A generic Studio account ("MIYO Admin") is not a person: its page lists the posts but stays out of the index.
  const generic = isGenericAuthor(a);
  const name = generic ? `${SITE_NAME} team` : a.name;
  return {
    ...blogListingMetadata(`/blog/author/${a.slug}`, `${name}, author | ${SITE_NAME}`, (generic ? "" : a.bio.slice(0, 160)) || `Articles by ${name} on the ${SITE_NAME} journal.`),
    ...(!generic && (await byAuthorId(a.id, 1)).length ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function AuthorPage({ params }: { params: Promise<{ slug: string }> }) {
  const a = await getAuthor((await params).slug);
  if (!a) notFound();
  const generic = isGenericAuthor(a);
  const posts = await byAuthorId(a.id);
  const url = absolute(`/blog/author/${a.slug}`);
  const [site, org] = siteGraph();
  // A real author is a Person with an @id a BlogPosting can reference; a generic account is the Organization itself.
  const profile = {
    "@context": "https://schema.org",
    "@graph": [
      site,
      org,
      {
        "@type": "ProfilePage",
        url,
        isPartOf: { "@id": site["@id"] },
        inLanguage: "en",
        mainEntity: generic
          ? { "@id": org["@id"] }
          : {
              "@type": "Person",
              "@id": `${url}#person`,
              name: a.name,
              url,
              description: a.bio || undefined,
              jobTitle: a.credentials || undefined,
              sameAs: a.sameAs.length ? a.sameAs : undefined,
              worksFor: { "@id": org["@id"] },
            },
      },
    ],
  };
  const name = generic ? `${SITE_NAME} team` : a.name;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(profile) }} />
      <ListingHero
        crumbs={journalCrumbs({ name, href: `/blog/author/${a.slug}` })}
        eyebrow={generic ? "The MIYO Journal · Publisher" : `The MIYO Journal · Author${a.credentials ? ` · ${a.credentials}` : ""}`}
        title={name}
        lead={generic ? `Articles written and reviewed by the ${SITE_NAME} team.` : a.bio || undefined}
        aside={
          !generic && a.sameAs.length > 0 ? (
            <ul className="flex flex-wrap gap-x-5 gap-y-2" role="list">
              {a.sameAs.map((u) => (
                <li key={u}>
                  <a href={u} rel="me noopener noreferrer" target="_blank" className="inline-flex items-center min-h-6 font-label text-label-md text-on-surface underline underline-offset-4 hover:decoration-2">
                    {new URL(u).hostname.replace(/^www\./, "")}
                  </a>
                </li>
              ))}
            </ul>
          ) : undefined
        }
      />
      <PostGrid posts={posts} title={`${posts.length} article${posts.length === 1 ? "" : "s"} by ${name}`} />
    </>
  );
}
