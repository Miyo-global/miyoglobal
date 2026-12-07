import type { Metadata } from "next";
import { CITIES, filterJobs } from "@/lib/jobs";
import { getBoard } from "@/server/job-board";
import { Hub, hubMetadata } from "../../../_components/Hub";
import "@/styles/pages/jobs.css";

export const revalidate = 600;
export const dynamicParams = false;
export const generateStaticParams = () => CITIES.map((c) => ({ city: c.slug }));

type Props = { params: Promise<{ city: string }> };

async function load(slug: string) {
  const city = CITIES.find((c) => c.slug === slug)!;
  const board = await getBoard();
  return { h: { kind: "location" as const, slug, name: city.name }, board, jobs: filterJobs(board.jobs, { location: slug }) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { h, jobs } = await load((await params).city);
  return hubMetadata(h, jobs);
}

export default async function CityHub({ params }: Props) {
  const { h, jobs, board } = await load((await params).city);
  return <Hub h={h} jobs={jobs} board={board} />;
}
