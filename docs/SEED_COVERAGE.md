# Sample data coverage

Counts from a fresh seed at `2026-12-16T09:00:00Z`, produced by `src/server/__tests__/seed.test.ts`. The same test
seeds twice, compares the counts, runs the additive update and checks that it adds nothing, that no ledger goes
below zero, that every paid Select order matches one payment, and that no address could receive mail.

| Table | Rows | If empty, why |
| --- | --- | --- |
| User | 27 |  |
| Setting | 10 |  |
| CandidateProfile | 18 |  |
| Skill | 30 |  |
| CandidateSkill | 45 |  |
| Experience | 50 |  |
| Certificate | 7 |  |
| Pitch | 18 |  |
| BlockedCompany | 1 |  |
| Assessment | 16 |  |
| AssessmentItem | 135 |  |
| QuestionBankItem | 172 |  |
| Company | 4 |  |
| CompanyMember | 5 |  |
| VerificationCase | 4 |  |
| VerificationCheck | 20 |  |
| Role | 11 |  |
| RoleSkill | 27 |  |
| Swipe | 15 |  |
| Match | 14 |  |
| Message | 37 |  |
| Interview | 2 |  |
| PipelineEvent | 24 |  |
| MatchNote | 1 |  |
| ShareLink | 1 |  |
| SelectRequest | 5 |  |
| SelectBriefDraft | 0 | Drafts are private work in progress |
| SelectPermission | 10 |  |
| ExternalPayment | 0 | Real receipts, verified pilot only |
| SelectCandidate | 7 |  |
| Plan | 4 |  |
| Subscription | 4 |  |
| UnlockLedger | 22 |  |
| CheckoutSession | 0 | Short-lived, made when someone pays |
| Payment | 11 |  |
| Invoice | 10 |  |
| Notification | 5 |  |
| Report | 1 |  |
| Event | 16763 |  |
| AuditLog | 5 |  |
| OutboundWebhook | 1 |  |
| MediaObject | 0 | 36 rows when storage is in the database; files on disk locally |
| AuthUser | 0 | Real people only, never seeded |
| AuthSession | 0 | As above |
| AuthIdentity | 0 | As above |
| AuthVerification | 0 | As above |
| AuthRateLimit | 0 | As above |
| AuthAudit | 0 | As above |
