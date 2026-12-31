# Aeternus

Personal hub application (journaling, structured writing, calendar, AI-assisted learning). Single context for now; split into a `CONTEXT-MAP.md` if modules diverge enough to need separate glossaries.

## Language

**Entry**:
A journal entry: one saved record per (user, date) with a required title, required primary mood, optional specific emotion, and rich-text content. Has no lifecycle beyond existing or not existing - it is written and saved, never drafted or filed in stages.
_Avoid_: Draft, post, note (in the journal-entry sense)

**Save** (entry action):
The single write action a user takes on an entry - create or update, same request shape (`CreateEntryRequest`/`UpdateEntryRequest` in `@nee3/shared-types`). There is no separate draft-saving action distinct from this.
_Avoid_: File, publish, save draft

**Recovery buffer**:
A transient, client-side (same-browser) snapshot of in-progress **Entry** form input, kept so a refresh or an interrupted session doesn't lose unsaved keystrokes. Not itself an **Entry** and not a saved/staged lifecycle state - it holds no meaning until the user takes the **Save** action, at which point it is discarded. Expires after a short window of inactivity.
_Avoid_: Draft, autosave (implies a saved artifact; this is never saved server-side)

**Primary mood**:
One of a fixed set of five broad mood categories (`happy`, `calm`, `sad`, `anxious`, `angry` - `PrimaryMood` in `@nee3/shared-types`), required on every entry. Displayed as a single-select row of colored circular dots.

**Specific emotion**:
An optional finer-grained emotion under a chosen primary mood - either one of a fixed short list per primary mood (`MOOD_TAXONOMY`) or free text typed by the user. Has no visual equivalent in `docs/design/demo.html`, which only models primary mood; its chip-row + custom-text presentation is an Aeternus-specific extension, not a demo mismatch to fix.
_Avoid_: Sub-mood, tag

**Chronological neighbor**:
The **Entry** immediately before or after a given Entry by `date` - the next (later) or previous (earlier) one in the user's overall journal history. Fixed by date alone: unaffected by any list filter (e.g. a calendar range) the user may currently have applied, since a neighbor is a property of the Entry itself, not of a particular view of the journal.
_Avoid_: Adjacent entry (ambiguous about whether filters apply)

## Dream Journal

Terminology grounded in Jungian dream-analysis method. Distinct module from Journal - not an extension of **Entry** above, since a dream's lifecycle (record, then one or more rounds of analysis added over time) doesn't fit Entry's "written and saved, never staged" definition. AI-assisted analysis (suggestive only, never authoritative) is an explicitly separate, later phase - this phase is manual recording and analysis only.

This lifecycle split is deliberate, not incidental: recording happens immediately upon waking, while analysis is a separate act taken up later, if at all.
Jungian practice treats immediate interpretation as premature - a dream needs to be lived with in waking consciousness before it can be productively read.
The module reflects this with two distinct pages rather than one: a Record page (date and narrative only) and a separate Analysis page (where Anchors, attachments, and Analysis passes are added).
Saving on the Record page returns to the dream list, not into analysis - the two acts are never chained together automatically.

Cross-dream Symbol recurrence browsing (a view answering "show every dream where I tagged this Symbol") is deferred to a later phase, referred to as **phase 6b** in planning discussion, so it isn't lost track of.
Symbol autocomplete itself (below) is in scope for this phase - only the browsing view is deferred.

**Dream**:
A dream-journal record: one entry per recorded dream with a required date and a rich-text narrative. No title - unlike **Entry** above, which requires one. Unlike Entry, a user may record more than one Dream on the same date.
_Avoid_: Dream entry (redundant with Entry's journal-specific meaning above), Dream journal (that's the module, not the record)

**Anchor**:
A highlighted range within a Dream's rich-text narrative, marking a specific passage or element (an object, person, or moment). Shared attachment point for Emotional beat, Association, and per-element Analytic analysis - one Anchor may carry more than one attachment, and attachments can be added on separate revisits.
_Avoid_: Highlight, selection

**Emotional beat**:
A freeform, self-classified emotion label a user attaches to an Anchor, marking a strong emotion felt at that point in the dream. Optional; a Dream may have many. Deliberately not drawn from Journal's Primary mood/specific emotion taxonomy above - dream-felt emotion is its own vocabulary, chosen by the user each time rather than picked from a fixed set.
_Avoid_: Mood, tag

**Symbol**:
The name of a recurring dream image, drawn from a controlled-but-growing vocabulary (autocomplete-suggested from names used in prior Dreams, exact match, case-insensitive) so recurrence can be tracked reliably.
Attached to an Anchor.
Naming a Symbol is an interpretive move made downstream of gathering Associations, so a Symbol is not a precondition for recording one.
_Avoid_: Tag, image (ambiguous with a picture)

**Analytic (reductive) analysis**:
Tracing a dream symbol or the dream as a whole backward to its personal-historical cause - repressed material, recent events, personal complexes. Answers "why did this appear." Optionally attached to an Anchor (per-element reduction, as in Freud's and Jung's own practice) or left unanchored (a whole-dream reductive reading) - a user's choice per Analysis pass, not a fixed rule.
_Avoid_: Interpretation (too generic - always specify which kind)

**Synthetic (constructive) analysis**:
Reading a dream forward/teleologically, as compensatory to the dreamer's conscious attitude, in service of individuation. Answers "what is this dream moving me toward." Always whole-dream, never anchored to a single element - unlike Analytic analysis, its defining character is about the dreamer's conscious attitude as a whole.
_Avoid_: Interpretation (too generic - always specify which kind)

**Analysis pass**:
One instance of Analytic or Synthetic analysis added to a Dream. Append-only - revisiting a Dream adds a new pass rather than overwriting a prior one, since a dream's meaning isn't treated as fixed after a single reading.
_Avoid_: Interpretation, reading (too generic - always specify Analytic or Synthetic)

**Association** (amplification):
The dreamer's personal associations to an Anchor, optionally widened with cultural/mythological/archetypal parallels.
Attached to the Anchor directly; naming the Symbol it belongs to is optional, added once the dreamer names a recurring image rather than as a precondition for recording the association.
Distinct from Analytic/Synthetic analysis - associations are raw material gathered per-Anchor, not a conclusion drawn about the dream.
_Avoid_: Interpretation, meaning

**Re-encounter**:
The act of returning to a Dream that has lain untouched since it was recorded, once enough waking time has passed for it to be readable.
A Dream qualifies while it carries no Anchor and no Analysis pass, and stops qualifying as soon as either exists - a Re-encounter invites beginning analysis, never finishing it, since an Analysis pass is append-only and its absence is not incompleteness.
_Avoid_: Unread dream, backlog, pending analysis (each implies a task left undone rather than a dream deliberately left to rest)

## Notes

Terminology grounded in the Zettelkasten method as layered by Sönke Ahrens: source-bound notes written while reading, and the user's own ideas as separate notes that must connect to what is already there. The organizing model was chosen by prototype (branch `prototype/notes-organizing-models`) over a topic-folder hierarchy, a flat tagged card grid, and a faithful Luhmann box. Folgezettel numbering and the keyword register were deliberately not adopted.

The module has three pages: **Topics**, which browses every **Topic**, and **Read** and **Review**, all defined below with the rest of the vocabulary. The decisions behind the terms live in ADRs 0011 to 0017: Answers as append-only history, one notes table with a kind discriminator, a Link as one row per unordered pair, the mandatory Link on a Permanent note, the required Link reason, Review as harvest rather than retention, and plain-text note bodies.

**Source**:
A thing being read or watched - a book, an article, a video, or another kind - that Literature notes are bound to. A first-class record, not free text on a note. Carries Topics. Kind is a label only; it changes no fields. Has no lifecycle: there is no reading status, and the only signal that a Source is active is the recency of its Literature notes, which cannot go stale the way a status left unmaintained does.
_Avoid_: Reference (Structured Writing's future term for a citation), book (too narrow), currently reading / finished (statuses this module deliberately does not have), link for a Source's web address (a **Link** joins two notes)

**Literature note**:
A brief note in the user's own words, bound to one Source and to a Locator within it, written while reading. Has no title - the Locator and the note's opening words identify it. Inherits its Source's Topics. Fully editable after capture: writing it closed-book is a discipline at the moment of capture, not a constraint on the stored text, and a Link points at the note's identity rather than at its wording.
_Avoid_: Highlight (the source's words, not the user's), summary (a Literature note may cover a paragraph or a chapter), excerpt as a name for the note itself - an **Excerpt** is one optional part of a note, below

**Excerpt**:
The author's exact words, optionally kept alongside a **Literature note** and sharing its **Locator**. Stored apart from the note's body so that the source's phrasing and the user's own are never merged: the body is the comprehension test, and the excerpt is there for the cases where the wording itself is the thing worth having. Never required, revealed on demand rather than shown as an empty field, and removed by emptying it.
_Avoid_: Quote (a **Goal**'s own **Quote** is a different thing; ambiguous about who is being quoted), highlight, body

**Locator**:
Where in a Source a Literature note comes from, in two free-text parts: a **section** (a chapter, a heading, a video segment) and a **position** (a page, a timestamp, a Kindle location, a paragraph). At least one of the two is required; either alone is a complete Locator. The same two parts serve every Source kind, so that changing a Source's kind strands nothing and "Kind changes no fields" holds. Rendered as one string wherever a note appears ("Ch. 3 · p. 42", "Intro · 12:30"), with a digits-only position shown as "p. N" and stored as typed.
_Avoid_: Page number (too narrow, and kind-specific), reference, timestamp (one position among several)

**Permanent note**:
An idea of the user's own, bound to no Source. Titled as a claim - a full sentence stating the idea, not a topic label. Cannot exist without at least one **Link**, at any moment and not only at the moment it is written: it cannot be saved without one, its last Link cannot be removed, and no note of either kind can be deleted while it is some Permanent note's only Link, the count taken in either direction. A refusal names the Permanent notes that would have been left unlinked. An idea enters the box only by connecting to something already in it, so an unlinked Permanent note is not a state the app can be in. May be written at any time, though the app invites it when re-reading Literature notes rather than while reading a Source.
_Avoid_: Idea (too generic), zettel (implies Folgezettel numbering, which is not used), evergreen note, orphan (there is no unlinked state to name)

**Link**:
A connection between two notes of any kind - Literature or Permanent - carrying one line of the user's own words saying why they belong together. Directed: the note that makes the Link is its **origin**, the other its **target**. The reason is required at link time and is the smallest unit of the user's thinking in the module - a reason that cannot be written is the signal the Link is not real; when the target end later links back, it adds its own reason to the Link already there rather than making a second one. There is at most one Link per unordered pair. A Link is a structured relation attached to a note, never a mark inside the note's text. The web of Links is the structure of the box; there is no other hierarchy among notes.
_Avoid_: Backlink (a view of Links, not a separate thing), reference, wiki link / mention (both imply a mark in the body text)

**Read**:
The reading side of the module, and the name of its page. A catalog of **Source** cards filterable by **Topic**, and, with a Source open, the reading page itself: capture on one side, that Source's Literature notes in creation order on the other. Everything written while a Source is in front of the user happens here - Literature notes, the Links between them, and the Permanent note written when a reason outgrows one line.
_Avoid_: Library, shelf, reading list (each implies a queue of things to read rather than a place to write)

**Review**:
The act of returning to a **Literature note** to ask what, if anything, of the user's own is in it, and the name of the page where that happens - one note at a time, with the three **Answers** and a panel for finding Link targets. Harvest, not retention: a note comes back because the user has changed since they wrote it and may now have something to say that they did not have then, never because they are at risk of forgetting what they read. Retention is the later AI quiz's concern, not this module's.
_Avoid_: Revision, study, drill (each implies recall is being tested)

**Answer**:
What Review asks of one **Literature note**, exactly one of three: nothing of the user's own is here, a **Link** was made from it, or a **Permanent note** was written from it. Recorded on completion rather than on intent - abandoning a Permanent note composer leaves the note unanswered - and append-only, so a note carries a history of Answers rather than a current state. Leaving Review part-way through a note is not an Answer.
_Avoid_: Grade, rating, score, response (each implies the user is rating themselves or the note)

**Due**:
Said of a **Literature note** that has never received an **Answer**. Every Literature note is due from creation. Due-ness carries no deadline and no notion of lateness: a note that has been due for a month is due in exactly the same sense as one due since this morning, and nothing accrues in the meantime. Answering a note does not remove it from Review for good - it drops behind the due ones and remains available.
_Avoid_: Overdue, pending, backlog, unprocessed (each implies a debt that grows)

**Open question**:
A **Literature note** flagged while reading as something the user was unsure of and left unanswered. Orthogonal to the **Answer**: no Answer resolves it, since an open question is usually settled by later reading rather than by Review, and the user clears the flag explicitly. It stays listed on its **Source** until cleared.
_Avoid_: Todo, unresolved note

**Topic**:
A tag carried by a Source or a Permanent note, optional on both. Literature notes inherit their Source's Topics. A Permanent note written from a Literature note starts with that note's Topics as its own, which the user may change before filing; afterwards they are independent of the Source. A cross-cutting label, never a container: a Source may carry many Topics, and filtering by a Topic collects every note that carries or inherits it. One vocabulary per user, unique on the lowercased name and created by typing a new one. A Topic can be renamed across every carrier at once, and renaming it to a name that already exists is how two Topics are merged - there is no separate merge. Deleting one detaches it from every carrier and touches no note. A Topic nobody carries any more stays in the vocabulary with a count of zero until it is deleted, since the word was chosen deliberately and removing it silently would lose that choice.
_Avoid_: Folder, category, subject

The **Topic view** - the page a Topic tag leads to - collects the Permanent notes carrying the Topic, most-linked first, and then the Sources carrying it. It does not list inherited Literature notes individually; those stay reachable through their Source. This is the browsing view only: filtering a list by a Topic still collects every note that carries or inherits it, as above.

## Goals

General personal goals - "run a marathon next year" - kept so the user stays conscious of the direction they are heading, which means being brought back to them, tracking progress and, with luck, being motivated by it. Goals is its own module and reads no other module's data. It is the one module that shows numbers on a widget and a countdown, and nothing in it shows lateness or a streak. The decisions behind that live in ADR 0019, which records the exception to ADR 0010 and what it keeps from ADR 0016, and ADR 0020, which replaces the Measure with **Trackers**; **Check-ins** are append-only history as Review **Answers** are (ADR 0011).

**Goal**:
An outcome the user wants to reach, titled as what they will reach ("Run a marathon"), not as the work of getting there. Carries a **Why**, a **Year** or Someday, an optional **Target date**, **Milestones**, any number of **Trackers**, **Files** and **Links**, an optional **Quote**, and its **Check-ins**. Active until it ends as **Achieved** or **Let go**.
_Avoid_: Task, todo, habit (a Goal is an outcome, not something repeated)

**Why**:
One or two sentences on why the Goal matters to the user, in their words. Shown wherever the Goal is shown, because a goal that fits the user's own values draws more sustained effort than one they merely hold.

**Year**:
The calendar year a Goal belongs to, which is how the Goals page groups them. A Goal with no year is **Someday**: wanted, but not yet placed in a year, and never counted down.
_Avoid_: Deadline, due year

**Target date**:
An optional day the Goal aims at, with an optional name for it ("Race day"). It exists to be counted down to, so the Goal reads "196 days to race day". Passing it is not an event: nothing turns red, and the Goal stays active until the user ends it.
_Avoid_: Due date, deadline, overdue

**Milestone**:
A step on the way to a Goal, titled by the user, optionally dated, ticked off when reached. Ticking records when; unticking clears it. Milestones are ordered as the user added them.
_Avoid_: Subtask, checklist item

**Tracker**:
A card of **Fields** attached to one Goal, on which the user takes **Readings** ("Hip rotation": internal rotation and external rotation, each a left and right pair). A Tracker belongs to one Goal and ends with it, and removing one deletes all its Readings (its names, units and the progress Field's start, target and kind can be edited; its Field kinds and list of Fields cannot); a Goal may have several, shown in a Trackers section after Progress. A Tracker's Fields come in four kinds, shared with the workout module: a **number** with a unit, a left and right **pair** (one value per side, one unit), a **count**, and a **duration**.
_Avoid_: Measure (the single number this replaced), metric, widget

**Field**:
One thing a Tracker takes a value of, with a name and a kind. At most one Field per Goal **drives progress**, with a start, a target and a kind - a **latest** reading ("longest run, 16 of 42 km") or a running **total** ("books read, 3 of 24"). A pair that drives progress is read against the side farther from the target, so both sides must arrive. Never required: a Goal made only of Milestones is complete as it stands.

**File**:
A photo or a PDF kept on one Goal, with a title and an optional date ("Hip assessment, Dec 1"). Its bytes live in the Aeternus database, in a table of their own, and are served only to the signed-in owner. A photo is shrunk in the browser to about 2,000 pixels on its long side and stored as JPEG; a PDF is stored as uploaded; each is at most 20 MB. A File is deleted, never edited, and goes with its Goal. Shown with Links in a Files and links section after Milestones.
_Avoid_: Attachment, upload, document

**Link**:
A web address kept on one Goal, with a title and an optional date, opened from the Goal's page. Only http and https addresses are kept. Deleted, never edited, and goes with its Goal. Not a **Link** in Notes (a Permanent note's connection to another note): in Goals, a Link points outside Aeternus.
_Avoid_: Bookmark, URL

**Reading**:
A date and a value for some of a Tracker's Fields, added on the Goal's page or saved by a Check-in, and listed newest first. Never edited: a mistaken one is deleted (ADR 0020). The Goal's current number is the progress Field's latest Reading, or its start before any exists. A workout's sets, sessions and routines are never Readings.
_Avoid_: Metric, KPI, score

**Progress label**:
How a Goal's progress is worded, and it follows the smaller part: before halfway it reads what is done ("16 of 42 km", "1 of 3 milestones"), and past halfway it reads what is left ("8 km to go", "1 milestone to go"). It never states a pace. Beside the label, progress is drawn as a row of pills: one per milestone, one per whole unit of a small whole-number progress Field (three books are three pills), and ten equal parts otherwise.
_Avoid_: On track, behind, ahead

**Quote**:
An optional line of words the user keeps on the Goal to remind themselves why it matters, for the days they need it ("You do not have to be fast. You have to keep showing up.").
_Avoid_: Excerpt (that is the author's words on a Literature note)

**Check-in**:
One saved look at a Goal: a line of the user's own words, the progress Field's value if the Goal has one (saved as a **Reading** on that day), and optionally a **Direction**, on a day the user names. Append-only - a later Check-in never corrects an earlier one, because the earlier one was not wrong - so a Goal carries a history, not a current state. A Check-in needs at least one of the three; it keeps its words and its Direction and no number of its own. A Goal that has ended takes no more.
_Avoid_: Update, log entry, review (Review is the Notes module's)

**Direction**:
The user's own mark on a Check-in of which way the stretch moved them: **closer**, **held** or **drifted**. Self-reported and never computed, and "drifted" is a fact about a week, not a grade; nothing is derived from it.
_Avoid_: Rating, score, on track, off track

**Open for check-in**:
Said of an active Goal with no Check-in since the most recent Sunday on or before the day asked about. The count of them is the one number on the Goals rail link; it resets each Sunday and cannot exceed the number of active Goals, so a missed week never piles up.
_Avoid_: Overdue, missed, due (Due is the Notes module's)

**On home**:
Pinned to the home page, up to three active Goals, in an order the user sets. Ending a Goal takes it off home.

**Year start**:
The window from Dec 26 to Jan 10 in which home offers to set the year's Goals, for the year being started. It is an offer, never a deadline: nothing records whether it was taken.
_Avoid_: Resolution, deadline

**Achieved**:
A Goal that ended because the user reached it, closed with a note in their words.

**Let go**:
A Goal that ended because the user chose to stop pursuing it, closed with a note. Not a failure state and not a lesser Achieved: the note says why, and the Goal stays on the Goals page as a decision made.
_Avoid_: Abandoned, failed, dropped, cancelled

## Workouts

Lifting logged on a phone in the gym, in the manner of StrongLifts 5x5. Workouts covers the plan (what the user lifts and in what order) and logging a workout against it. Workouts reads no other module's data. An Exercise's kind is made from the **Tracker** field kinds (ADR 0020), so the building blocks are shared, but a set or a plan is never a Tracker reading: nothing here is written to a Goal.

**Exercise**:
One lift or hold in the user's library, kept once however many Routines use it. Has a name and a **kind** - weight and reps, reps only, or a hold - a number of sets (or left and right sets), a **range** of reps or seconds, a weight in lb (null is asked the first time it is done), an **each** flag for dumbbells (the weight is per hand), a note, whether it **goes up on its own**, and the **Muscles** it works (main and helping, null until set; a starter list of common lifts fills in by name). A weight is a number in lb, reps a count, a hold a duration, and one side at a time a pair.
_Avoid_: Movement, lift (a hold is not a lift), template

**One side at a time**:
Said of an Exercise done on the left and then the right, each with its own set count; the right may have more ("one extra set on the right"). It is the pair field kind.

**Range**:
The reps, or the seconds of a hold, an Exercise aims for: "5", or "8-10". The top of the range is what a set must reach for a weight to go up.
_Avoid_: Target, goal (Goal is its own module)

**Goes up on its own**:
Said of an Exercise whose weight is raised by the app once every set of a finished workout reached the top of its range. Every other Exercise keeps its weight until the user changes it. The rule is on **Finish**.
_Avoid_: Progressive overload, auto-progression

**Routine**:
An ordered list of **Slots** the user does in one workout ("Back and chest"). Routines take turns in an order the user sets and have no weekday, because a session may be skipped or moved.
_Avoid_: Workout (that is one performed session), day, program, split

**Slot**:
A place in a Routine, holding one Exercise. A slot never takes turns among several: to do another lift on the day, the user changes it during the workout.

**Plan**:
Every Exercise and Routine the user has. Edited on the plan page, which adds, removes, renames and orders Routines and Slots, and adds Exercises. Replace changes the Exercise a Slot holds in place and keeps the replaced one in the library. An Exercise's own page edits its sets, range, weight, note and whether it goes up on its own, says where it is used, shows a Progress card once the Exercise has a finished Workout, and shows a Muscles card with the body figure, where Change muscles edits the Exercise's Main and Helping muscles. The plan page shows a Muscles card for the whole Plan or one Routine. A **plan file** (JSON, a list of Routines whose Slots each hold an Exercise) can be loaded once into an empty Plan; it is read in the browser and kept nowhere. The **Starter plan** is the plan every new account starts with (`starterPlan.ts`: Back and chest, Shoulders and triceps, Legs, every weight blank): it is written in when the account is made. Existing accounts are not given it; Load a plan file stays.

**Workout**:
One performed session of a Routine, started with Start and ended with Finish. Left open, it shows Resume on the Workouts page and the home card. It is not a Routine (the plan) and never a Tracker reading.
_Avoid_: Session, day

**Set**:
One line of a Workout: reps (seconds for a hold) of one Exercise, logged by a tap at the top of the Range, each further tap taking a rep off. A set also keeps the weight it was done at. The pencil on an Exercise's card turns taps into opening sets until Done; a set's sheet takes reps from 1 to 999 (above the top included), the weight for that set only on a weight and reps lift, and Clear set. A set done at a weight other than the plan's shows it under its circle. A one-side Exercise has a left and a right half per set, and the right's extra sets are right only. A set below its Range reads "fewer reps", never failed or missed (ADR 0019).
_Avoid_: Failed set, miss

**Today's weight**:
The weight a weight and reps lift is done at in this Workout, set from the weight button on its card; the plan's weight until then. It applies to the sets logged after it, and logged sets keep theirs. The plan is unchanged until Finish, which takes the lift's last set in set order as today's weight.

**Rest**:
The count shown after a logged set. It counts up from the set's saved time with no end, turns green at 3:00 for every Exercise, and ends with the next set or its X. It makes no sound, vibration or notification, so it survives a locked phone: the count is always now minus the saved time. After a one-side set it starts once both halves are logged.

**Swap**:
Using another Exercise from the library in place of one in a Workout, for today only. The plan page's Replace is the lasting change to a Slot.

**Add (to a Workout)**:
Putting an Exercise from the library on a Workout in progress, for today only, from the Add exercise button after the last card. The card joins at the bottom; the Routine and plan never change. The picker leaves out the Exercises already on today's cards, and Remove from today takes the card back until its first set is logged. The plan page's Add exercise is the lasting change.

**Outbox**:
The phone's localStorage queue of sets not yet saved. Each set carries an id the phone makes and the server keeps one row per id, so a resend is harmless; the queue is sent on open, when the phone is online and when the app comes back on screen.

**Finish**:
Ends a Workout after a summary of each Exercise's sets and next weight. A lift that goes up on its own gains 5 lb only when every set reached the top of its Range; one set below the top, or left empty, keeps the weight, and the third such Workout in a row takes 10% off, rounded to 5 lb. A lift done at a weight other than the plan's runs that rule on today's weight, saves it as the Exercise's weight, restarts its count of short Workouts at 0, and the summary reads "Today 185 lb, plan 200 lb". Any other lift that reached the top says "Every set reached the top: add load next time" and asks for the new weight. An Exercise with no set logged is not part of the Workout and is left alone.

**Muscle**:
One of 21 named regions of the body the figure draws: traps, chest, front shoulders, side shoulders, rear shoulders, biceps, triceps, forearms, upper back, lats, abs, obliques, lower back, hip flexors, glutes, abductors (outer hip), adductors (inner thigh), quads, hamstrings, calves and shins (tibialis). A Muscle is a fixed list in shared-types, not a row; an Exercise points at them (ADR 0021). Ten of them are split into Parts.
_Avoid_: Body part, muscle group

**Part**:
A named section of a Muscle, such as a head of the triceps: upper, middle and lower chest, the long and short head of the biceps, the long, lateral and medial heads of the triceps, upper, middle and lower traps, gluteus maximus and medius, rectus femoris and the outer and inner quad, gastrocnemius and soleus, the outer and inner hamstring, forearm flexors and extensors, and upper and lower abs. A Muscle saved whole means all of its Parts; a Part saved alone means that Part only. An Exercise never lists a Part beside its own Muscle (ADR 0022).
_Avoid_: Head, section, region

**Main muscle**:
A Muscle or Part an Exercise works hardest, drawn in red on the figure. A Routine or the whole plan shows a Muscle or Part as main when any Exercise in it has it main.

**Helping muscle**:
A Muscle or Part an Exercise works but does not lead with, drawn in light red. A Muscle or Part in no Exercise of the Routine or plan is **not worked**. One Muscle or Part is never main and helping on the same Exercise, though an Exercise can have one Part of a Muscle main and another helping.

**Past workouts**:
The page of finished Workouts, newest first, one card each headed by its Routine's name and the date the Workout began, so one left open and finished later keeps the day it was done. Each line is an Exercise with the weight it was done at ("70 lb each" for dumbbells, "bodyweight" for a reps-only line) and the reps of each set done, such as "Bench press, 200 lb, 5 5 5 5 5"; one done at more than one weight groups its sets by weight, such as "200 lb 5 5 3, 185 lb 5 5"; a one-side Exercise shows L and R. An Exercise's own page lists its weight by date, with each weight of a day. Progress only (ADR 0019): no streaks, missed days or lateness.
