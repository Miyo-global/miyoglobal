import { currentCandidateId, getDocument, portalEnabled } from "@/server/candidates";

/** Downloads one of the signed-in candidate's own documents. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!portalEnabled()) return new Response(null, { status: 404 });
  const me = await currentCandidateId();
  if (!me) return Response.redirect(new URL("/candidate/login", req.url), 303);
  const { id } = await params;
  if (!/^[\w-]{1,80}$/.test(id)) return new Response(null, { status: 404 });
  const d = await getDocument(me, id);
  if (!d) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(d.data), {
    headers: {
      "Content-Type": d.mimeType,
      // Always a download, never rendered inline on this origin.
      "Content-Disposition": `attachment; filename="${d.fileName.replace(/["\\\r\n]/g, "_")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
