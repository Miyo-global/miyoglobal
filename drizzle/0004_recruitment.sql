CREATE SEQUENCE "public"."rec_job_ref_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1001 CACHE 1;--> statement-breakpoint
CREATE TABLE "rec_accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rec_application_events" (
	"id" text PRIMARY KEY NOT NULL,
	"application_id" text NOT NULL,
	"from_status" text,
	"to_status" text NOT NULL,
	"internal_note" text DEFAULT '' NOT NULL,
	"actor_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rec_applications" (
	"id" text PRIMARY KEY NOT NULL,
	"ref" text NOT NULL,
	"candidate_id" text NOT NULL,
	"job_id" text,
	"document_id" text NOT NULL,
	"submission_key" text NOT NULL,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"location" text DEFAULT '' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'SUBMITTED' NOT NULL,
	"consent_at" timestamp with time zone NOT NULL,
	"share_consent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rec_applications_ref_unique" UNIQUE("ref"),
	CONSTRAINT "rec_applications_status_ck" CHECK ("rec_applications"."status" in ('SUBMITTED','UNDER_REVIEW','SHORTLISTED','INTERVIEW_SCHEDULED','SELECTED','REJECTED','WITHDRAWN'))
);
--> statement-breakpoint
CREATE TABLE "rec_audit_events" (
	"id" text PRIMARY KEY NOT NULL,
	"seq" bigint GENERATED ALWAYS AS IDENTITY (sequence name "rec_audit_events_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"actor_id" text,
	"actor_label" text NOT NULL,
	"actor_role" text NOT NULL,
	"action" text NOT NULL,
	"resource_type" text NOT NULL,
	"resource_id" text DEFAULT '' NOT NULL,
	"outcome" text NOT NULL,
	"request_id" text NOT NULL,
	"changed_fields" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"before" jsonb,
	"after" jsonb,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	CONSTRAINT "rec_audit_events_outcome_ck" CHECK ("rec_audit_events"."outcome" in ('SUCCESS','FAILURE','DENIED'))
);
--> statement-breakpoint
CREATE TABLE "rec_candidates" (
	"user_id" text PRIMARY KEY NOT NULL,
	"full_name" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"location" text DEFAULT '' NOT NULL,
	"headline" text DEFAULT '' NOT NULL,
	"experience_years" real,
	"experience" text DEFAULT '' NOT NULL,
	"skills" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"cv_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rec_companies" (
	"id" text PRIMARY KEY NOT NULL,
	"legal_name" text NOT NULL,
	"display_name" text NOT NULL,
	"domain" text NOT NULL,
	"website" text DEFAULT '' NOT NULL,
	"country" text DEFAULT 'IN' NOT NULL,
	"city" text DEFAULT '' NOT NULL,
	"size_band" text DEFAULT '' NOT NULL,
	"about" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'UNVERIFIED' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rec_companies_domain_unique" UNIQUE("domain"),
	CONSTRAINT "rec_companies_status_ck" CHECK ("rec_companies"."status" in ('UNVERIFIED','PENDING','VERIFIED','REJECTED'))
);
--> statement-breakpoint
CREATE TABLE "rec_company_members" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text DEFAULT 'MEMBER' NOT NULL,
	"status" text NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"decided_by" text,
	"decided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rec_company_members_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "rec_company_members_role_ck" CHECK ("rec_company_members"."role" in ('OWNER','MEMBER')),
	CONSTRAINT "rec_company_members_status_ck" CHECK ("rec_company_members"."status" in ('ACTIVE','REQUESTED','DECLINED','REMOVED'))
);
--> statement-breakpoint
CREATE TABLE "rec_documents" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"company_id" text,
	"kind" text NOT NULL,
	"file_name" text NOT NULL,
	"mime_type" text NOT NULL,
	"size" integer NOT NULL,
	"sha256" text NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rec_documents_kind_ck" CHECK ("rec_documents"."kind" in ('cv','company'))
);
--> statement-breakpoint
CREATE TABLE "rec_import_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"summary" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rec_job_assignments" (
	"id" text PRIMARY KEY NOT NULL,
	"job_id" text NOT NULL,
	"manager_id" text NOT NULL,
	"assigned_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "rec_job_revisions" (
	"id" text PRIMARY KEY NOT NULL,
	"job_id" text NOT NULL,
	"number" integer NOT NULL,
	"status" text NOT NULL,
	"content" jsonb NOT NULL,
	"base_version" integer NOT NULL,
	"created_by" text,
	"reviewed_by" text,
	"reviewed_at" timestamp with time zone,
	"review_note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rec_job_revisions_status_ck" CHECK ("rec_job_revisions"."status" in ('APPLIED','PENDING','APPROVED','REJECTED'))
);
--> statement-breakpoint
CREATE TABLE "rec_jobs" (
	"id" text PRIMARY KEY NOT NULL,
	"ref" text NOT NULL,
	"slug" text NOT NULL,
	"status" text DEFAULT 'DRAFT' NOT NULL,
	"content" jsonb NOT NULL,
	"title" text GENERATED ALWAYS AS (content->>'title') STORED,
	"location" text GENERATED ALWAYS AS (content->>'location') STORED,
	"sector" text GENERATED ALWAYS AS (content->>'sector') STORED,
	"deadline" text GENERATED ALWAYS AS (content->>'deadline') STORED,
	"version" integer DEFAULT 1 NOT NULL,
	"company_id" text,
	"requirement_id" text,
	"manager_id" text,
	"internal_notes" text DEFAULT '' NOT NULL,
	"review_note" text DEFAULT '' NOT NULL,
	"source" text DEFAULT 'desk' NOT NULL,
	"created_by" text,
	"updated_by" text,
	"published_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rec_jobs_ref_unique" UNIQUE("ref"),
	CONSTRAINT "rec_jobs_slug_unique" UNIQUE("slug"),
	CONSTRAINT "rec_jobs_status_ck" CHECK ("rec_jobs"."status" in ('DRAFT','PENDING_APPROVAL','PUBLISHED','CLOSED','ARCHIVED'))
);
--> statement-breakpoint
CREATE TABLE "rec_notifications" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"title" text NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"href" text DEFAULT '' NOT NULL,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rec_rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"reset_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rec_requirements" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text NOT NULL,
	"status" text DEFAULT 'DRAFT' NOT NULL,
	"content" jsonb NOT NULL,
	"created_by" text NOT NULL,
	"manager_id" text,
	"review_note" text DEFAULT '' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"submitted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rec_requirements_status_ck" CHECK ("rec_requirements"."status" in ('DRAFT','SUBMITTED','IN_REVIEW','CHANGES_REQUESTED','ACCEPTED','REJECTED','CLOSED'))
);
--> statement-breakpoint
CREATE TABLE "rec_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"mfa_at" timestamp with time zone,
	CONSTRAINT "rec_sessions_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "rec_shortlist_feedback" (
	"id" text PRIMARY KEY NOT NULL,
	"item_id" text NOT NULL,
	"decision" text NOT NULL,
	"comment" text DEFAULT '' NOT NULL,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rec_shortlist_feedback_decision_ck" CHECK ("rec_shortlist_feedback"."decision" in ('INTERVIEW','HOLD','DECLINE'))
);
--> statement-breakpoint
CREATE TABLE "rec_shortlist_items" (
	"id" text PRIMARY KEY NOT NULL,
	"requirement_id" text NOT NULL,
	"application_id" text NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"shared_by" text NOT NULL,
	"withdrawn_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rec_staff" (
	"user_id" text PRIMARY KEY NOT NULL,
	"role" text NOT NULL,
	"invited_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rec_staff_role_ck" CHECK ("rec_staff"."role" in ('SUPERADMIN','ADMIN','MANAGER'))
);
--> statement-breakpoint
CREATE TABLE "rec_staff_invitations" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"role" text NOT NULL,
	"token_hash" text NOT NULL,
	"invited_by" text,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rec_staff_invitations_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "rec_staff_invitations_role_ck" CHECK ("rec_staff_invitations"."role" in ('SUPERADMIN','ADMIN','MANAGER'))
);
--> statement-breakpoint
CREATE TABLE "rec_two_factors" (
	"id" text PRIMARY KEY NOT NULL,
	"secret" text NOT NULL,
	"backup_codes" text NOT NULL,
	"user_id" text NOT NULL,
	"verified" boolean DEFAULT true,
	"failed_verification_count" integer DEFAULT 0,
	"locked_until" timestamp with time zone,
	CONSTRAINT "rec_two_factors_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE "rec_users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text DEFAULT '' NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"two_factor_enabled" boolean DEFAULT false,
	"account_type" text,
	"suspended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rec_users_email_unique" UNIQUE("email"),
	CONSTRAINT "rec_users_type_ck" CHECK ("rec_users"."account_type" in ('candidate','company','staff'))
);
--> statement-breakpoint
CREATE TABLE "rec_verification_cases" (
	"id" text PRIMARY KEY NOT NULL,
	"company_id" text NOT NULL,
	"status" text DEFAULT 'SUBMITTED' NOT NULL,
	"registration_type" text NOT NULL,
	"registration_number" text NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"document_ids" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"submitted_by" text NOT NULL,
	"decided_by" text,
	"decided_at" timestamp with time zone,
	"decision_note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rec_verification_cases_status_ck" CHECK ("rec_verification_cases"."status" in ('SUBMITTED','APPROVED','REJECTED'))
);
--> statement-breakpoint
CREATE TABLE "rec_verifications" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "rec_accounts" ADD CONSTRAINT "rec_accounts_user_id_rec_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."rec_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_application_events" ADD CONSTRAINT "rec_application_events_application_id_rec_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."rec_applications"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_application_events" ADD CONSTRAINT "rec_application_events_actor_id_rec_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_applications" ADD CONSTRAINT "rec_applications_candidate_id_rec_users_id_fk" FOREIGN KEY ("candidate_id") REFERENCES "public"."rec_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_applications" ADD CONSTRAINT "rec_applications_job_id_rec_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."rec_jobs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_applications" ADD CONSTRAINT "rec_applications_document_id_rec_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."rec_documents"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_candidates" ADD CONSTRAINT "rec_candidates_user_id_rec_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."rec_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_candidates" ADD CONSTRAINT "rec_candidates_cv_id_rec_documents_id_fk" FOREIGN KEY ("cv_id") REFERENCES "public"."rec_documents"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_companies" ADD CONSTRAINT "rec_companies_created_by_rec_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_company_members" ADD CONSTRAINT "rec_company_members_company_id_rec_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."rec_companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_company_members" ADD CONSTRAINT "rec_company_members_user_id_rec_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."rec_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_company_members" ADD CONSTRAINT "rec_company_members_decided_by_rec_users_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_documents" ADD CONSTRAINT "rec_documents_owner_id_rec_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."rec_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_documents" ADD CONSTRAINT "rec_documents_company_id_rec_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."rec_companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_job_assignments" ADD CONSTRAINT "rec_job_assignments_job_id_rec_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."rec_jobs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_job_assignments" ADD CONSTRAINT "rec_job_assignments_manager_id_rec_users_id_fk" FOREIGN KEY ("manager_id") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_job_assignments" ADD CONSTRAINT "rec_job_assignments_assigned_by_rec_users_id_fk" FOREIGN KEY ("assigned_by") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_job_revisions" ADD CONSTRAINT "rec_job_revisions_job_id_rec_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."rec_jobs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_job_revisions" ADD CONSTRAINT "rec_job_revisions_created_by_rec_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_job_revisions" ADD CONSTRAINT "rec_job_revisions_reviewed_by_rec_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_jobs" ADD CONSTRAINT "rec_jobs_company_id_rec_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."rec_companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_jobs" ADD CONSTRAINT "rec_jobs_requirement_id_rec_requirements_id_fk" FOREIGN KEY ("requirement_id") REFERENCES "public"."rec_requirements"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_jobs" ADD CONSTRAINT "rec_jobs_manager_id_rec_users_id_fk" FOREIGN KEY ("manager_id") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_jobs" ADD CONSTRAINT "rec_jobs_created_by_rec_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_jobs" ADD CONSTRAINT "rec_jobs_updated_by_rec_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_notifications" ADD CONSTRAINT "rec_notifications_user_id_rec_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."rec_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_requirements" ADD CONSTRAINT "rec_requirements_company_id_rec_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."rec_companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_requirements" ADD CONSTRAINT "rec_requirements_created_by_rec_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_requirements" ADD CONSTRAINT "rec_requirements_manager_id_rec_users_id_fk" FOREIGN KEY ("manager_id") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_sessions" ADD CONSTRAINT "rec_sessions_user_id_rec_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."rec_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_shortlist_feedback" ADD CONSTRAINT "rec_shortlist_feedback_item_id_rec_shortlist_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."rec_shortlist_items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_shortlist_feedback" ADD CONSTRAINT "rec_shortlist_feedback_created_by_rec_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_shortlist_items" ADD CONSTRAINT "rec_shortlist_items_requirement_id_rec_requirements_id_fk" FOREIGN KEY ("requirement_id") REFERENCES "public"."rec_requirements"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_shortlist_items" ADD CONSTRAINT "rec_shortlist_items_application_id_rec_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."rec_applications"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_shortlist_items" ADD CONSTRAINT "rec_shortlist_items_shared_by_rec_users_id_fk" FOREIGN KEY ("shared_by") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_staff" ADD CONSTRAINT "rec_staff_user_id_rec_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."rec_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_staff" ADD CONSTRAINT "rec_staff_invited_by_rec_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_staff_invitations" ADD CONSTRAINT "rec_staff_invitations_invited_by_rec_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_two_factors" ADD CONSTRAINT "rec_two_factors_user_id_rec_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."rec_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_verification_cases" ADD CONSTRAINT "rec_verification_cases_company_id_rec_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."rec_companies"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_verification_cases" ADD CONSTRAINT "rec_verification_cases_submitted_by_rec_users_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rec_verification_cases" ADD CONSTRAINT "rec_verification_cases_decided_by_rec_users_id_fk" FOREIGN KEY ("decided_by") REFERENCES "public"."rec_users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "rec_accounts_user_idx" ON "rec_accounts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "rec_application_events_app_idx" ON "rec_application_events" USING btree ("application_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "rec_applications_job_idx" ON "rec_applications" USING btree ("candidate_id","job_id");--> statement-breakpoint
CREATE UNIQUE INDEX "rec_applications_key_idx" ON "rec_applications" USING btree ("candidate_id","submission_key");--> statement-breakpoint
CREATE INDEX "rec_applications_by_job_idx" ON "rec_applications" USING btree ("job_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "rec_audit_events_seq_idx" ON "rec_audit_events" USING btree ("seq");--> statement-breakpoint
CREATE INDEX "rec_audit_events_resource_idx" ON "rec_audit_events" USING btree ("resource_type","resource_id","seq");--> statement-breakpoint
CREATE INDEX "rec_audit_events_actor_idx" ON "rec_audit_events" USING btree ("actor_id","seq");--> statement-breakpoint
CREATE INDEX "rec_audit_events_action_idx" ON "rec_audit_events" USING btree ("action","seq");--> statement-breakpoint
CREATE INDEX "rec_audit_events_at_idx" ON "rec_audit_events" USING btree ("at");--> statement-breakpoint
CREATE INDEX "rec_company_members_company_idx" ON "rec_company_members" USING btree ("company_id","status");--> statement-breakpoint
CREATE INDEX "rec_documents_owner_idx" ON "rec_documents" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "rec_documents_company_idx" ON "rec_documents" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "rec_job_assignments_job_idx" ON "rec_job_assignments" USING btree ("job_id");--> statement-breakpoint
CREATE UNIQUE INDEX "rec_job_revisions_number_idx" ON "rec_job_revisions" USING btree ("job_id","number");--> statement-breakpoint
CREATE UNIQUE INDEX "rec_job_revisions_pending_idx" ON "rec_job_revisions" USING btree ("job_id") WHERE "rec_job_revisions"."status" = 'PENDING';--> statement-breakpoint
CREATE INDEX "rec_jobs_status_idx" ON "rec_jobs" USING btree ("status","published_at");--> statement-breakpoint
CREATE INDEX "rec_jobs_manager_idx" ON "rec_jobs" USING btree ("manager_id");--> statement-breakpoint
CREATE INDEX "rec_jobs_company_idx" ON "rec_jobs" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "rec_notifications_user_idx" ON "rec_notifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "rec_requirements_company_idx" ON "rec_requirements" USING btree ("company_id","status");--> statement-breakpoint
CREATE INDEX "rec_requirements_manager_idx" ON "rec_requirements" USING btree ("manager_id");--> statement-breakpoint
CREATE INDEX "rec_sessions_user_idx" ON "rec_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "rec_shortlist_feedback_item_idx" ON "rec_shortlist_feedback" USING btree ("item_id");--> statement-breakpoint
CREATE UNIQUE INDEX "rec_shortlist_items_unique_idx" ON "rec_shortlist_items" USING btree ("requirement_id","application_id");--> statement-breakpoint
CREATE UNIQUE INDEX "rec_staff_invitations_open_idx" ON "rec_staff_invitations" USING btree ("email") WHERE "rec_staff_invitations"."accepted_at" is null and "rec_staff_invitations"."revoked_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "rec_verification_open_idx" ON "rec_verification_cases" USING btree ("company_id") WHERE "rec_verification_cases"."status" = 'SUBMITTED';--> statement-breakpoint
CREATE INDEX "rec_verification_status_idx" ON "rec_verification_cases" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "rec_verifications_identifier_idx" ON "rec_verifications" USING btree ("identifier");--> statement-breakpoint
CREATE FUNCTION rec_audit_append_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'rec_audit_events is append-only: % is not allowed', TG_OP USING ERRCODE = 'insufficient_privilege';
END $$;--> statement-breakpoint
CREATE TRIGGER rec_audit_no_change BEFORE UPDATE OR DELETE ON "rec_audit_events" FOR EACH ROW EXECUTE FUNCTION rec_audit_append_only();--> statement-breakpoint
CREATE TRIGGER rec_audit_no_truncate BEFORE TRUNCATE ON "rec_audit_events" FOR EACH STATEMENT EXECUTE FUNCTION rec_audit_append_only();
