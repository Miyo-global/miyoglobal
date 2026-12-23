import { LoginScreen } from "./screen";
import type { Search } from "@/server/recruit/web";

export const metadata = { title: "Sign in" };

export default function LoginPage({ searchParams }: { searchParams: Search }) {
  return <LoginScreen kind="candidate" searchParams={searchParams} />;
}
