CREATE TABLE "spin_bottle_predictions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"outcome" varchar(4) NOT NULL,
	"credits_charged" integer DEFAULT 50 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "spin_bottle_predictions" ADD CONSTRAINT "spin_bottle_predictions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "spin_bottle_predictions_user_created_idx" ON "spin_bottle_predictions" USING btree ("user_id","created_at");