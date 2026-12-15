import type { Metadata } from "next";
import Image from "next/image";
import { googleConfigured } from "@/server/auth";
import { onCmsHost } from "@/server/guards";
import { CmsLoginForm } from "./cms-login-form";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if (await onCmsHost())
    return (
      <main className="auth">
        <div className="auth-card">
          <Image src="/images/logo-web.png" alt="MIYO Global" width={89} height={48} priority className="auth-logo" />
          <h1>Sign in to the CMS</h1>
          <p className="muted">Edit the content of miyoglobal.com. We email you a one-time code or link.</p>
          {error && <p className="error" role="alert">That sign-in link is invalid or has expired. Request a new one.</p>}
          <CmsLoginForm />
        </div>
      </main>
    );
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
