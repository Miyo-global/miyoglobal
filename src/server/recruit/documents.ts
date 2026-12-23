import { and, count, eq, isNull } from "drizzle-orm";
import { MAX_RESUME_BYTES } from "@/lib/resume";
import { db } from "../db";
import { recApplications, recCandidates, recDocuments, recRequirements, recShortlistItems } from "../db/recruit-schema";
import { audit, type Tx } from "./audit";
import { can, deny, type Actor } from "./authz";
import { canSeeApplication } from "./applications-access";
import { fail } from "./errors";
import { sha256 } from "./limits";

const PDF = "application/pdf";
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const starts = (b: Uint8Array, sig: number[]) => sig.every((x, i) => b[i] === x);

/** The type from the bytes themselves. The file name and the browser's MIME type are never trusted. */
export function sniff(bytes: Uint8Array): { mime: string; ext: string } | null {
  const buf = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (starts(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]) && buf.subarray(-2048).includes("%%EOF")) return { mime: PDF, ext: "pdf" };
  if (starts(bytes, [0x50, 0x4b, 0x03, 0x04]) && buf.includes("[Content_Types].xml") && buf.includes("word/document.xml") && !buf.includes("vbaProject.bin")) return { mime: DOCX, ext: "docx" };
  if (starts(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: "image/png", ext: "png" };
  if (starts(bytes, [0xff, 0xd8, 0xff])) return { mime: "image/jpeg", ext: "jpg" };
  return null;
}

const MAX_CVS = 60;

/** Deletes a CV nothing points to any more. One sent with an application stays with that application. */
export async function dropUnusedCv(tx: Tx, id: string): Promise<boolean> {
  const [app] = await tx.select({ id: recApplications.id }).from(recApplications).where(eq(recApplications.documentId, id)).limit(1);
  const [profile] = await tx.select({ id: recCandidates.userId }).from(recCandidates).where(eq(recCandidates.cvId, id)).limit(1);
  if (app || profile) return false;
  await tx.delete(recDocuments).where(eq(recDocuments.id, id));
  return true;
}

export type Upload = { name: string; bytes: Uint8Array };

export async function readUpload(v: FormDataEntryValue | null): Promise<Upload | null> {
  if (!(v instanceof File) || v.size === 0) return null;
  if (v.size > MAX_RESUME_BYTES) fail("INVALID", "Files must be 3 MB or smaller.");
  return { name: v.name, bytes: new Uint8Array(await v.arrayBuffer()) };
}

export async function storeDocument(tx: Tx, actor: Actor, kind: "cv" | "company", file: Upload) {
  if (file.bytes.length > MAX_RESUME_BYTES) fail("INVALID", "Files must be 3 MB or smaller.");
  const type = sniff(file.bytes);
  const ok = kind === "cv" ? ["pdf", "docx"] : ["pdf", "png", "jpg"];
  if (!type || !ok.includes(type.ext)) fail("INVALID", kind === "cv" ? "Your CV must be a real PDF or DOCX file, up to 3 MB." : "Upload a PDF, PNG or JPG, up to 3 MB.");
  if (kind === "cv") {
    const [{ n }] = await tx.select({ n: count() }).from(recDocuments).where(and(eq(recDocuments.ownerId, actor.userId), eq(recDocuments.kind, "cv")));
    if (n >= MAX_CVS) fail("CONFLICT", "You have reached the limit for stored CVs. Use the CV on your profile, or contact MIYO.");
  }
  const base = file.name.replace(/\.[^.]*$/, "").replace(/[^\p{L}\p{N} ._-]/gu, "").trim().slice(0, 80) || "document";
  // ponytail: bytes in Postgres keep a CV and its application in one transaction. Move to a private staging R2 bucket if volume grows.
  const [row] = await tx
    .insert(recDocuments)
    .values({ ownerId: actor.userId, companyId: kind === "company" ? actor.company!.id : null, kind, fileName: `${base}.${type.ext}`, mimeType: type.mime, size: file.bytes.length, sha256: sha256(file.bytes), data: Buffer.from(file.bytes) })
    .returning({ id: recDocuments.id, fileName: recDocuments.fileName });
  await audit(tx, actor, { action: "document.upload", resource: "document", resourceId: row.id, metadata: { kind, size: file.bytes.length, type: type.ext } });
  return row;
}

async function allowed(actor: Actor, doc: { id: string; ownerId: string; companyId: string | null; kind: string }): Promise<boolean> {
  if (doc.kind === "cv" && actor.role === "CANDIDATE") return doc.ownerId === actor.userId;
  if (doc.kind === "company") {
    if (actor.role === "COMPANY") return actor.company?.id === doc.companyId;
    return can(actor, "companies.review");
  }
  if (actor.role === "COMPANY") {
    if (!actor.company) return false;
    const [shared] = await db
      .select({ id: recShortlistItems.id, consent: recApplications.shareConsentAt })
      .from(recShortlistItems)
      .innerJoin(recRequirements, eq(recRequirements.id, recShortlistItems.requirementId))
      .innerJoin(recApplications, eq(recApplications.id, recShortlistItems.applicationId))
      .where(and(eq(recRequirements.companyId, actor.company.id), eq(recApplications.documentId, doc.id), isNull(recShortlistItems.withdrawnAt)))
      .limit(1);
    return Boolean(shared?.consent);
  }
  const apps = await db.select().from(recApplications).where(eq(recApplications.documentId, doc.id));
  for (const a of apps) if (await canSeeApplication(actor, a)) return true;
  return false;
}

/** The only way to read a stored file. Every read is recorded, allowed or not. */
export async function openDocument(actor: Actor, id: string) {
  const [doc] = await db.select().from(recDocuments).where(eq(recDocuments.id, id));
  if (!doc || !(await allowed(actor, doc))) return deny(actor, "document.download", "document", id, true);
  await audit(db, actor, { action: "document.download", resource: "document", resourceId: id, metadata: { kind: doc.kind } });
  return doc;
}

