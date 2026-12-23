import { getBoard } from "@/server/job-board";

export const dynamic = "force-dynamic";

/** Open roles, public fields only. */
export async function GET() {
  const board = await getBoard();
  if (!board.live) return Response.json({ status: "error", message: "jobs are temporarily unavailable" }, { status: 503 });
  const jobs = board.jobs.filter((j) => !j.isSample).map((j) => ({ jobId: j.ref, role: j.title, location: j.location, sector: j.sector, description: j.summary, status: "Open", createdDate: j.postedAt ?? "" }));
  return Response.json({ status: "success", count: jobs.length, jobs }, { headers: { "Cache-Control": "no-store" } });
}
