# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository overview

Aeternus is a personal hub application (journaling, structured writing, calendar, AI-assisted learning) and the current, planned rewrite of Harmonee. It lives inside a parent folder containing two other, unrelated generations of the same app (`harmonee/`, `Nee.2/`) - each is a separate git repository. This directory (`Aeternus/`) is its own git repo, branch `main`, with a remote named `Aeternus` pointing at `github.com/Gonpassa/Aeternus`.

**Phases 1-5 are complete, and Phase 6 is substantially built.** The npm-workspaces monorepo skeleton, backend API core (Postgres/Drizzle, sessions), authentication (Passport session auth, protected routes, client `AuthProvider`), the journal module (entries CRUD, mood tagging, calendar filter, rich text editor), and production deployment (Fly.io app `aeternus`, single Docker image, self-managed Postgres, Mongo-to-Postgres data migration) are all built, tested, and live. Journal insights/overview is deferred to a later pass.

Phase 6 (Dream Journal) is built on both sides: dreams CRUD plus anchors, emotional beats, symbols, symbol attachments, associations, and analysis passes (`backend/src/modules/dreams/`, `client/src/modules/dreams/`). Cross-dream Symbol recurrence browsing is deliberately deferred - referred to as **phase 6b** in `CONTEXT.md`. AI-assisted dream analysis is explicitly out of scope for this phase.

`backend/src/modules/` and `client/src/modules/` hold `journal`, `dreams`, `notes`, `goals` and `workouts`. Notes (Phase 7) is under way rather than finished: the README phase entry, the `## Notes` glossary in `CONTEXT.md`, and ADRs 0011-0017 are the spec, Sources, Literature notes, Permanent notes and Links are built, and the rest is tracked off the wayfinder map in #65. Structured Writing, Calendar, and AI-assisted learning (Phases 8-10) haven't started - don't design those later-phase data models before their phase starts.

See `docs/adr/` for architecture decision records (0001 monorepo, 0002 Chakra import boundary, 0003 journal editor toolbar scope, 0004 form handling, 0005 recovery buffer, 0006 entry navigation, 0007 dream anchor mark storage, 0008 margin notes ordering, 0009 Select as a closed atom, 0010 dream widget Re-encounter over metrics, 0011 Review Answers as append-only history, 0012 one notes table with a kind discriminator, 0013 Link storage, 0014 the mandatory Link on a Permanent note, 0015 the required Link reason, 0016 Review as harvest not retention, 0017 plain-text note bodies, 0018 design system v2 evolves the paper system, 0019 Goals show progress and a countdown, never lateness, 0020 Trackers replace the Measure and readings are deleted, not edited, 0021 the body figure is copied and muscles are saved on the exercise, 0022 muscle parts are saved beside Muscle ids in the same columns), `docs/research/zettelkasten-workflow.md` for the primary-source findings the Notes decisions rest on, `docs/deploy.md` for how to deploy `main` to production, `docs/offline.md` for the service worker and how to check Aeternus opens with no signal, `docs/deploy-smoke-test.md` and `docs/data-migration-runbook.md` for post-deploy verification and the one-off Mongo data migration, and `README.md` for the full module descriptions and 10-phase build plan (Setup → Backend API core → Auth → Journal → Deployment → Dream Journal → Notes → Structured Writing → Calendar → AI learning). Follow that phase order rather than jumping ahead.

## Working on a change

Never commit to `main`. Branch, push, and open a PR against `main` for every change, docs and ADRs included; leave the primary checkout on `main` when the PR is open. Run concurrent tasks in separate git worktrees rather than switching branches under each other. Full workflow in `docs/agents/branching.md`.

## Commands

Root-level (npm workspaces; run from `Aeternus/`):

```sh
npm install                # installs all three workspaces
npm run dev                 # ./start.sh - opens backend + client dev servers in two iTerm tabs (macOS/iTerm only)
npm run dev:test-db          # same, but backend against the seeded nee3_test database on port 3001
npm run lint                  # lint --workspaces --if-present (client, backend, shared-types)
npm run format                 # prettier --write "**/*.{ts,tsx,md,json}"
npm run build                   # builds shared-types, then client, then backend
npm test                         # runs the backend jest suite only - client vitest is not included
```

`start.sh` requires iTerm and fails fast if Postgres isn't reachable. Because it spawns separate iTerm tabs, its output isn't visible to an agent; run each workspace's `dev` script directly when you need to read server output.

Backend (`backend/`):

```sh
npm run dev      # nodemon src/index.ts
npm run dev:test-db  # USE_TEST_DB=true nodemon src/index.ts - the seeded nee3_test database
npm run build     # tsc -b
npm start          # node dist/index.js (requires a prior build)
npm run lint        # eslint 'src/**/*.ts'
npm test             # jest (ts-jest, testEnvironment: node)
npx jest path/to/file.test.ts   # run a single test file
npm run db:generate  # drizzle-kit generate - create a migration from schema.ts changes
npm run db:migrate    # ts-node src/db/migrate.ts - apply pending migrations to DATABASE_URL
npm run seed:test-entries  # populate nee3_test via src/scripts/seedTestEntries.ts
```

Client (`client/`):

```sh
npm run dev      # vite dev server
npm run build     # tsc -b && vite build
npm run lint       # eslint .
npm run preview     # preview the production build
npm test         # vitest run
```

`packages/shared-types/` has its own `build` (`tsc -b`) and `lint` scripts, run via the root workspace commands above.

## Data privacy

`backend/.env`'s `DATABASE_URL` (`nee3`) holds real, personal journal data migrated from Mongo via `backend/src/scripts/migrateMongoJournal.ts`. Treat it as off-limits to the agent:

- Never start the backend/dev server against the `nee3` database for agent-driven browser verification (e.g. Playwright, `claude-in-chrome`) or any other automated feature check. Use the seeded test database instead - `backend/.env.test` (`nee3_test`), populated via `npm run seed:test-entries`. Start it with `npm run dev:test-db` (from the root or from `backend/`) rather than falling back to `.env`.
- Never read, quote, or paste output from a server/process that was run against the `nee3` database - dev server stdout, request logs, stack traces, error messages - since it may contain real entry content. If something needs debugging against real data, ask the user to check it themselves rather than reading logs directly.
- Never read or run `journal:chat` against `~/.aeternus/journal-snapshot.json`, the local copy of real entries used by the private journal chat (`docs/journal-chat.md`), and never read `~/.aeternus/env`, which holds the production database password. Test with `JOURNAL_SNAPSHOT_PATH` pointing at a snapshot pulled from `nee3_test`, and with `JOURNAL_SOURCE_URL` set in the shell so the real settings are not used.
- Never run `notes:import` (`docs/notes-import.md`) with the real settings: it writes to the production database through `~/.aeternus/env` and `fly proxy`, and only the user runs it. Test it with a scratch `HOME` whose `.aeternus/env` points `JOURNAL_SOURCE_URL` at `nee3_test` and sets no `JOURNAL_FLY_APP`.
- These rules apply regardless of how mundane the task looks ("just confirming the button works") - default to the seeded DB unless the user explicitly says otherwise for a specific, scoped reason.

## Architecture

**npm workspaces monorepo**, a deliberate departure from Nee.2 (which kept client/backend fully independent). All three packages (`client/`, `backend/`, `packages/shared-types/`) extend the root `tsconfig.base.json` (strict mode, `noUncheckedIndexedAccess`, `noUnusedLocals`/`Parameters`, etc.). `packages/shared-types` is the **only** shared runtime dependency between client and backend. It is almost entirely types (erased at build), plus a few constants that are real runtime values (`MOOD_TAXONOMY`, `SOURCE_KINDS`, `EXERCISE_KINDS`, `MUSCLES`, `MUSCLE_PARTS`, `WORKOUT_SIDES`, and the Goals `GOAL_STATUSES`, `GOAL_MEASURE_KINDS`, `GOAL_DIRECTIONS`, `GOAL_HOME_LIMIT`, the Tracker `TRACKER_FIELD_KINDS`, and the Goal file `GOAL_FILE_TYPES`, `GOAL_FILE_MAX_BYTES` and `GOAL_ATTACHMENT_KINDS`) - no shared runtime logic otherwise. The backend requires it at runtime, so the Dockerfile copies its `dist` into the image. Both client and backend depend on it as `@nee3/shared-types`.

**Backend** (`backend/src/`): `index.ts` is the entrypoint - connects to Postgres via `db/index.ts` (`connectDB`, exits process on failure) and starts the Express app built by `app.ts` (`createApp`). Database layer is **Drizzle ORM** (`drizzle-orm/node-postgres`) over a `pg` `Pool`: `db/index.ts` exports `db` (typed against `db/schema.ts`) and `pool`; migrations generate into `db/migrations/` via `drizzle-kit` and apply via `db/migrate.ts`. Session storage (`config/session.ts`) uses `connect-pg-simple` against the same database. Config (`config/default.ts`) loads `DATABASE_URL`/`PORT`/`SESSION_SECRET` via dotenv (see `.env.example`). `middleware/auth.ts` holds the auth-guard middleware (`ensureAuth`, which 401s unauthenticated requests), typed against `types/request.ts`'s `AuthenticatedRequest`. Feature code lives under `src/modules/<module>/`, kept separate from the app-wiring/config/middleware layers above; each module owns its own `routes.ts`, `controller.ts`, `validation.ts`, and `sanitize.ts`.

**Client** (`client/src/`): TanStack Router with file-based routing - routes live in `src/routes/`; `src/routeTree.gen.ts` is **auto-generated** by the router's Vite plugin, never hand-edit it. `main.tsx` wires `ChakraProvider` and `QueryClientProvider` around `RouterProvider`. `src/shell/` (`Layout`, `Nav`, `AuthProvider`) is the app chrome every module renders inside - the one cross-module layer by design. `src/api/client.ts` holds a shared Axios instance (`baseURL: '/api'`, `withCredentials: true`); add new endpoints to `src/api/endpoints.ts` rather than inlining path strings. `src/atoms/` (the "Adams" UI library) holds thin Chakra wrappers (`Button`, `Calendar`, `Popover`, `Select`, `RichTextEditor`, etc.) - `Calendar` keeps `react-day-picker` as its engine and `RichTextEditor` keeps Tiptap, both reskinned with Chakra style props. Every atom ships a demo in `src/dev/ComponentsShowcase/`, reachable at `/dev/components`. Feature modules live under `src/modules/<module>/`, mirroring the backend. Styling is **Chakra UI v3**, themed once in `src/theme.ts` (`createSystem`) from the design-system.md tokens - no Tailwind, no hand-rolled CSS outside the occasional CSS module for things Chakra style props can't express.

**Design system**: `docs/design/design-system.md` defines the v2 visual language (warm modern: warm white canvas, white 16px-radius cards, Fraunces/Newsreader/Inter type stack with six rungs, ink-blue/moss/rust accents, note card with a locator chip as the signature component); `docs/design/demo.html` is a standalone static reference (open directly in a browser). Consult before any UI styling work - it supersedes ad hoc choices.

**Linting**: both workspaces pin ESLint 8.57.1 (Airbnb flat-config compat, client only) with explicit rule options and several Airbnb-rule overrides. Before touching either `eslint.config.js`, see the `eslint-config` skill for the full rationale.

## Agent skills

- **Branching and PRs**: every change reaches `main` through a pull request from a `<type>/<slug>-<issue>` branch; parallel work gets its own git worktree under `.claude/worktrees/`. See `docs/agents/branching.md`.
- **Issue tracker**: Issues and specs live in Aeternus's GitHub Issues (`gh` CLI). See `docs/agents/issue-tracker.md`.
- **Domain docs**: single-context layout, `CONTEXT.md` + `docs/adr/` at the repo root. `CONTEXT.md` is the glossary and the authority on domain terminology - read it before any journal or dreams work. See `docs/agents/domain.md`.
- **ESLint config**: rationale and rule overrides for both workspaces' flat configs. See `.claude/skills/eslint-config/SKILL.md`.
- **Client frontend architecture**: folder/file conventions for `client/src` components, hooks, and utils (atom/molecule structure, split triggers, promotion rules). See `.claude/skills/client-frontend-architecture/SKILL.md`.

## Sibling projects (read-only context, not this repo)

- `../harmonee/` - the original, live production app (Fly.io). Reference for feature parity; do not modify unless explicitly asked.
- `../Nee.2/` - first rewrite attempt, incomplete. Has partial journal client-side work worth checking as prior art.
