# The body figure is copied, and muscles are saved on the exercise

Workouts draws a man from the front and the back with each muscle shaded by how hard an exercise (or a whole routine) works it.
This record says where the drawing comes from and where the muscles live.

## The drawing is copied from MuscleMap

We compared four open drawings: MuscleMap (MIT), react-muscle-highlighter (MIT, 15 muscles with the shoulders in one piece), body-muscles (Apache-2.0, a blocky look) and react-body-highlighter (MIT, 17 coarse polygons, last released in 2022).
MuscleMap draws the muscles this app needs, including three shoulder heads, lats, abductors and adductors, but not hip flexors.
Its package is one maintainer's young project, so Aeternus copies the male front and back paths from `@musclemap/assets` 1.1.0 instead of depending on it, and keeps its MIT licence text in the header of `bodyPaths.ts`.
Each outline is simplified to within 0.8 drawing units and rounded to whole numbers, which brings the two views to about 24 KB with no visible change at the sizes used, and the paths are keyed by this app's own muscle ids.
The two hip flexor paths on the front view are drawn here.
The figure is a component of ours (`BodyFigure`), not a wrapper, so hover, a pinned label on touch and the shading are ours to change.

## Muscles are saved on the exercise

Each Exercise carries nullable `muscles_main` and `muscles_helping` text arrays, and the API returns `muscles: { main, helps }` or null.
The exercise PATCH accepts them and refuses an unknown id, an id listed twice and an id in both lists; null resets them.
A null means "not set": the client then reads a starter list of about 40 lifts by name (lowercased, trimmed, spaces folded, punctuation dropped), so no exercise needs a backfill and migration 0020 changes no rows.
The 20 muscle ids and their display names are a constant in shared-types, since the figure, the lists and the API validation all read them.

## Shades

Two shades: main work in red and helping work in light red.
Across a full plan most muscles are main and the rest help, so one red would leave the plan's figure fully red and say nothing.
