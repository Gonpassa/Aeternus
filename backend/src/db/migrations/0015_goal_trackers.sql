CREATE TYPE "public"."tracker_field_kind" AS ENUM('number', 'pair', 'count', 'duration');--> statement-breakpoint
CREATE TABLE "goal_reading_values" (
	"reading_id" integer NOT NULL,
	"field_id" integer NOT NULL,
	"value" numeric NOT NULL,
	"right_value" numeric,
	CONSTRAINT "goal_reading_values_reading_id_field_id_pk" PRIMARY KEY("reading_id","field_id")
);
--> statement-breakpoint
CREATE TABLE "goal_readings" (
	"id" serial PRIMARY KEY NOT NULL,
	"tracker_id" integer NOT NULL,
	"local_date" date NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "goal_tracker_fields" (
	"id" serial PRIMARY KEY NOT NULL,
	"tracker_id" integer NOT NULL,
	"goal_id" integer NOT NULL,
	"name" text NOT NULL,
	"kind" "tracker_field_kind" NOT NULL,
	"unit" text,
	"position" integer NOT NULL,
	"drives_progress" boolean DEFAULT false NOT NULL,
	"progress_kind" "goal_measure_kind",
	"progress_start" numeric,
	"progress_target" numeric,
	CONSTRAINT "goal_tracker_fields_progress_all_or_none" CHECK (("goal_tracker_fields"."drives_progress" and "goal_tracker_fields"."progress_kind" is not null
        and "goal_tracker_fields"."progress_start" is not null and "goal_tracker_fields"."progress_target" is not null)
        or (not "goal_tracker_fields"."drives_progress" and "goal_tracker_fields"."progress_kind" is null
        and "goal_tracker_fields"."progress_start" is null and "goal_tracker_fields"."progress_target" is null))
);
--> statement-breakpoint
CREATE TABLE "goal_trackers" (
	"id" serial PRIMARY KEY NOT NULL,
	"goal_id" integer NOT NULL,
	"name" text NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "goals" DROP CONSTRAINT "goals_measure_all_or_none";--> statement-breakpoint
ALTER TABLE "goal_reading_values" ADD CONSTRAINT "goal_reading_values_reading_id_goal_readings_id_fk" FOREIGN KEY ("reading_id") REFERENCES "public"."goal_readings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_reading_values" ADD CONSTRAINT "goal_reading_values_field_id_goal_tracker_fields_id_fk" FOREIGN KEY ("field_id") REFERENCES "public"."goal_tracker_fields"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_readings" ADD CONSTRAINT "goal_readings_tracker_id_goal_trackers_id_fk" FOREIGN KEY ("tracker_id") REFERENCES "public"."goal_trackers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_tracker_fields" ADD CONSTRAINT "goal_tracker_fields_tracker_id_goal_trackers_id_fk" FOREIGN KEY ("tracker_id") REFERENCES "public"."goal_trackers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_tracker_fields" ADD CONSTRAINT "goal_tracker_fields_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_trackers" ADD CONSTRAINT "goal_trackers_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "goal_reading_values_field_id_idx" ON "goal_reading_values" USING btree ("field_id");--> statement-breakpoint
CREATE INDEX "goal_readings_tracker_id_local_date_idx" ON "goal_readings" USING btree ("tracker_id","local_date");--> statement-breakpoint
CREATE INDEX "goal_tracker_fields_tracker_id_position_idx" ON "goal_tracker_fields" USING btree ("tracker_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "goal_tracker_fields_goal_id_progress_idx" ON "goal_tracker_fields" USING btree ("goal_id") WHERE "goal_tracker_fields"."drives_progress";--> statement-breakpoint
CREATE INDEX "goal_trackers_goal_id_position_idx" ON "goal_trackers" USING btree ("goal_id","position");--> statement-breakpoint
-- Each Measure becomes a one-field tracker that drives progress, and each check-in number
-- becomes a reading on that check-in's local date, before the old columns are dropped.
INSERT INTO "goal_trackers" ("goal_id", "name", "position", "created_at")
SELECT "id", "measure_name", 0, "created_at" FROM "goals" WHERE "measure_name" IS NOT NULL;--> statement-breakpoint
INSERT INTO "goal_tracker_fields" ("tracker_id", "goal_id", "name", "kind", "unit", "position", "drives_progress", "progress_kind", "progress_start", "progress_target")
SELECT t."id", g."id", g."measure_name", 'number', g."measure_unit", 0, true, g."measure_kind", g."measure_start", g."measure_target"
FROM "goals" g JOIN "goal_trackers" t ON t."goal_id" = g."id" WHERE g."measure_name" IS NOT NULL;--> statement-breakpoint
-- A goal whose Measure was cleared can still hold check-in numbers; they keep a home in a
-- tracker that does not drive progress.
INSERT INTO "goal_trackers" ("goal_id", "name", "position", "created_at")
SELECT g."id", 'Check-in numbers', 0, g."created_at" FROM "goals" g
WHERE g."measure_name" IS NULL
  AND EXISTS (SELECT 1 FROM "goal_check_ins" c WHERE c."goal_id" = g."id" AND c."value" IS NOT NULL);--> statement-breakpoint
INSERT INTO "goal_tracker_fields" ("tracker_id", "goal_id", "name", "kind", "position", "drives_progress")
SELECT t."id", t."goal_id", 'Number', 'number', 0, false
FROM "goal_trackers" t JOIN "goals" g ON g."id" = t."goal_id"
WHERE g."measure_name" IS NULL;--> statement-breakpoint
ALTER TABLE "goal_readings" ADD COLUMN "migrated_check_in_id" integer;--> statement-breakpoint
INSERT INTO "goal_readings" ("tracker_id", "local_date", "created_at", "migrated_check_in_id")
SELECT t."id", c."local_date", c."created_at", c."id"
FROM "goal_check_ins" c JOIN "goal_trackers" t ON t."goal_id" = c."goal_id"
WHERE c."value" IS NOT NULL ORDER BY c."id";--> statement-breakpoint
INSERT INTO "goal_reading_values" ("reading_id", "field_id", "value")
SELECT r."id", f."id", c."value"
FROM "goal_readings" r
JOIN "goal_check_ins" c ON c."id" = r."migrated_check_in_id"
JOIN "goal_tracker_fields" f ON f."tracker_id" = r."tracker_id";--> statement-breakpoint
ALTER TABLE "goal_readings" DROP COLUMN "migrated_check_in_id";--> statement-breakpoint
ALTER TABLE "goal_check_ins" DROP COLUMN "value";--> statement-breakpoint
ALTER TABLE "goals" DROP COLUMN "measure_name";--> statement-breakpoint
ALTER TABLE "goals" DROP COLUMN "measure_unit";--> statement-breakpoint
ALTER TABLE "goals" DROP COLUMN "measure_kind";--> statement-breakpoint
ALTER TABLE "goals" DROP COLUMN "measure_start";--> statement-breakpoint
ALTER TABLE "goals" DROP COLUMN "measure_target";