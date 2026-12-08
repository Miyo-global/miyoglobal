import type { Metadata } from "next";
import Image from "next/image";
import { googleConfigured } from "@/server/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="auth">
      <div className="auth-card">
        <Image src="/images/logo-web.png" alt="MIYO Global" width={89} height={48} priority className="auth-logo" />
        <h1>Sign in to Studio</h1>
        <p className="muted">Manage posts, media and authors for miyoglobal.com.</p>
        <LoginForm google={googleConfigured()} googleError={error ? "That Google account has no Studio access. Ask an admin to add your email." : ""} />
      </div>
    </main>
  );
}
