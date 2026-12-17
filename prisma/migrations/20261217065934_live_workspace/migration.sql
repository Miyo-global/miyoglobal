-- AlterTable
ALTER TABLE "AuthUser" ADD COLUMN "twoFactorEnabled" BOOLEAN DEFAULT false;

-- AlterTable
ALTER TABLE "VerificationCase" ADD COLUMN "evidenceRef" TEXT;
ALTER TABLE "VerificationCase" ADD COLUMN "reviewerId" TEXT;

-- CreateTable
CREATE TABLE "PaymentRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "requestId" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "amountMinor" INTEGER NOT NULL,
    "taxMinor" INTEGER NOT NULL,
    "totalMinor" INTEGER NOT NULL,
    "billedTo" JSONB NOT NULL DEFAULT '{}',
    "status" TEXT NOT NULL DEFAULT 'ISSUED',
    "issuedOn" DATETIME NOT NULL,
    "dueOn" DATETIME,
    "issuedById" TEXT NOT NULL,
    "cancelledAt" DATETIME,
    "cancelReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PaymentRequest_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "SelectRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EmailDelivery" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dedupeKey" TEXT NOT NULL,
    "userId" TEXT,
    "workspace" TEXT NOT NULL,
    "to" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'QUEUED',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "sentAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "EmailDelivery_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DataRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'RECEIVED',
    "note" TEXT,
    "handledById" TEXT,
    "completedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "DataRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuthTwoFactor" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "secret" TEXT NOT NULL,
    "backupCodes" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "verified" BOOLEAN NOT NULL DEFAULT true,
    "failedVerificationCount" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" DATETIME,
    CONSTRAINT "AuthTwoFactor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AuthUser" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CandidateProfile" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "headline" TEXT NOT NULL DEFAULT '',
    "currentTitle" TEXT NOT NULL DEFAULT '',
    "roleFamily" TEXT NOT NULL DEFAULT 'OTHER',
    "yearsExperience" INTEGER NOT NULL DEFAULT 0,
    "city" TEXT NOT NULL DEFAULT '',
    "country" TEXT NOT NULL DEFAULT 'IN',
    "openToCountries" JSONB NOT NULL DEFAULT '[]',
    "workModes" JSONB NOT NULL DEFAULT '[]',
    "noticePeriodDays" INTEGER NOT NULL DEFAULT 30,
    "expectedPayMinor" INTEGER NOT NULL DEFAULT 0,
    "expectedPayCurrency" TEXT NOT NULL DEFAULT 'INR',
    "expectedPayPeriod" TEXT NOT NULL DEFAULT 'YEAR',
    "employerDisplay" TEXT,
    "whatIBring" TEXT,
    "projectProud" TEXT,
    "myJourney" TEXT,
    "phone" TEXT,
    "linkedinUrl" TEXT,
    "portfolioUrl" TEXT,
    "photoKey" TEXT,
    "hideMedia" BOOLEAN NOT NULL DEFAULT false,
    "resumeKey" TEXT,
    "visibility" TEXT NOT NULL DEFAULT 'DRAFT',
    "profileStrength" INTEGER NOT NULL DEFAULT 0,
    "publishedAt" DATETIME,
    "lastActiveAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "autoReveal" BOOLEAN NOT NULL DEFAULT false,
    "availabilityAt" DATETIME,
    "nextPitchAllowedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CandidateProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_CandidateProfile" ("autoReveal", "availabilityAt", "city", "country", "createdAt", "currentTitle", "employerDisplay", "expectedPayCurrency", "expectedPayMinor", "expectedPayPeriod", "firstName", "headline", "id", "lastActiveAt", "lastName", "linkedinUrl", "myJourney", "nextPitchAllowedAt", "noticePeriodDays", "openToCountries", "phone", "profileStrength", "projectProud", "publishedAt", "resumeKey", "roleFamily", "updatedAt", "userId", "visibility", "whatIBring", "workModes", "yearsExperience") SELECT "autoReveal", "availabilityAt", "city", "country", "createdAt", "currentTitle", "employerDisplay", "expectedPayCurrency", "expectedPayMinor", "expectedPayPeriod", "firstName", "headline", "id", "lastActiveAt", "lastName", "linkedinUrl", "myJourney", "nextPitchAllowedAt", "noticePeriodDays", "openToCountries", "phone", "profileStrength", "projectProud", "publishedAt", "resumeKey", "roleFamily", "updatedAt", "userId", "visibility", "whatIBring", "workModes", "yearsExperience" FROM "CandidateProfile";
DROP TABLE "CandidateProfile";
ALTER TABLE "new_CandidateProfile" RENAME TO "CandidateProfile";
CREATE UNIQUE INDEX "CandidateProfile_userId_key" ON "CandidateProfile"("userId");
CREATE INDEX "CandidateProfile_visibility_country_roleFamily_idx" ON "CandidateProfile"("visibility", "country", "roleFamily");
CREATE TABLE "new_Event" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "userId" TEXT,
    "companyId" TEXT,
    "role" TEXT,
    "props" JSONB NOT NULL DEFAULT '{}',
    "workspace" TEXT NOT NULL DEFAULT 'DEMO',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Event_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Event" ("companyId", "createdAt", "id", "name", "props", "role", "userId") SELECT "companyId", "createdAt", "id", "name", "props", "role", "userId" FROM "Event";
DROP TABLE "Event";
ALTER TABLE "new_Event" RENAME TO "Event";
CREATE INDEX "Event_name_createdAt_idx" ON "Event"("name", "createdAt");
CREATE INDEX "Event_workspace_name_idx" ON "Event"("workspace", "name");
CREATE TABLE "new_ExternalPayment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "requestId" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "amountMinor" INTEGER NOT NULL,
    "receivedOn" DATETIME NOT NULL,
    "recordedById" TEXT NOT NULL,
    "reversedAt" DATETIME,
    "reversalRef" TEXT,
    "reversalReason" TEXT,
    "reversedById" TEXT,
    "invoiceNumber" TEXT,
    "payerName" TEXT NOT NULL DEFAULT '',
    "refundedAt" DATETIME,
    "refundMinor" INTEGER,
    "refundRef" TEXT,
    "refundReason" TEXT,
    "refundedById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ExternalPayment_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "SelectRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ExternalPayment" ("amountMinor", "createdAt", "currency", "id", "receivedOn", "recordedById", "reference", "requestId", "reversalReason", "reversalRef", "reversedAt", "reversedById", "updatedAt") SELECT "amountMinor", "createdAt", "currency", "id", "receivedOn", "recordedById", "reference", "requestId", "reversalReason", "reversalRef", "reversedAt", "reversedById", "updatedAt" FROM "ExternalPayment";
DROP TABLE "ExternalPayment";
ALTER TABLE "new_ExternalPayment" RENAME TO "ExternalPayment";
CREATE UNIQUE INDEX "ExternalPayment_reference_key" ON "ExternalPayment"("reference");
CREATE UNIQUE INDEX "ExternalPayment_refundRef_key" ON "ExternalPayment"("refundRef");
CREATE TABLE "new_Report" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reporterUserId" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "details" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "handledById" TEXT,
    "actionNote" TEXT,
    "workspace" TEXT NOT NULL DEFAULT 'DEMO',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Report" ("actionNote", "createdAt", "details", "handledById", "id", "reason", "reporterUserId", "status", "targetId", "targetType", "updatedAt") SELECT "actionNote", "createdAt", "details", "handledById", "id", "reason", "reporterUserId", "status", "targetId", "targetType", "updatedAt" FROM "Report";
DROP TABLE "Report";
ALTER TABLE "new_Report" RENAME TO "Report";
CREATE TABLE "new_SelectRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT',
    "brief" JSONB NOT NULL DEFAULT '{}',
    "assignedAdminId" TEXT,
    "dueAt" DATETIME,
    "feeMinor" INTEGER NOT NULL,
    "feeCurrency" TEXT NOT NULL,
    "paymentId" TEXT,
    "shortlistSharedAt" DATETIME,
    "closedAt" DATETIME,
    "outcome" TEXT,
    "stats" JSONB NOT NULL DEFAULT '{"scored":0,"contacted":0,"interested":0,"screened":0}',
    "briefVersion" INTEGER NOT NULL DEFAULT 1,
    "approvedAt" DATETIME,
    "approvedById" TEXT,
    "terms" JSONB,
    "kickoffAt" DATETIME,
    "lastContactAt" DATETIME,
    "deskMinutes" INTEGER NOT NULL DEFAULT 0,
    "deliveryCostMinor" INTEGER NOT NULL DEFAULT 0,
    "feedback" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SelectRequest_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SelectRequest_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_SelectRequest" ("approvedAt", "approvedById", "assignedAdminId", "brief", "briefVersion", "closedAt", "companyId", "createdAt", "dueAt", "feeCurrency", "feeMinor", "id", "kickoffAt", "lastContactAt", "outcome", "paymentId", "requestedById", "roleId", "shortlistSharedAt", "stats", "status", "terms", "updatedAt") SELECT "approvedAt", "approvedById", "assignedAdminId", "brief", "briefVersion", "closedAt", "companyId", "createdAt", "dueAt", "feeCurrency", "feeMinor", "id", "kickoffAt", "lastContactAt", "outcome", "paymentId", "requestedById", "roleId", "shortlistSharedAt", "stats", "status", "terms", "updatedAt" FROM "SelectRequest";
DROP TABLE "SelectRequest";
ALTER TABLE "new_SelectRequest" RENAME TO "SelectRequest";
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "onboardingStep" TEXT NOT NULL DEFAULT 'NONE',
    "country" TEXT NOT NULL DEFAULT 'IN',
    "seedKey" TEXT,
    "workspace" TEXT NOT NULL DEFAULT 'DEMO',
    "authUserId" TEXT,
    "staffRole" TEXT,
    "lastLoginAt" DATETIME,
    "deletedAt" DATETIME,
    "notifyPrefs" JSONB NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_User" ("country", "createdAt", "deletedAt", "email", "fullName", "id", "lastLoginAt", "notifyPrefs", "onboardingStep", "role", "seedKey", "status", "updatedAt") SELECT "country", "createdAt", "deletedAt", "email", "fullName", "id", "lastLoginAt", "notifyPrefs", "onboardingStep", "role", "seedKey", "status", "updatedAt" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
CREATE UNIQUE INDEX "User_seedKey_key" ON "User"("seedKey");
CREATE UNIQUE INDEX "User_authUserId_key" ON "User"("authUserId");
CREATE UNIQUE INDEX "User_workspace_email_key" ON "User"("workspace", "email");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "PaymentRequest_number_key" ON "PaymentRequest"("number");

-- CreateIndex
CREATE UNIQUE INDEX "EmailDelivery_dedupeKey_key" ON "EmailDelivery"("dedupeKey");

-- CreateIndex
CREATE INDEX "EmailDelivery_status_updatedAt_idx" ON "EmailDelivery"("status", "updatedAt");

-- CreateIndex
CREATE INDEX "AuthTwoFactor_userId_idx" ON "AuthTwoFactor"("userId");

-- CreateIndex
CREATE INDEX "AuthTwoFactor_secret_idx" ON "AuthTwoFactor"("secret");
