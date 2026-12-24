CREATE TYPE "public"."exercise_kind" AS ENUM('weight and reps', 'reps', 'hold');--> statement-breakpoint
CREATE TABLE "exercises" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"name" text NOT NULL,
	"kind" "exercise_kind" NOT NULL,
	"sets" integer NOT NULL,
	"sets_right" integer,
	"one_side_at_a_time" boolean DEFAULT false NOT NULL,
	"range_min" integer NOT NULL,
	"range_max" integer NOT NULL,
	"weight" numeric,
	"weight_is_each" boolean DEFAULT false NOT NULL,
	"note" text,
	"goes_up_on_its_own" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "exercises_range_ordered" CHECK ("exercises"."range_min" <= "exercises"."range_max"),
	CONSTRAINT "exercises_right_sets_one_sided" CHECK (("exercises"."one_side_at_a_time" and "exercises"."sets_right" is not null)
        or (not "exercises"."one_side_at_a_time" and "exercises"."sets_right" is null))
);
--> statement-breakpoint
CREATE TABLE "routine_slot_exercises" (
	"slot_id" integer NOT NULL,
	"exercise_id" integer NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "routine_slot_exercises_slot_id_position_pk" PRIMARY KEY("slot_id","position")
);
--> statement-breakpoint
CREATE TABLE "routine_slots" (
	"id" serial PRIMARY KEY NOT NULL,
	"routine_id" integer NOT NULL,
	"position" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "routines" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"name" text NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "routine_slot_exercises" ADD CONSTRAINT "routine_slot_exercises_slot_id_routine_slots_id_fk" FOREIGN KEY ("slot_id") REFERENCES "public"."routine_slots"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "routine_slot_exercises" ADD CONSTRAINT "routine_slot_exercises_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "routine_slots" ADD CONSTRAINT "routine_slots_routine_id_routines_id_fk" FOREIGN KEY ("routine_id") REFERENCES "public"."routines"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "routines" ADD CONSTRAINT "routines_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exercises_user_id_idx" ON "exercises" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "routine_slots_routine_id_position_idx" ON "routine_slots" USING btree ("routine_id","position");--> statement-breakpoint
CREATE INDEX "routines_user_id_position_idx" ON "routines" USING btree ("user_id","position");