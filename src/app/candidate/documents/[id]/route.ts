import { atsFetch, atsLinked, candidateSession } from "@/server/ats";

/** Streams one of the signed-in candidate's documents from the ATS (which checks ownership by the session). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!atsLinked()) return new Response(null, { status: 404 });
  const login = () => Response.redirect(new URL("/candidate/login", req.url), 303);
  const session = await candidateSession();
  if (!session) return login();
  const { id } = await params;
  if (!/^[\w-]{1,80}$/.test(id)) return new Response(null, { status: 404 });
  const res = await atsFetch(`/api/site/portal/documents/${id}`, { session });
  if (!res) return new Response(null, { status: 502 });
  if (res.status === 401) return login();
  if (!res.ok || !res.body) return new Response(null, { status: res.status === 404 || res.status === 403 ? 404 : 502 });
  const raw = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(res.headers.get("content-disposition") ?? "")?.[1];
  let name = raw;
  try {
    name = raw && decodeURIComponent(raw);
  } catch {}
  return new Response(res.body, {
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "application/octet-stream",
      // Always a download, never rendered inline on this origin.
      "Content-Disposition": `attachment${name ? `; filename="${name.replace(/["\\\r\n]/g, "_")}"` : ""}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
