import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServicePage, serviceDef } from "@/components/employers/ServicePage";
import { SERVICES, getService } from "@/content/employers";
import { defineMeta } from "@/lib/meta";
import "@/styles/pages/employers.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return SERVICES.map((s) => ({ service: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ service: string }> }): Promise<Metadata> {
  const s = getService((await params).service);
  return s ? defineMeta(serviceDef(s)) : {};
}

export default async function EmployerServiceRoute({ params }: { params: Promise<{ service: string }> }) {
  const s = getService((await params).service);
  if (!s) notFound();
  return <ServicePage service={s} />;
}
