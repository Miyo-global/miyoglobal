import type { Metadata } from "next";
import { SECTORS, filterJobs } from "@/lib/jobs";
import { getBoard } from "@/server/job-board";
import { Hub, hubMetadata } from "../../../_components/Hub";
import "@/styles/pages/jobs.css";

export const revalidate = 600;
export const dynamicParams = false;
export const generateStaticParams = () => SECTORS.map((s) => ({ sector: s.slug }));

type Props = { params: Promise<{ sector: string }> };

async function load(slug: string) {
  const sector = SECTORS.find((s) => s.slug === slug)!;
  const board = await getBoard();
  return { h: { kind: "sector" as const, slug, name: sector.name }, board, jobs: filterJobs(board.jobs, { sector: slug }) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { h, jobs } = await load((await params).sector);
  return hubMetadata(h, jobs);
}

export default async function SectorHub({ params }: Props) {
  const { h, jobs, board } = await load((await params).sector);
  return <Hub h={h} jobs={jobs} board={board} />;
}
