# Trackers replace the Measure, and readings are deleted, not edited

ADR 0019 gave a Goal one optional number, its Measure, read from the numbers on its check-ins.
That cannot hold a hip assessment, where internal and external rotation are each a left and a right value taken on a day, and it cannot grow into the workout module, which needs the same field blocks.
A Goal now holds **Trackers**, and its progress reads one field of one of them.
This record amends ADR 0019 in two places and leaves the rest of it standing.

## What changes in ADR 0019

ADR 0019 said the goal's current number is a read over its check-ins, the latest one that carried a number.
It is now a read over **Readings**: the latest reading of the one field that drives progress, or that field's start before it has any.
A check-in no longer carries a number.
It keeps its words and its direction and stays append-only, as ADR 0011 and ADR 0019 say.
The Sunday check-in and the goal page's Check in ask for the progress field alone and save the answer as a reading dated the check-in's own day, in the same transaction as the check-in.

ADR 0019 also said that no number is ever deleted.
That is amended for readings: **a mistaken reading may be deleted, and none is ever edited.**
A check-in is a statement about a week in the user's words, so deleting it would erase what they said.
A reading is a measurement, and a wrongly typed 90° is not a fact worth keeping beside the true 24°.
Deleting is the only correction offered, because editing would let a stored value stand in for what was measured on that day, and a deletion leaves every other reading exactly as it was taken.

## The shape

- A **Tracker** belongs to one Goal and ends with it. A Goal may have several.
- A tracker holds **fields**. A field is a number with a unit, a left and right pair (one value per side, one unit), a count, or a duration (stored in seconds).
- A **Reading** is a date and a value for some of the tracker's fields. It need not hold all of them, because a check-in saves the progress field alone.
- At most one field per Goal **drives progress**, with a start, a target and the Measure's two kinds: **latest** or running **total**. The database holds this with a partial unique index.
- A pair that drives progress is read against the side farther from the target, so a goal of 40° on both hips is not met by one hip. For a falling target that is the higher side.
- A saved tracker can be edited: its name, its field names and units, and the progress field's start, target and kind. Field kinds, which field drives progress and the list of fields are fixed, so every stored reading stays valid. Adding or removing a field on a saved tracker is not offered.
- Removing a tracker deletes all of its readings, the one bulk deletion here; the goal page asks twice before it does.
- Sets, sessions and routines of the workout module never become readings; the module shares the field kinds and their inputs and displays, and keeps its own records.

## Status

Accepted. Amends ADR 0019.

## Considered options

**Keep the Measure and attach files to carry the numbers.**
Rejected: it stores files for what is really a set of dated numbers, and it leaves the workout module to invent its own field inputs. Files and links on a goal remain a separate, later part.

**Let a reading be edited.**
Rejected: an edited value can no longer be told from one that was measured, and deleting a mistaken one does the same job.

**Keep a number on the check-in as well as a reading.**
Rejected: two answers to the same question. The check-in's number is now the reading it saved.

**Show the better side of a pair, or the average.**
Rejected: both let an easier side stand for the harder one.

## Consequences

The goal page, the Goals page and the home band draw progress from the progress field's latest reading, and a goal with no such field draws its milestones, as before.
The check-in route still has no change or removal; the reading routes have a delete and no change.
Migration 0015 copies each Measure into a one-field tracker that drives progress and each check-in number into a reading on that check-in's local date, keeps the check-in numbers of a goal whose Measure was cleared in a tracker that does not drive progress, then drops the measure columns and `goal_check_ins.value`.
`goal_measure_kind` stays, as the kind of a progress field.
