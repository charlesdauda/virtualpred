CREATE TABLE "user_password_resets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_password_resets" ADD CONSTRAINT "user_password_resets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "user_password_resets_token_hash_unique" ON "user_password_resets" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "user_password_resets_user_id_idx" ON "user_password_resets" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_password_resets_expires_at_idx" ON "user_password_resets" USING btree ("expires_at");