import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { canSignIn } from "@/lib/cms-access";
import { CMS_HOST, normalizeHost } from "@/lib/hosts";
import { can, type Capability } from "@/lib/roles";
import { getAuth } from "./auth";

// Site content lives only on the CMS host; the blog (posts, categories, authors) lives only on the Studio host.
const CMS_ONLY = new Set<Capability>(["editContent", "publishContent", "promoteContent"]);
const STUDIO_ONLY = new Set<Capability>(["writePosts", "manageTaxonomy", "customJsonLd", "customHtml"]);

export async function onCmsHost(): Promise<boolean> {
  return normalizeHost((await headers()).get("host") ?? "") === CMS_HOST;
}

export async function getSession() {
  const requestHeaders = await headers();
  return getAuth().api.getSession({ headers: requestHeaders });
}

export async function requireStaff(capability?: Capability) {
  const session = await getSession();
  if (!session) redirect("/login");
  const cms = await onCmsHost();
  if (!canSignIn(cms, session.user.email)) redirect("/login");
  if (capability && (cms ? STUDIO_ONLY : CMS_ONLY).has(capability)) notFound();
  if (capability && !can(session.user.role, capability)) notFound();
  return session.user;
}
