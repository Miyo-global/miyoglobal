ALTER TABLE "candidates" ADD COLUMN "preferred_locations" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN "current_ctc" text;--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN "consent_at" timestamp;