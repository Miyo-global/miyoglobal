import { describe, expect, it } from "vitest";
import { consentError, cvError, emailError, nameError, phoneError } from "./apply-validation";

describe("apply form checks", () => {
  it("names", () => {
    for (const ok of ["Asha Rao", "Ravi K. Sharma", "D'Souza", "Anne-Marie", "José Núñez", "प्रिया"]) expect(nameError(ok)).toBe("");
    expect(nameError("")).toMatch(/Enter your full name/);
    expect(nameError("A")).toMatch(/initial/);
    expect(nameError("Asha123")).toMatch(/letters/);
    expect(nameError("-Asha")).toMatch(/letters/);
  });

  it("emails", () => {
    expect(emailError("asha@example.com")).toBe("");
    for (const bad of ["", "asha", "asha@", "asha@example", "asha@example.c", "a sha@example.com"]) expect(emailError(bad)).not.toBe("");
  });

  it("phones are optional but must look real", () => {
    for (const ok of ["", "+91 98765 43210", "(040) 2345-6789", "9876543210", "+971.50.123.4567"]) expect(phoneError(ok)).toBe("");
    for (const bad of ["12345", "call me", "+91 98765 43210 1234 5", "98765x43210"]) expect(phoneError(bad)).not.toBe("");
  });

  it("CVs", () => {
    expect(cvError({ name: "cv.pdf", size: 1000 })).toBe("");
    expect(cvError({ name: "CV.DOCX", size: 1000 })).toBe("");
    expect(cvError(null)).toMatch(/Attach/);
    expect(cvError({ name: "cv.doc", size: 1000 })).toMatch(/PDF or DOCX/);
    expect(cvError({ name: "cv.pdf", size: 0 })).toMatch(/empty/);
    expect(cvError({ name: "cv.pdf", size: 3 * 1024 * 1024 + 1 })).toMatch(/3MB/);
  });

  it("consent", () => {
    expect(consentError(true)).toBe("");
    expect(consentError(false)).not.toBe("");
  });
});
