# Design system v2 evolves the paper system instead of loosening its rules

Aeternus's v1 design system, written in `docs/design/design-system.md`, treated the app as one physical object: a bound notebook for the journal and a card catalog for notes.
That held while the app was a journal.
In the Notes module it became the constraint the person using it kept running into: five rules made it feel rigid — square 4px corners, uppercase IBM Plex Mono on every button and label, no icons (so a filed note stacked up to six full-line text actions), the section typed into a die-cut tab, and beige cards on a beige page with shadows forbidden.
They were asked whether to loosen those rules one at a time, evolve the system into a v2, or start a new identity, and chose to evolve.

We replace the paper metaphor with a warm modern look and keep the parts of v1 that carried the identity.
The look was chosen as a set of settings on a preview of the reading page and is the build's source: 16px corners, a warm white canvas, white cards with one soft shadow, Inter for controls and labels in sentence case, Fraunces for titles, Inter for the text of a note, a locator chip as the note's marker, a light sidebar, and icons on actions.

## What survives

- The palette's three accents — ink-blue, moss and rust — and the mood taxonomy, unchanged.
- Fraunces for headings and Newsreader for prose read start to end.
- Exactly six type rungs. The button and label rungs change face and case (Inter, sentence case); the count stays six, and "no seventh size" stays the rule.
- ADR 0002 (Chakra is imported only inside `src/atoms/`) and ADR 0009 (Select is a closed atom). The new atoms follow both.
- Everything in the #104 polish pass that is about behavior rather than look.

## What goes

- `IndexCard` and `DieCutTab`. `NoteCard` replaces them with the same two slots (a marker and a position, each a node) so a card can still be written on, and `Chip` is the marker. The die-cut tab and the catalog-number corner are gone.
- Uppercase mono controls, the single 4px radius, the ban on card shadows, and the icon-free sidebar rule.
- The dark ink-blue rail. The sidebar is light, with an icon per link and a count pill on Review.

## Consequences

Color is named by role — `canvas`, `surface`, `subtle`, `line`, `ink`, `muted` — rather than by material, so a dark palette can later be a second set of values for the same names. This change builds no dark mode.
`paper`, `paperCard` and `inkSoft` remain as aliases to `canvas`, `subtle` and `muted`, because Notes, Journal, Dreams and the dashboard still read them; the module passes move those call sites and then delete the aliases.
Radii are three roles (controls 10px, cards 16px, pills), and Chakra's `md`/`lg`/`xl` resolve to them. There is one card shadow and one floating shadow.
The foundation lands first and changes atoms and the sidebar only. Module layouts are the module passes' work, including the labeled Section and Page fields on a new note, which reverses the part of Variant B chosen on #73 that put them in the tab and the corner. The composer stays beside the stream as #73 settled.
Inter loads from the same Google Fonts link as the other faces.

## Status

Accepted.
