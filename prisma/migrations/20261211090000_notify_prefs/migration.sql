-- Per-user notification preferences (categories x channels). Empty object means defaults.
ALTER TABLE "User" ADD COLUMN "notifyPrefs" JSONB NOT NULL DEFAULT '{}';
