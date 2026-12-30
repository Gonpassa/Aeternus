# Muscle parts are saved beside Muscle ids in the same columns

The first body figure shaded a whole triceps or a whole chest, which says little about a lift that aims at one head of the triceps or the upper chest.
This record says how Muscles split into Parts, where the Parts are saved and where the finer drawing comes from.

## Parts are ids beside the Muscle ids

Ten Muscles are split into Parts (`MUSCLE_PARTS` in shared-types): chest, biceps, triceps, traps, glutes, quads, calves, hamstrings, forearms and abs. Each Part id is shaped `<muscle>-<part>`, such as `chest-upper` or `triceps-lateral`. Calves split into the gastrocnemius and the soleus, and the front calf pieces over the tibialis become a new whole Muscle, shins, so a calf raise no longer lights the front of the shin.
The Muscles list keeps its 20 ids and adds shins.

A Part id is saved in the same `muscles_main` and `muscles_helping` text arrays as a Muscle id, so migration 0020 stands and no migration is added.
A Muscle id means all of its Parts; a Part id means that Part alone.
The API refuses a Part listed beside its own Muscle, in one list or across the two, on top of the refusals ADR 0021 names.
A row saved before this change reads as stored: `chest` lights all three chest Parts.

## Saving compacts

The client expands the saved lists to one state per Part (main wins over helping), and compacts back on save: a split Muscle whose Parts all share one state is saved as the Muscle id, otherwise each Part by its own id in `MUSCLE_PARTS` order.
So a Muscle the user never refined stays one id, and the lists stay short.
Chips follow the same rule: a Muscle's name when its Parts share a state, its Parts otherwise.

## The starter list names Parts

The client's starter list of lifts is rewritten Part by Part, and a Muscle named by its own id there means all of its Parts. No exercise in the plan had saved muscles when this was decided, so every one of them reads from the starter list by name and shows the finer muscles once deployed, with no change to stored data. The list adds Overhead triceps extension, Incline dumbbell curl and Preacher curl.

## The drawing is still MuscleMap's

We kept the MuscleMap drawing ADR 0021 copied and re-keyed each of its subpaths to a Part, since most heads were already separate subpaths inside one muscle id.
Four cuts of our own add what it lacks: the chest into three bands, each biceps lengthwise, the back triceps middle strip at the line y=505 (long head above, medial head below) and the front quad spindle lengthwise (outer quad and rectus femoris).
Humanome's muscle-map (CC BY-SA 4.0) was the other candidate; it draws no lower chest and would need a credit line under the figure, so the drawing stays with the MIT one already in the repository.
