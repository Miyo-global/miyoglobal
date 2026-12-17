-- Runs before `prisma db push` on the hosted Postgres. Idempotent and additive: it creates new, empty or
-- defaulted columns together with their unique indexes, so `db push` has no unique constraint left to add on
-- live data (which it refuses without --accept-data-loss, a flag this project never uses).
-- Every existing person is a sample or legacy row: workspace defaults to DEMO, and their emails are already
-- unique, so (workspace, email) cannot collide. authUserId and refundRef start empty.
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "workspace" TEXT NOT NULL DEFAULT 'DEMO';
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "authUserId" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "User_workspace_email_key" ON "User"("workspace", "email");
CREATE UNIQUE INDEX IF NOT EXISTS "User_authUserId_key" ON "User"("authUserId");
ALTER TABLE "ExternalPayment" ADD COLUMN IF NOT EXISTS "refundRef" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "ExternalPayment_refundRef_key" ON "ExternalPayment"("refundRef");
