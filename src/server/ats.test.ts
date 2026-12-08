import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { atsLinked, atsUserError, sendToAts, signAts } = await import("./ats");

const payload = {
  kind: "apply" as const,
  submissionId: "00000000-0000-4000-8000-000000000000",
  candidate: { fullName: "Test Candidate", email: "test@example.com" },
  jobRef: "MG-1234",
  cv: { fileName: "cv.pdf", mimeType: "application/pdf", base64: "JVBERi0=" },
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("signAts", () => {
  it("is hex HMAC-SHA256 of `${timestamp}.${rawBody}` (matches openssl)", () => {
    expect(signAts("test-secret", "1700000000", '{"a":1}')).toBe("8cb2c3355fca388e9ac2caec004f4d5d7045d74937ab5faad61dc11682247a9f");
  });
});

describe("sendToAts", () => {
  it("is off unless ATS_URL is set", () => {
    vi.stubEnv("ATS_URL", "");
    expect(atsLinked()).toBe(false);
    vi.stubEnv("ATS_URL", "https://ats.test");
    expect(atsLinked()).toBe(true);
  });

  it("posts the exact signed body with the timestamp and signature headers", async () => {
    vi.stubEnv("ATS_URL", "https://ats.test/");
    vi.stubEnv("ATS_SITE_SECRET", "test-secret");
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ ok: true, candidateId: "c", applicationId: "a" }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(sendToAts(payload)).resolves.toEqual({ status: 200, ok: true, error: undefined });
    const [url, init] = fetchMock.mock.calls[0];
    const headers = init.headers as Record<string, string>;
    expect(url).toBe("https://ats.test/api/site/intake");
    expect(init.body).toBe(JSON.stringify(payload));
    expect(headers["x-site-timestamp"]).toMatch(/^\d{10}$/);
    expect(headers["x-site-signature"]).toBe(signAts("test-secret", headers["x-site-timestamp"], init.body as string));
  });

  it("passes on only the candidate-facing 409 / 410 messages", async () => {
    vi.stubEnv("ATS_URL", "https://ats.test");
    vi.stubEnv("ATS_SITE_SECRET", "test-secret");
    vi.stubGlobal("fetch", async () => Response.json({ already: true, error: "You have already applied for this role." }, { status: 409 }));
    const dup = await sendToAts(payload);
    expect(dup).toMatchObject({ status: 409, ok: false });
    expect(atsUserError(dup)).toBe("You have already applied for this role.");

    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", async () => Response.json({ error: "db exploded" }, { status: 500 }));
    expect(atsUserError(await sendToAts(payload))).toBeNull();
  });

  it("fails closed without a secret and sends nothing", async () => {
    vi.stubEnv("ATS_URL", "https://ats.test");
    vi.stubEnv("ATS_SITE_SECRET", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(sendToAts(payload)).resolves.toEqual({ status: 0, ok: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
