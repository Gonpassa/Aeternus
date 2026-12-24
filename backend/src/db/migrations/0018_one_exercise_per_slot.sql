-- A slot keeps the first Exercise it took turns among. The others stay in the library.
ALTER TABLE "routine_slots" ADD COLUMN "exercise_id" integer;--> statement-breakpoint
UPDATE "routine_slots" SET "exercise_id" = (
	SELECT "exercise_id" FROM "routine_slot_exercises"
	WHERE "routine_slot_exercises"."slot_id" = "routine_slots"."id"
	ORDER BY "position" LIMIT 1
);--> statement-breakpoint
DELETE FROM "routine_slots" WHERE "exercise_id" IS NULL;--> statement-breakpoint
ALTER TABLE "routine_slots" ALTER COLUMN "exercise_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "routine_slots" ADD CONSTRAINT "routine_slots_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
DROP TABLE "routine_slot_exercises";
