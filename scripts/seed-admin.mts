import { eq } from "drizzle-orm";
import { db } from "../src/server/db/index";
import { user } from "../src/server/db/auth-schema";
import { authors, categories } from "../src/server/db/schema";
import { slugify } from "../src/lib/slug";

// Studio has no passwords: this account signs in with an emailed code, so it must be on the Studio email list.
const email = process.env.SEED_ADMIN_EMAIL ?? "socialmedia@miyoglobal.com";
const name = process.env.SEED_ADMIN_NAME ?? "MIYO Admin";

const existing = await db.select().from(user).where(eq(user.email, email.toLowerCase()));

if (existing.length === 0) {
  const id = crypto.randomUUID();
  await db.insert(user).values({ id, name, email: email.toLowerCase(), emailVerified: true, role: "admin" });
  // Slug follows the display name, so /blog/author/<slug> shows the same name the byline links from.
  await db.insert(authors).values({ userId: id, slug: slugify(name) || "miyo-admin", name }).onConflictDoNothing();
}

await db
  .insert(categories)
  .values([
    { slug: "staffing", name: "Staffing" },
    { slug: "digital", name: "Digital Solutions" },
    { slug: "hiring-guides", name: "Hiring Guides" },
  ])
  .onConflictDoNothing();

process.exit(0);
