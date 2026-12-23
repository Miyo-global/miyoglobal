import { openDocument } from "@/server/recruit/documents";
import { AppError } from "@/server/recruit/errors";
import { clean, requireActor } from "@/server/recruit/web";

/** Private files. Always a download, never cached, checked and recorded on every request. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const doc = await openDocument(await requireActor(), clean((await params).id));
    return new Response(new Uint8Array(doc.data), {
      headers: { "Content-Type": doc.mimeType, "Content-Disposition": `attachment; filename="document"; filename*=UTF-8''${encodeURIComponent(doc.fileName).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "sandbox" },
    });
  } catch (e) {
    if (e instanceof AppError) return Response.json({ error: e.message }, { status: e.status, headers: { "Cache-Control": "no-store" } });
    console.error("file: could not read", e instanceof Error ? e.name : "unknown");
    return Response.json({ error: "Could not open the file." }, { status: 500 });
  }
}
