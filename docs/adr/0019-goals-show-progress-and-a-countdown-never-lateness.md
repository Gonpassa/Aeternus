# Goals show progress and a countdown, never lateness

Goals exist to keep the user conscious of the direction they are heading, which means bringing a goal back to their attention and showing how far along it is.
ADR 0010 says dashboard widgets carry no numbers and expects later modules to inherit that.
Goals is the one module where we decided to depart from it, and this record says exactly how far, so the departure is not read as the start of a trend.

## The exception to ADR 0010

A goal shows two numbers that ADR 0010 would forbid on a widget: its progress ("16 of 42 km", "2 of 5 milestones") and a countdown to its target date ("196 days to race day").
The reason is that this module's whole purpose is tracking progress toward something the user chose, which a journal or a dream recall is not.
ADR 0010 rejected counts for dreams because dream recall is not a discipline the user can will, so a low count reports on their sleep rather than their effort.
A goal's progress is the opposite case: it is the user's own measure, set by them, of something they are deliberately working toward.

The exception is for progress and the countdown, and nothing else.
No count of check-ins, days since the last one, or goals completed this year appears on any surface.
Another module reading "Goals has numbers on its widget" is not licence for its own; ADR 0010's stance still holds everywhere else.

## What this keeps from ADR 0016

Nothing in Goals shows lateness, and no state accrues with time.
There is no "overdue", no "behind", no "on pace", and no verdict comparing progress with the target date: the countdown says how many days are left and stops there, and passing a target date turns nothing red and ends nothing.
There is no streak, and no run of consecutive check-ins is counted or shown.
The Sunday check-in count on the Goals link is the one number in the module that depends on time, and it resets each Sunday, so a goal not checked in on for a month is open in exactly the sense a goal not checked in on since Sunday is, and nothing piles up.
It is a count of goals open this week, so it can never exceed the number of active goals.

The module also keeps ADR 0016's reading of "nothing here" as a complete outcome.
A goal that ends is **Achieved** or **Let go**, each with a note, and Let go is a decision rather than a failure state: the vocabulary avoids abandoned, failed and dropped.

## Check-ins are append-only history

A check-in is a fact about a week and is never edited or deleted, as a Review Answer is under ADR 0011.
The goal's current number is a read over its check-ins - the latest one that carried a number - rather than a column that is overwritten, so a later reading never destroys an earlier one and any chart or summary can be computed afterwards from rows already being collected.
The routes expose no change or removal for a check-in.

## Why a countdown and not a pace verdict

A countdown tells the user how much time is left without telling them how they are doing, which is the line between information and judgement.
A pace verdict ("on pace", "behind") would be a lateness state under another name and would reverse ADR 0016 for this module.
Research on streaks (a broken streak lowers later engagement) is the reason there is no streak either.

## Status

Accepted.

## Considered options

**A habit streak as progress.**
Rejected: it fits repeated habits rather than outcomes, and a broken streak is the failure mode ADR 0010 and ADR 0016 both name.

**A pace verdict against the target date.**
Rejected: it reverses ADR 0016, and a message that the user is behind lowers the effort it is meant to raise.

**Year only, with no countdown.**
Rejected: time stays vague and the goal has nothing to watch.

**A stored current value on the goal.**
Rejected: it is a second answer to what the check-ins already say, and overwriting it discards the history ADR 0011 keeps.

## Consequences

The goal page, the Goals page and the home band may show progress and the countdown.
A future change that adds a pace, a streak, a lateness word or a check-in count anywhere needs a new ADR that reverses this one, not a quiet addition.
