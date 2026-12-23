import { exportApplications } from "@/server/recruit/applications";
import { AppError } from "@/server/recruit/errors";
import { clean, requireActor } from "@/server/recruit/web";

export async function GET(req: Request) {
  try {
    const p = new URLSearchParams([...new URL(req.url).searchParams].map(([k, v]) => [k, clean(v)]));
    const csv = await exportApplications(await requireActor(), { q: p.get("q") ?? undefined, status: p.get("status") ?? undefined, jobId: p.get("job") ?? undefined });
    return new Response(`\uFEFF${csv}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="applications-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "private, no-store" } });
  } catch (e) {
    if (e instanceof AppError) return Response.json({ error: e.message }, { status: e.status });
    console.error("export failed", e instanceof Error ? e.name : "unknown");
    return Response.json({ error: "Could not export." }, { status: 500 });
  }
}
