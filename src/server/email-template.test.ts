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
  it("uses absolute logo and shows the code", () => {
    expect(html).toContain(
      'src="https://staging.miyoglobal.com/images/logo-web.png"',
    );
    expect(html).toContain(">123456<");
  });
});
