CREATE TYPE "public"."goal_attachment_kind" AS ENUM('link', 'file');--> statement-breakpoint
CREATE TABLE "goal_attachment_bytes" (
	"attachment_id" integer PRIMARY KEY NOT NULL,
	"data" "bytea" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "goal_attachments" (
	"id" serial PRIMARY KEY NOT NULL,
	"goal_id" integer NOT NULL,
	"kind" "goal_attachment_kind" NOT NULL,
	"title" text NOT NULL,
	"local_date" date,
	"url" text,
	"file_name" text,
	"content_type" text,
	"size" integer,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "goal_attachments_kind_shape" CHECK (("goal_attachments"."kind" = 'link' and "goal_attachments"."url" is not null and "goal_attachments"."content_type" is null)
        or ("goal_attachments"."kind" = 'file' and "goal_attachments"."url" is null and "goal_attachments"."content_type" is not null
        and "goal_attachments"."size" is not null))
);
--> statement-breakpoint
ALTER TABLE "goal_attachment_bytes" ADD CONSTRAINT "goal_attachment_bytes_attachment_id_goal_attachments_id_fk" FOREIGN KEY ("attachment_id") REFERENCES "public"."goal_attachments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_attachments" ADD CONSTRAINT "goal_attachments_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "goal_attachments_goal_id_idx" ON "goal_attachments" USING btree ("goal_id");