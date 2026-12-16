-- AlterTable
ALTER TABLE "Swipe" ADD COLUMN "shareConsentAt" DATETIME;

-- CreateTable
CREATE TABLE "SelectBriefDraft" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "companyId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "brief" JSONB NOT NULL DEFAULT '{}',
    "updatedById" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "SelectPermission" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "requestId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "briefVersion" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "fields" JSONB NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "source" TEXT NOT NULL DEFAULT 'CANDIDATE',
    "evidenceRef" TEXT,
    "actorId" TEXT,
    "decidedAt" DATETIME,
    "expiresAt" DATETIME NOT NULL,
    "revokedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SelectPermission_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "SelectRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SelectPermission_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "CandidateProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ExternalPayment" (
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
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ExternalPayment_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "SelectRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuthUser" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "intent" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "AuthSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AuthSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AuthUser" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuthIdentity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" DATETIME,
    "refreshTokenExpiresAt" DATETIME,
    "scope" TEXT,
    "password" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "AuthIdentity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AuthUser" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuthVerification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "AuthRateLimit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "lastRequest" BIGINT NOT NULL
);

-- CreateTable
CREATE TABLE "AuthAudit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "detail" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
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
INSERT INTO "new_CandidateProfile" ("autoReveal", "city", "country", "createdAt", "currentTitle", "employerDisplay", "expectedPayCurrency", "expectedPayMinor", "expectedPayPeriod", "firstName", "headline", "id", "lastActiveAt", "lastName", "linkedinUrl", "myJourney", "nextPitchAllowedAt", "noticePeriodDays", "openToCountries", "phone", "profileStrength", "projectProud", "publishedAt", "resumeKey", "roleFamily", "updatedAt", "userId", "visibility", "whatIBring", "workModes", "yearsExperience") SELECT "autoReveal", "city", "country", "createdAt", "currentTitle", "employerDisplay", "expectedPayCurrency", "expectedPayMinor", "expectedPayPeriod", "firstName", "headline", "id", "lastActiveAt", "lastName", "linkedinUrl", "myJourney", "nextPitchAllowedAt", "noticePeriodDays", "openToCountries", "phone", "profileStrength", "projectProud", "publishedAt", "resumeKey", "roleFamily", "updatedAt", "userId", "visibility", "whatIBring", "workModes", "yearsExperience" FROM "CandidateProfile";
DROP TABLE "CandidateProfile";
ALTER TABLE "new_CandidateProfile" RENAME TO "CandidateProfile";
CREATE UNIQUE INDEX "CandidateProfile_userId_key" ON "CandidateProfile"("userId");
CREATE INDEX "CandidateProfile_visibility_country_roleFamily_idx" ON "CandidateProfile"("visibility", "country", "roleFamily");
CREATE TABLE "new_SelectCandidate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "requestId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "score" INTEGER NOT NULL,
    "whyPicked" TEXT NOT NULL DEFAULT '',
    "strengths" JSONB NOT NULL DEFAULT '[]',
    "worthAsking" JSONB NOT NULL DEFAULT '[]',
    "mustHaveEvidence" JSONB NOT NULL DEFAULT '[]',
    "availability" TEXT NOT NULL DEFAULT '',
    "availabilityCheckedAt" DATETIME,
    "publishedAt" DATETIME,
    "candidateConfirmedAt" DATETIME,
    "decision" TEXT NOT NULL DEFAULT 'PENDING',
    "passReason" TEXT,
    "decidedAt" DATETIME,
    "matchId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SelectCandidate_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "SelectRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SelectCandidate_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "CandidateProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_SelectCandidate" ("candidateConfirmedAt", "candidateId", "createdAt", "decidedAt", "decision", "id", "matchId", "passReason", "rank", "requestId", "score", "strengths", "updatedAt", "whyPicked", "worthAsking") SELECT "candidateConfirmedAt", "candidateId", "createdAt", "decidedAt", "decision", "id", "matchId", "passReason", "rank", "requestId", "score", "strengths", "updatedAt", "whyPicked", "worthAsking" FROM "SelectCandidate";
DROP TABLE "SelectCandidate";
ALTER TABLE "new_SelectCandidate" RENAME TO "SelectCandidate";
CREATE UNIQUE INDEX "SelectCandidate_requestId_candidateId_key" ON "SelectCandidate"("requestId", "candidateId");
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
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "SelectRequest_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SelectRequest_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_SelectRequest" ("assignedAdminId", "brief", "closedAt", "companyId", "createdAt", "dueAt", "feeCurrency", "feeMinor", "id", "outcome", "paymentId", "requestedById", "roleId", "shortlistSharedAt", "stats", "status", "updatedAt") SELECT "assignedAdminId", "brief", "closedAt", "companyId", "createdAt", "dueAt", "feeCurrency", "feeMinor", "id", "outcome", "paymentId", "requestedById", "roleId", "shortlistSharedAt", "stats", "status", "updatedAt" FROM "SelectRequest";
DROP TABLE "SelectRequest";
ALTER TABLE "new_SelectRequest" RENAME TO "SelectRequest";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "SelectBriefDraft_roleId_key" ON "SelectBriefDraft"("roleId");

-- CreateIndex
CREATE INDEX "SelectPermission_candidateId_status_idx" ON "SelectPermission"("candidateId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "SelectPermission_requestId_candidateId_kind_key" ON "SelectPermission"("requestId", "candidateId", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "ExternalPayment_reference_key" ON "ExternalPayment"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "AuthUser_email_key" ON "AuthUser"("email");

-- CreateIndex
CREATE UNIQUE INDEX "AuthSession_token_key" ON "AuthSession"("token");

-- CreateIndex
CREATE INDEX "AuthSession_userId_idx" ON "AuthSession"("userId");

-- CreateIndex
CREATE INDEX "AuthIdentity_userId_idx" ON "AuthIdentity"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "AuthIdentity_providerId_accountId_key" ON "AuthIdentity"("providerId", "accountId");

-- CreateIndex
CREATE INDEX "AuthVerification_identifier_idx" ON "AuthVerification"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "AuthRateLimit_key_key" ON "AuthRateLimit"("key");

-- CreateIndex
CREATE INDEX "AuthAudit_userId_idx" ON "AuthAudit"("userId");

