import type { Metadata } from "next";
import Image from "next/image";
import { onCmsHost } from "@/server/guards";
import { CodeLoginForm } from "./code-login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  const cms = await onCmsHost();
  return (
    <main className="auth">
      <div className="auth-card">
        <Image src="/images/logo-web.png" alt="MIYO Global" width={89} height={48} priority className="auth-logo" />
        <h1>{cms ? "Sign in to the CMS" : "Sign in to Studio"}</h1>
        <p className="muted">{cms ? "Edit the content of miyoglobal.com." : "Manage posts, media and authors for miyoglobal.com."} We email you a 6-digit sign-in code.</p>
        <CodeLoginForm app={cms ? "CMS" : "Studio"} />
      </div>
    </main>
  );
}
