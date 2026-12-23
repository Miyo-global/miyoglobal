import { describe, expect, it } from "vitest";
import { brandedEmailHtml } from "./email-template";

describe("brandedEmailHtml", () => {
  const html = brandedEmailHtml({
    origin: "https://staging.miyoglobal.com/",
    preheader: "Code 123456",
    heading: "Sign in",
    paragraphs: ["Hi <b>Eve</b>,"],
    code: "123456",
    button: {
      label: "Sign in",
      url: "https://staging.miyoglobal.com/api/candidate/email?token=a&next=/x",
    },
  });
  it("escapes user text and URLs", () => {
    expect(html).toContain("Hi &lt;b&gt;Eve&lt;/b&gt;,");
    expect(html).toContain("token=a&amp;next=/x");
    expect(html).not.toContain("<b>Eve");
  });
  it("shows the code note, safety box and footer reason, escaped", () => {
    const signIn = brandedEmailHtml({
      origin: "https://www.miyoglobal.com",
      preheader: "p",
      heading: "Your MIYO CMS sign-in code",
      paragraphs: [],
      code: "123456",
      codeNote: "Works once · expires in 10 minutes",
      alert: "Didn't ask for this? Ignore <it>.",
      reason: "You received this because someone asked to sign in to the MIYO CMS.",
    });
    expect(signIn).toContain("Works once · expires in 10 minutes");
    expect(signIn).toContain("Didn&#39;t ask for this? Ignore &lt;it&gt;.");
    expect(signIn).toContain("someone asked to sign in to the MIYO CMS.");
    expect(signIn).not.toContain("was used to sign in to MIYO Global");
  });
  it("uses absolute logo and shows the code", () => {
    expect(html).toContain(
      'src="https://staging.miyoglobal.com/images/logo-web.png"',
    );
    expect(html).toContain(">123456<");
  });
});
