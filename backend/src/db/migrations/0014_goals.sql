CREATE TYPE "public"."goal_direction" AS ENUM('closer', 'held', 'drifted');--> statement-breakpoint
CREATE TYPE "public"."goal_measure_kind" AS ENUM('latest', 'total');--> statement-breakpoint
CREATE TYPE "public"."goal_status" AS ENUM('active', 'achieved', 'let_go');--> statement-breakpoint
CREATE TABLE "goal_check_ins" (
	"id" serial PRIMARY KEY NOT NULL,
	"goal_id" integer NOT NULL,
	"local_date" date NOT NULL,
	"note" text,
	"value" numeric,
	"direction" "goal_direction",
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "goal_milestones" (
	"id" serial PRIMARY KEY NOT NULL,
	"goal_id" integer NOT NULL,
	"title" text NOT NULL,
	"position" integer NOT NULL,
	"target_date" date,
	"done_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "goals" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"title" text NOT NULL,
	"why" text,
	"year" integer,
	"target_date" date,
	"target_name" text,
	"plan_if" text,
	"plan_then" text,
	"home_position" integer,
	"status" "goal_status" DEFAULT 'active' NOT NULL,
	"status_note" text,
	"status_at" timestamp,
	"measure_name" text,
	"measure_unit" text,
	"measure_kind" "goal_measure_kind",
	"measure_start" numeric,
	"measure_target" numeric,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "goals_home_position_range" CHECK ("goals"."home_position" is null or ("goals"."home_position" between 1 and 3 and "goals"."status" = 'active')),
	CONSTRAINT "goals_measure_all_or_none" CHECK (("goals"."measure_name" is null and "goals"."measure_unit" is null and "goals"."measure_kind" is null
        and "goals"."measure_start" is null and "goals"."measure_target" is null)
        or ("goals"."measure_name" is not null and "goals"."measure_unit" is not null and "goals"."measure_kind" is not null
        and "goals"."measure_start" is not null and "goals"."measure_target" is not null)),
	CONSTRAINT "goals_closed_has_note" CHECK (("goals"."status" = 'active' and "goals"."status_note" is null and "goals"."status_at" is null)
        or ("goals"."status" <> 'active' and "goals"."status_note" is not null and "goals"."status_at" is not null))
);
--> statement-breakpoint
ALTER TABLE "goal_check_ins" ADD CONSTRAINT "goal_check_ins_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goal_milestones" ADD CONSTRAINT "goal_milestones_goal_id_goals_id_fk" FOREIGN KEY ("goal_id") REFERENCES "public"."goals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "goal_check_ins_goal_id_created_at_idx" ON "goal_check_ins" USING btree ("goal_id","created_at");--> statement-breakpoint
CREATE INDEX "goal_milestones_goal_id_position_idx" ON "goal_milestones" USING btree ("goal_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "goals_user_id_home_position_idx" ON "goals" USING btree ("user_id","home_position") WHERE "goals"."home_position" is not null;--> statement-breakpoint
CREATE INDEX "goals_user_id_year_idx" ON "goals" USING btree ("user_id","year");