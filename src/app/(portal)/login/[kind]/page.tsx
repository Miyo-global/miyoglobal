import { notFound } from "next/navigation";
import type { Search } from "@/server/recruit/web";
import { isTab, LoginScreen, TABS } from "../screen";

type Props = { params: Promise<{ kind: string }>; searchParams: Search };

export async function generateMetadata({ params }: Props) {
  const { kind } = await params;
  return { title: isTab(kind) ? `Sign in: ${TABS[kind].label}` : "Sign in" };
}

export default async function LoginKindPage({ params, searchParams }: Props) {
  const { kind } = await params;
  if (!isTab(kind)) notFound();
  return <LoginScreen kind={kind} searchParams={searchParams} />;
}
