CREATE TABLE "efootball_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"status" varchar(20) DEFAULT 'pending' NOT NULL,
	"credits_charged" integer DEFAULT 10 NOT NULL,
	"booking_code" text,
	"kickoff_at" timestamp with time zone,
	"admin_note" text,
	"reviewed_by" uuid,
	"fulfilled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "efootball_requests" ADD CONSTRAINT "efootball_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "efootball_requests" ADD CONSTRAINT "efootball_requests_reviewed_by_admins_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."admins"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "efootball_requests_user_id_idx" ON "efootball_requests" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "efootball_requests_status_idx" ON "efootball_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "efootball_requests_created_at_idx" ON "efootball_requests" USING btree ("created_at");