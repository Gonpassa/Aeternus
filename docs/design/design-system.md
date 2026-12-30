# Aeternus Design System (v2)

## Overview

Aeternus is a private journal and a research commonplace book, and v2 lets it look like a modern app that happens to care about writing.
Version 1 dressed both as one physical object — a bound notebook and a card catalog — and the dress had become a constraint: square beige cards on a beige page, uppercase mono on every control, no icons, and a die-cut tab that made a note's section a piece of furniture rather than a field.
v2 keeps what carried the identity (the palette's three accents and the serif that reads like a book) and drops the paper literalism.
The move and its reasons are recorded in `docs/adr/0018-design-system-v2-evolves-the-paper-system.md`.

The look is **warm modern**: a warm white page, white cards with 16px corners and one soft shadow, Inter for every control and label in sentence case, icons on actions, and locator chips where v1 had the die-cut tab.
Fraunces still sets titles and Newsreader still sets prose that is read start to end.
Ink-blue, moss and rust stay as the accents; rust remains a spice.

**Key Characteristics:**

- Exactly six type rungs, unchanged in name and in number — `{typography.pageTitle}` down to `{typography.label}`. The button and label rungs changed face and case, not count.
- Font family still signals role: Fraunces for headings, Newsreader for reading, Inter for controls, labels and the text of a note, IBM Plex Mono for code-like data only (it is no longer the voice of every label).
- Warm white canvas `{colors.canvas}`; white `{colors.surface}` for anything that is a card, field or floating panel; a `{colors.subtle}` tint for hover, tracks and quiet chips.
- Three radii by role — controls, cards, pills — instead of one 4px radius.
- One card shadow and one floating shadow. Nothing else casts a shadow.
- Colors are named by role (canvas, surface, subtle, line, ink, muted) so a dark palette can later replace their values without touching a call site. There is no dark mode yet.

## Colors

### Semantic tokens

| Token              | Value     | Use                                                              |
| ------------------ | --------- | ---------------------------------------------------------------- |
| `{colors.canvas}`  | `#FAF7F2` | App background and the sidebar.                                  |
| `{colors.surface}` | `#FFFFFF` | Cards, inputs, selects, dialogs, popovers, the active tab pill.  |
| `{colors.subtle}`  | `#F3EEE6` | Hover fills, the Tabs track, neutral chips, pill counts at rest. |
| `{colors.line}`    | `#E6DFD2` | Hairlines, card and input borders, the sidebar's right edge.     |
| `{colors.ink}`     | `#1C1A17` | Primary text.                                                    |
| `{colors.muted}`   | `#645E55` | Secondary text, placeholders, captions, rail labels.             |

Contrast: `ink` on `canvas` is 16.3:1; `muted` is 6.0:1 on `canvas`, 6.4:1 on `surface` and 5.5:1 on `subtle`.

### Accents

- **Ink Blue** (`{colors.inkBlue}` — `#2C3E52`): primary buttons, the active sidebar item, page-level emphasis, the focus ring.
- **Moss** (`{colors.moss}` — `#55684A`): a second chip category, links, success.
- **Rust** (`{colors.rust}` — `#A8532F`): the default locator chip, the mood mark, error and destructive state. A spice, not a base.

### Body figure

The Workouts figure shades each muscle by how hard it works, with a line colour that draws its edge. Rust stays for errors and is not used here.

| Token          | Fill      | Line      | Meaning          |
| -------------- | --------- | --------- | ---------------- |
| `muscle.main`  | `#C4473A` | `#A63A2F` | main work        |
| `muscle.helps` | `#EDB9AF` | `#D79A8F` | helping work     |
| `muscle.rest`  | `#E6DFD2` | `#CEC4B4` | not worked       |
| `muscle.skin`  | `#F4F0EA` | `#D8CFC1` | the body outline |

The muscle or part under the pointer, or on a focused chip, darkens 20% (a chip's whole Muscle darkens all its parts) with no outline, and an ink label with an arrow names it. Colour never carries the state alone: each view has an `aria-label` naming its lit muscles, and the chips beside it are labelled rows.

### Mood taxonomy

Unchanged from v1: happy moss, calm `#C9743A`, sad ink-blue, anxious `#5C4A72`, angry `#7A2E1E`, steady `#B8860B`.
Mood marks carry a text label on hover and focus, so they never rely on color alone.

## Typography

### Font Family

1. **Fraunces** (500/600) — headings, at generous size.
2. **Newsreader** (400/500, italic) — journal entries and dream narratives: anything read as prose.
3. **Inter** (400/500/600) — buttons, labels, inputs, the sidebar, and the text of a note. Loaded from the same Google Fonts link as the others.
4. **IBM Plex Mono** (400/500) — verbatim and code-like data (a URL, a position), not labels.

### Hierarchy

There are exactly six rungs. A new size is never added for a single call site; fit the call site onto the nearest rung.

| Token                         | Size             | Weight | Line Height | Face       | Use                                                                      |
| ----------------------------- | ---------------- | ------ | ----------- | ---------- | ------------------------------------------------------------------------ |
| `{typography.pageTitle}`      | 36px (2.25rem)   | 600    | 1.15        | Fraunces   | The single h1 on a page.                                                 |
| `{typography.sectionHeading}` | 24px (1.5rem)    | 600    | 1.25        | Fraunces   | An h2 introducing a region of a page; the wordmark.                      |
| `{typography.cardTitle}`      | 18px (1.125rem)  | 500    | 1.3         | Fraunces   | The heading inside a card or dialog.                                     |
| `{typography.body}`           | 17px (1.0625rem) | 400    | 1.6         | Newsreader | Long-form reading. A note's own text uses this rung in Inter.            |
| `{typography.button}`         | 14px (0.875rem)  | 500    | 1           | Inter      | Every button label, at every button height. Sentence case.               |
| `{typography.label}`          | 13px (0.8125rem) | 500    | 1.2         | Inter      | Form labels, chips, dates, nav labels, the account block. Sentence case. |

### Principles

- **Six rungs, no exceptions.** A raw `fontSize` is a bug waiting to happen.
- **Button labels do not scale with button height.** Height is padding.
- **Sentence case everywhere.** Uppercase and letter-spacing are gone from both small rungs; do not reintroduce them with a style prop.
- **Reading is serif, acting is sans.** Prose a person reads start to end is Newsreader; anything that is a control, a label or a note's text is Inter.

## Layout

A light sidebar beside the content:

```
┌─────────────┬────────────────────────────────────┐
│ Aeternus    │  MODE CONTENT                      │
│             │                                    │
│ ▢ Journal   │  white cards on the warm canvas,   │
│ ☾ Dreams    │  one card shadow, 16px corners     │
│ Notes       │                                    │
│  ◇ Topics   │                                    │
│  ▤ Read     │                                    │
│  ⟳ Review 3 │                                    │
└─────────────┴────────────────────────────────────┘
```

The sidebar is `{colors.canvas}` with a `{colors.line}` right edge, 15rem wide, one lucide icon per link, the active link tinted ink-blue, and a count pill on Review.
Content caps at a comfortable reading width (`42rem`) for the journal page; card grids may run wider.

### Responsive strategy

Below `md` (768px) the sidebar collapses to a sticky top bar with the wordmark and a menu toggle that opens the same content in a right-side `Drawer`.
At and above `md` it is a full vertical sidebar.

## Elevation & Depth

| Level              | Treatment                                         | Use                                                             |
| ------------------ | ------------------------------------------------- | --------------------------------------------------------------- |
| Level 0 — Flat     | No shadow.                                        | Canvas, inputs, the sidebar.                                    |
| Level 1 — Card     | `shadows.card` over a 1px `{colors.line}` border. | Cards, the journal entry page, note cards, the active tab pill. |
| Level 2 — Floating | `shadows.floating`.                               | Dialogs, drawers, select menus, popovers, suggestion lists.     |

Cards do not lift or change shadow on hover; a hover state is a `{colors.subtle}` fill or a border change.

## Shapes

| Token                | Value  | Use                                                                |
| -------------------- | ------ | ------------------------------------------------------------------ |
| `{rounded.controls}` | 10px   | Buttons, inputs, selects, sidebar links, tooltips, menu items.     |
| `{rounded.cards}`    | 16px   | Cards, note cards, dialogs, popovers, select menus.                |
| `{rounded.pills}`    | 9999px | Chips, count pills, the Tabs track and its active pill, mood dots. |

Chakra's own `md` resolves to controls and `lg`/`xl` to cards, so a primitive that asks for its default radius follows the system.
`sm` is 6px for small inline marks.

## Components

### Buttons

- **Primary**: `{colors.inkBlue}` fill, white text, `{rounded.controls}`.
- **Destructive**: `{colors.rust}` fill, white text.
- **Outline**: white fill, 1px `{colors.line}` border, `{colors.ink}` text; fills `{colors.subtle}` on hover.
- **Ghost**: no chrome, `{colors.muted}` text; fills `{colors.subtle}` on hover. Use it for low-emphasis actions, with an icon where one helps.
- **Link**: `{colors.moss}` text, underline on hover.
- Heights 28/36/40/48px for `xs`/`sm`/`default`/`lg`; one `{typography.button}` label at all of them.
- `IconButton` shares the variants and is square at the same heights. Prefer an icon with a visible label; an icon alone needs an `aria-label` and a tooltip.

### Inputs & Selects

- White fill, 1px `{colors.line}` border, `{rounded.controls}`, Inter text.
- Focus: `{colors.inkBlue}` border and a soft 3px ink-blue halo. Invalid: rust border.
- Labels are `{typography.label}`, sit above the field, and are never the placeholder alone.
- Select carries a chevron; its menu is a floating, card-radius panel and a highlighted item fills `{colors.subtle}`.
- The `title` input variant stays a single hairline under a Fraunces title; the journal entry page has no other ruled lines.

### Card

White `{colors.surface}`, 1px `{colors.line}` border, `{rounded.cards}`, `shadows.card`. Padding 16px (`md`) or 12px (`sm`).

### Note card

The unit for a note, replacing v1's index card.

- A card with a header row: a **locator chip** at the start (the section or source kind, in rust by default or moss/ink-blue as a second category) and the position, quietly, at the far end.
- The note's text is `{typography.body}` in Inter — the snapshot chose sans for notes so a note reads as something written down, not typeset.
- The chip and the position each take a node, so a capture form can put a field in either place; a rendered position is hidden from assistive tech because the card already says it in words.
- There is no die-cut tab and no catalog-number corner.

### Chip

A tinted pill in `{typography.label}`: rust, moss or ink-blue at a 10% tint with the accent as text, no border. Topics are rust chips; a note's section is a rust chip (moss or ink-blue as a second category). A neutral chip (`{colors.subtle}` fill, muted text) is the quiet variant for a label that is not a category.

A **ChipButton** is the pressable variant: a suggestion taken up in one tap, such as a section already used on a Source.

### Menu and SubCard

A **Menu** holds the actions a card offers rarely (Edit and Delete behind an ellipsis icon button): a floating panel with `shadows.floating`, `{rounded.cards}` corners, and a rust label on the destructive item. A **SubCard** is a card inside a card: `{colors.subtle}` fill, `{rounded.controls}` corners, no shadow. It holds what belongs to its parent, such as a Link built from a note or the author's words.

### Filed note actions

A filed note's actions are a row of ghost icon buttons at the foot of the card (the author's words, link to another note, write a Permanent note) with a menu at the far end. Each icon button keeps its full accessible name and a tooltip. An open question is a rust chip with an icon and the words, never colour alone.

### Tabs

A segmented control: a `{colors.subtle}` pill track, the active tab a white pill with `shadows.card`. Same roving-tabindex keyboard behavior as before.

### Mood Mark

A small filled dot instead of an emoji, with a text label on hover and focus.

### Navigation

- **Sidebar**: light, `{typography.button}` item labels, `{typography.label}` for the group label and account block, lucide icons at 18px beside every link.
- **Active**: ink-blue text on a 10% ink-blue tint. **Hover**: `{colors.subtle}`.
- **Count pill**: a pill after the label with the count and its unit (`3 due`), `{colors.subtle}` at rest and solid ink-blue on the active link. The link's accessible name states it whole (`Review · 3 due`). A count of zero is shown as zero, not hidden.
- Below `md` the toggle is `Menu`/`X` from `lucide-react`.

## Do's and Don'ts

### Do

- Use one of the six `{typography}` tokens for every piece of text.
- Name colors by role: canvas, surface, subtle, line, ink, muted.
- Round by role: controls 10px, cards 16px, pills full.
- Put an icon on an action when it makes the action quicker to find, and keep the label.
- Keep headings in Fraunces and long prose in Newsreader.

### Don't

- Don't set uppercase text or letter-spacing on a control or label.
- Don't add a shadow other than the card and floating shadows, or lift a card on hover.
- Don't tint a page or card beige to suggest paper; warmth lives in the canvas and the ink, not in the cards.
- Don't reach for rust outside a chip, a dot, an error or a thin mark.
- Don't introduce a new font size, or a new radius, for one call site.

## Motion

Minimal and functional: 150-200ms ease on hover and focus.
Click-feedback ripples on interactive controls stay, scoped to confirming a click.
`prefers-reduced-motion` disables the ripple and transitions.

## Accessibility Floor

- All interactive elements have a visible focus state: the ink-blue border and halo on fields, a 2px ink-blue outline on buttons.
- Text contrast: `{colors.ink}` and `{colors.muted}` both exceed 4.5:1 on canvas, surface and subtle; white on ink-blue is 10.9:1.
- Mood marks carry a text label, not color alone.
- An icon without a visible label has an `aria-label`.

## Files

- `demo.html` — standalone static demo (open directly in a browser, no build step): the sidebar, buttons, fields, chips, tabs, note cards and a dialog in the v2 look.
- `client/src/theme.ts` — the Chakra implementation: the semantic color tokens, the radius scale, the two shadows, the font tokens, the six text styles, and the button/text/heading/input recipes.
- `client/src/dev/ComponentsShowcase/` — `/dev/components`, one demo per atom.
