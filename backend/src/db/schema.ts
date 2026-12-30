import { sql } from 'drizzle-orm';
import {
  pgTable,
  pgEnum,
  serial,
  text,
  date,
  integer,
  boolean,
  check,
  timestamp,
  unique,
  uniqueIndex,
  index,
  foreignKey,
  numeric,
  primaryKey,
  customType,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  email: text('email').notNull().unique(),
  password: text('password').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export const primaryMoodEnum = pgEnum('primary_mood', [
  'happy',
  'calm',
  'sad',
  'anxious',
  'angry',
  'steady',
]);

export const entries = pgTable(
  'entries',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date('date').notNull(),
    title: text('title').notNull(),
    primaryMood: primaryMoodEnum('primary_mood').notNull(),
    specificEmotion: text('specific_emotion'),
    content: text('content').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => ({
    userDateUnique: unique().on(table.userId, table.date),
  }),
);

export type Entry = typeof entries.$inferSelect;
export type NewEntry = typeof entries.$inferInsert;

// No unique(userId, date) constraint, unlike entries above - a user may record more
// than one dream on the same date.
export const dreams = pgTable('dreams', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  date: date('date').notNull(),
  narrative: text('narrative').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export type Dream = typeof dreams.$inferSelect;
export type NewDream = typeof dreams.$inferInsert;

// The row's own id is embedded as data-anchor-id in the narrative HTML by a custom Tiptap
// mark - see ADR-0007. No separate mark-id column; the mark and this row share one id.
export const anchors = pgTable('anchors', {
  id: serial('id').primaryKey(),
  dreamId: integer('dream_id')
    .notNull()
    .references(() => dreams.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export type Anchor = typeof anchors.$inferSelect;
export type NewAnchor = typeof anchors.$inferInsert;

export const emotionalBeats = pgTable('emotional_beats', {
  id: serial('id').primaryKey(),
  anchorId: integer('anchor_id')
    .notNull()
    .references(() => anchors.id, { onDelete: 'cascade' }),
  label: text('label').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export type EmotionalBeat = typeof emotionalBeats.$inferSelect;
export type NewEmotionalBeat = typeof emotionalBeats.$inferInsert;

// A user's Symbol vocabulary (CONTEXT.md): unique per user on the lowercased name so
// casing never splits the vocabulary ("water" resolves to an existing "Water"), while
// `name` itself preserves the casing the user first typed.
export const symbols = pgTable(
  'symbols',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    userLowerNameUnique: uniqueIndex('symbols_user_id_lower_name_unique').on(
      table.userId,
      sql`lower(${table.name})`,
    ),
  }),
);

// Named DreamSymbol (not Symbol) to avoid colliding with the ES global.
export type DreamSymbol = typeof symbols.$inferSelect;
export type NewDreamSymbol = typeof symbols.$inferInsert;

// Unique per (symbol, anchor): tagging the same symbol onto an anchor twice is
// meaningless, and without the constraint a double-submit would show duplicate specimen
// labels each with its own association list.
export const symbolAttachments = pgTable(
  'symbol_attachments',
  {
    id: serial('id').primaryKey(),
    symbolId: integer('symbol_id')
      .notNull()
      .references(() => symbols.id, { onDelete: 'cascade' }),
    anchorId: integer('anchor_id')
      .notNull()
      .references(() => anchors.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    symbolAnchorUnique: uniqueIndex('symbol_attachments_symbol_id_anchor_id_unique').on(
      table.symbolId,
      table.anchorId,
    ),
    // Lets associations.symbol_attachment_id + associations.anchor_id reference this pair
    // together as a composite FK below, so "this symbol tag belongs to this anchor" is a
    // declarative constraint rather than a hand-written trigger.
    idAnchorUnique: uniqueIndex('symbol_attachments_id_anchor_id_unique').on(
      table.id,
      table.anchorId,
    ),
  }),
);

export type SymbolAttachment = typeof symbolAttachments.$inferSelect;
export type NewSymbolAttachment = typeof symbolAttachments.$inferInsert;

// `personal` is the dreamer's own raw material; `cultural` marks mythological/cultural
// amplification so it stays visually and conceptually separate (CONTEXT.md, Association).
export const associationKindEnum = pgEnum('association_kind', ['personal', 'cultural']);

// Every Association belongs to exactly one Anchor; naming a Symbol at that Anchor
// (symbolAttachmentId) is an optional, downstream move, not a precondition - the ownership
// chain stays a single hop from the Anchor regardless of kind (CONTEXT.md, Association). A
// composite FK (symbolAttachmentId, anchorId) -> symbolAttachments(id, anchorId) enforces
// that a non-null symbolAttachmentId names an attachment on this same anchorId; Postgres
// skips that check entirely when symbolAttachmentId is null (MATCH SIMPLE), which is exactly
// the anchor-level case.
export const associations = pgTable(
  'associations',
  {
    id: serial('id').primaryKey(),
    anchorId: integer('anchor_id')
      .notNull()
      .references(() => anchors.id, { onDelete: 'cascade' }),
    symbolAttachmentId: integer('symbol_attachment_id'),
    content: text('content').notNull(),
    kind: associationKindEnum('kind').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => ({
    symbolAttachmentAnchorFk: foreignKey({
      columns: [table.symbolAttachmentId, table.anchorId],
      foreignColumns: [symbolAttachments.id, symbolAttachments.anchorId],
    }).onDelete('cascade'),
  }),
);

export type Association = typeof associations.$inferSelect;
export type NewAssociation = typeof associations.$inferInsert;

export const analysisPassTypeEnum = pgEnum('analysis_pass_type', ['analytic', 'synthetic']);

// Append-only by design: no update or delete route exists, so the record of how a dream's
// understanding evolved stays trustworthy. anchorId is nullable (analytic passes may read
// the whole dream; synthetic passes always do) and set-null on anchor delete rather than
// cascading - a pass is part of the permanent analysis record, not an anchor attachment,
// so losing its anchor degrades it to a whole-dream reading instead of destroying it.
export const analysisPasses = pgTable('analysis_passes', {
  id: serial('id').primaryKey(),
  dreamId: integer('dream_id')
    .notNull()
    .references(() => dreams.id, { onDelete: 'cascade' }),
  anchorId: integer('anchor_id').references(() => anchors.id, { onDelete: 'set null' }),
  type: analysisPassTypeEnum('type').notNull(),
  content: text('content').notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export type AnalysisPass = typeof analysisPasses.$inferSelect;
export type NewAnalysisPass = typeof analysisPasses.$inferInsert;

export const sourceKindEnum = pgEnum('source_kind', ['book', 'article', 'video', 'other']);

// A Source is a first-class record rather than free text on a note (CONTEXT.md, Source), and
// it deliberately carries no status column: it has no lifecycle, and the recency of its
// Literature notes is the only signal that it is active. Text columns stay `text` here as
// everywhere else in this schema - the Notes module's generous maxima live in its
// validation.ts, where the message can be written in the module's voice (ADR 0012, ADR 0017).
export const sources = pgTable(
  'sources',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    kind: sourceKindEnum('kind').notNull(),
    author: text('author'),
    url: text('url'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => ({
    // The catalog is always one user's, ordered newest-activity-first; until Literature notes
    // exist that is creation order, which this index serves either way.
    userCreatedAtIdx: index('sources_user_id_created_at_idx').on(table.userId, table.createdAt),
  }),
);

export type Source = typeof sources.$inferSelect;
export type NewSource = typeof sources.$inferInsert;

export const noteKindEnum = pgEnum('note_kind', ['literature', 'permanent']);

// Both note kinds live in this one table behind the `kind` discriminator, and the per-kind
// field requirements are CHECK constraints rather than NOT NULL columns (ADR 0012). That is
// what keeps `links`, `review_answers` and the later citations pointing at a single id space
// instead of branching over two. `kind` is fixed at insert: a Literature note never becomes a
// Permanent note, because the method's point is that the second is written from scratch.
//
// Only the Literature kind is written so far; the enum and both CHECKs land together because
// they are the definition of the table rather than a later addition to it.
export const notes = pgTable(
  'notes',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: noteKindEnum('kind').notNull(),
    // Deleting a Source cascades to its Literature notes (#70). The cascade is the mechanics
    // that run once the orphan guard has passed, never the guard itself (ADR 0012).
    sourceId: integer('source_id').references(() => sources.id, { onDelete: 'cascade' }),
    title: text('title'),
    body: text('body').notNull(),
    // The author's exact words, kept in their own column precisely so the source's phrasing
    // and the user's own are never merged (CONTEXT.md, Excerpt).
    excerpt: text('excerpt'),
    // The two halves of the Locator, both free text. At least one is required on a Literature
    // note; either alone is a complete Locator. Rendering ("Ch. 3 · p. 42", a digits-only
    // position as "p. N") is a client-side rule over these two columns, never stored.
    section: text('section'),
    position: text('position'),
    openQuestion: boolean('open_question').notNull().default(false),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => ({
    // Lets a table that must reference one kind specifically do so declaratively: a composite
    // FK into (id, kind) plus a CHECK pinning its own kind column. `review_answers` will use
    // it for literature-only and `note_topics` for permanent-only, the same trick
    // `associations` already uses above.
    idKindUnique: uniqueIndex('notes_id_kind_unique').on(table.id, table.kind),
    userKindIdx: index('notes_user_id_kind_idx').on(table.userId, table.kind),
    // The reading stream: one Source's notes in creation order, oldest first.
    sourceCreatedAtIdx: index('notes_source_id_created_at_idx').on(table.sourceId, table.createdAt),
    // A Literature note is bound to one Source, has no title, and carries at least one half of
    // a Locator. The emptiness test is on the trimmed value because "   " is not a position.
    literatureShape: check(
      'notes_literature_shape',
      sql`${table.kind} <> 'literature' OR (
        ${table.sourceId} IS NOT NULL
        AND ${table.title} IS NULL
        AND (
          coalesce(btrim(${table.section}), '') <> ''
          OR coalesce(btrim(${table.position}), '') <> ''
        )
      )`,
    ),
    // A Permanent note is titled as a claim and bound to no Source. `open_question` is a
    // non-nullable defaulted boolean, so it is pinned to false here rather than absented.
    permanentShape: check(
      'notes_permanent_shape',
      sql`${table.kind} <> 'permanent' OR (
        ${table.title} IS NOT NULL
        AND ${table.sourceId} IS NULL
        AND ${table.excerpt} IS NULL
        AND ${table.section} IS NULL
        AND ${table.position} IS NULL
        AND ${table.openQuestion} = false
      )`,
    ),
  }),
);

export type Note = typeof notes.$inferSelect;
export type NewNote = typeof notes.$inferInsert;

// One row per Link, directed, with a reason from each end (ADR 0013). Direction is kept
// because the connections view groups by it and because each reason has to be attributable:
// `reason` is the origin's, written when the Link was made and required, and `targetReason`
// is written only if the other end later links back and finds this Link already there.
//
// Uniqueness of the unordered pair is a functional unique index over least/greatest, so the
// "at most one Link per pair" rule holds without the application normalizing the pair before
// every insert. Both foreign keys cascade, under the guard-then-cascade rule of ADR 0012: the
// cascade is the mechanics once a deletion is allowed, never the guard that allows it.
export const links = pgTable(
  'links',
  {
    id: serial('id').primaryKey(),
    originNoteId: integer('origin_note_id')
      .notNull()
      .references(() => notes.id, { onDelete: 'cascade' }),
    targetNoteId: integer('target_note_id')
      .notNull()
      .references(() => notes.id, { onDelete: 'cascade' }),
    reason: text('reason').notNull(),
    targetReason: text('target_reason'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => ({
    // At most one Link per unordered pair, so linking B to A when A to B already exists finds
    // the Link rather than making a second one. A functional index over least/greatest states
    // that directly, which is why nothing has to store the pair pre-normalized.
    pairUnique: uniqueIndex('links_unordered_pair_unique').on(
      sql`least(${table.originNoteId}, ${table.targetNoteId})`,
      sql`greatest(${table.originNoteId}, ${table.targetNoteId})`,
    ),
    // A note's Links are read from either end - `origin_note_id = :id OR target_note_id = :id`
    // - so both columns are indexed rather than only the pair expression above.
    originIdx: index('links_origin_note_id_idx').on(table.originNoteId),
    targetIdx: index('links_target_note_id_idx').on(table.targetNoteId),
    // A note linking to itself states nothing.
    notSelf: check('links_not_self', sql`${table.originNoteId} <> ${table.targetNoteId}`),
  }),
);

export type Link = typeof links.$inferSelect;
export type NewLink = typeof links.$inferInsert;

// A user's Topic vocabulary (CONTEXT.md, Topic), following the Symbol vocabulary above rather
// than sharing its table: a Symbol and a Topic mean different things even when they are spelled
// the same, so "Water" as a dream Symbol and "Water" as a reading Topic are two records. Unique
// per user on the lowercased name so casing never splits the vocabulary, while `name` keeps the
// casing the user first typed. A Topic nobody carries any more stays here with a count of zero:
// the word was chosen deliberately, and removing it silently would lose that choice.
export const topics = pgTable(
  'topics',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    userLowerNameUnique: uniqueIndex('topics_user_id_lower_name_unique').on(
      table.userId,
      sql`lower(${table.name})`,
    ),
  }),
);

export type Topic = typeof topics.$inferSelect;
export type NewTopic = typeof topics.$inferInsert;

// One join table per carrier rather than one polymorphic table over both: a Source and a note
// are different id spaces, and a nullable-columns-plus-CHECK table would state the same thing
// less well than two foreign keys do (ADR 0012). Unique per pair - carrying the same Topic
// twice says nothing - and the carrier column is indexed because a carrier's Topics are read
// far more often than a Topic's carriers.
export const sourceTopics = pgTable(
  'source_topics',
  {
    id: serial('id').primaryKey(),
    topicId: integer('topic_id')
      .notNull()
      .references(() => topics.id, { onDelete: 'cascade' }),
    sourceId: integer('source_id')
      .notNull()
      .references(() => sources.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    topicSourceUnique: uniqueIndex('source_topics_topic_id_source_id_unique').on(
      table.topicId,
      table.sourceId,
    ),
    sourceIdx: index('source_topics_source_id_idx').on(table.sourceId),
  }),
);

export type SourceTopic = typeof sourceTopics.$inferSelect;
export type NewSourceTopic = typeof sourceTopics.$inferInsert;

// Only a Permanent note carries its own Topics: a Literature note inherits its Source's, because
// tagging at capture time is the collecting the method warns against, and anything worth its own
// Topic is a Permanent note (CONTEXT.md, Topic). That restriction is declarative rather than a
// controller rule - the composite FK (noteId, noteKind) -> notes(id, kind) plus the CHECK pinning
// `noteKind` to 'permanent' is the same trick `associations` uses on its anchor (ADR 0012), so the
// database itself refuses a Topic attached to a Literature note.
export const noteTopics = pgTable(
  'note_topics',
  {
    id: serial('id').primaryKey(),
    topicId: integer('topic_id')
      .notNull()
      .references(() => topics.id, { onDelete: 'cascade' }),
    noteId: integer('note_id').notNull(),
    noteKind: noteKindEnum('note_kind').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    noteKindFk: foreignKey({
      columns: [table.noteId, table.noteKind],
      foreignColumns: [notes.id, notes.kind],
    }).onDelete('cascade'),
    topicNoteUnique: uniqueIndex('note_topics_topic_id_note_id_unique').on(
      table.topicId,
      table.noteId,
    ),
    noteIdx: index('note_topics_note_id_idx').on(table.noteId),
    permanentOnly: check('note_topics_permanent_only', sql`${table.noteKind} = 'permanent'`),
  }),
);

export type NoteTopic = typeof noteTopics.$inferSelect;
export type NewNoteTopic = typeof noteTopics.$inferInsert;

export const reviewAnswerEnum = pgEnum('review_answer', [
  'nothing_here',
  'link_made',
  'permanent_note_written',
]);

// One row per Answer, append-only: a second look at the same note does not overwrite the
// first, because the first was not wrong (ADR 0011). Due-ness is a query over this history -
// a note with no row here has never been answered - rather than a column on the note, which
// is what keeps the scheduling question (#76) cheap to decide later instead of migrating
// derived state that cannot reconstruct what it discarded.
//
// No `updatedAt`: there is nothing here to update. The module exposes no route that rewrites
// or removes a row, and the table is shaped so that nothing needs to - what an Answer produced
// nulls out when the thing is deleted, and the Answer itself survives.
export const reviewAnswers = pgTable(
  'review_answers',
  {
    id: serial('id').primaryKey(),
    noteId: integer('note_id').notNull(),
    // Review asks its question only of a Literature note, and that restriction is
    // declarative: the composite FK into (id, kind) plus the CHECK below pins the kind in the
    // database rather than in a controller, the same trick `note_topics` uses for the other
    // kind (ADR 0012).
    noteKind: noteKindEnum('note_kind').notNull(),
    answer: reviewAnswerEnum('answer').notNull(),
    // What the sitting produced, where it produced something. Both null out rather than
    // cascading, so the record that a sitting yielded a Link or a Permanent note outlives the
    // thing it named (ADR 0011): the Answer is a fact about a moment, and deleting what it
    // produced does not unmake the moment.
    producedLinkId: integer('produced_link_id').references(() => links.id, {
      onDelete: 'set null',
    }),
    producedNoteId: integer('produced_note_id').references(() => notes.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    noteKindFk: foreignKey({
      columns: [table.noteId, table.noteKind],
      foreignColumns: [notes.id, notes.kind],
    }).onDelete('cascade'),
    // The queue's read: one note's history, most recent first, since what a note's band is
    // depends only on its latest Answer.
    noteCreatedAtIdx: index('review_answers_note_id_created_at_idx').on(
      table.noteId,
      table.createdAt,
    ),
    literatureOnly: check('review_answers_literature_only', sql`${table.noteKind} = 'literature'`),
    // Each Answer may carry only the kind of reference it can have produced: "nothing of mine
    // here" produced neither, a Link was made produced no Permanent note, and a Permanent note
    // was written produced no Link. Nothing is required to be present, because a produced
    // reference nulls out when what it names is deleted.
    producedShape: check(
      'review_answers_produced_shape',
      sql`CASE ${table.answer}
        WHEN 'nothing_here' THEN ${table.producedLinkId} IS NULL AND ${table.producedNoteId} IS NULL
        WHEN 'link_made' THEN ${table.producedNoteId} IS NULL
        ELSE ${table.producedLinkId} IS NULL
      END`,
    ),
  }),
);

export type ReviewAnswer = typeof reviewAnswers.$inferSelect;
export type NewReviewAnswer = typeof reviewAnswers.$inferInsert;

export const goalStatusEnum = pgEnum('goal_status', ['active', 'achieved', 'let_go']);
export const goalMeasureKindEnum = pgEnum('goal_measure_kind', ['latest', 'total']);
export const trackerFieldKindEnum = pgEnum('tracker_field_kind', [
  'number',
  'pair',
  'count',
  'duration',
]);
export const goalDirectionEnum = pgEnum('goal_direction', ['closer', 'held', 'drifted']);

// `year` null means Someday. A goal off the active status carries the note it was closed with
// (ADR 0019), and only an active goal may be pinned to home. What a goal measures lives in its
// trackers (ADR 0020).
export const goals = pgTable(
  'goals',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    why: text('why'),
    year: integer('year'),
    targetDate: date('target_date'),
    targetName: text('target_name'),
    quote: text('quote'),
    homePosition: integer('home_position'),
    status: goalStatusEnum('status').notNull().default('active'),
    statusNote: text('status_note'),
    statusAt: timestamp('status_at'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  (table) => ({
    userHomePositionUnique: uniqueIndex('goals_user_id_home_position_idx')
      .on(table.userId, table.homePosition)
      .where(sql`${table.homePosition} is not null`),
    userYearIdx: index('goals_user_id_year_idx').on(table.userId, table.year),
    homePositionRange: check(
      'goals_home_position_range',
      sql`${table.homePosition} is null or (${table.homePosition} between 1 and 3 and ${table.status} = 'active')`,
    ),
    closedHasNote: check(
      'goals_closed_has_note',
      sql`(${table.status} = 'active' and ${table.statusNote} is null and ${table.statusAt} is null)
        or (${table.status} <> 'active' and ${table.statusNote} is not null and ${table.statusAt} is not null)`,
    ),
  }),
);

export type Goal = typeof goals.$inferSelect;
export type NewGoal = typeof goals.$inferInsert;

export const goalMilestones = pgTable(
  'goal_milestones',
  {
    id: serial('id').primaryKey(),
    goalId: integer('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    position: integer('position').notNull(),
    targetDate: date('target_date'),
    doneAt: timestamp('done_at'),
  },
  (table) => ({
    goalPositionIdx: index('goal_milestones_goal_id_position_idx').on(table.goalId, table.position),
  }),
);

export type GoalMilestone = typeof goalMilestones.$inferSelect;
export type NewGoalMilestone = typeof goalMilestones.$inferInsert;

// Append-only, as review_answers are (ADR 0011): a check-in is a fact about a week, and a later
// one does not correct it. No updatedAt, and no route above this table rewrites or removes a
// row. `localDate` is the user's own day, sent by the client, so the Sunday rule reads the
// day the person lived rather than the server's UTC day.
export const goalCheckIns = pgTable(
  'goal_check_ins',
  {
    id: serial('id').primaryKey(),
    goalId: integer('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    localDate: date('local_date').notNull(),
    note: text('note'),
    direction: goalDirectionEnum('direction'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    goalCreatedAtIdx: index('goal_check_ins_goal_id_created_at_idx').on(
      table.goalId,
      table.createdAt,
    ),
  }),
);

export type GoalCheckIn = typeof goalCheckIns.$inferSelect;
export type NewGoalCheckIn = typeof goalCheckIns.$inferInsert;

// A Tracker belongs to one goal and ends with it (ADR 0020).
export const goalTrackers = pgTable(
  'goal_trackers',
  {
    id: serial('id').primaryKey(),
    goalId: integer('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    position: integer('position').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    goalPositionIdx: index('goal_trackers_goal_id_position_idx').on(table.goalId, table.position),
  }),
);

export type GoalTracker = typeof goalTrackers.$inferSelect;

// `goalId` repeats the tracker's goal so a partial unique index can allow one progress field per
// goal. The progress columns are all set on that field and all null elsewhere. A pair's start and
// target are single numbers, read against whichever side is farther from the target.
export const goalTrackerFields = pgTable(
  'goal_tracker_fields',
  {
    id: serial('id').primaryKey(),
    trackerId: integer('tracker_id')
      .notNull()
      .references(() => goalTrackers.id, { onDelete: 'cascade' }),
    goalId: integer('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    kind: trackerFieldKindEnum('kind').notNull(),
    unit: text('unit'),
    position: integer('position').notNull(),
    drivesProgress: boolean('drives_progress').notNull().default(false),
    progressKind: goalMeasureKindEnum('progress_kind'),
    progressStart: numeric('progress_start'),
    progressTarget: numeric('progress_target'),
  },
  (table) => ({
    trackerPositionIdx: index('goal_tracker_fields_tracker_id_position_idx').on(
      table.trackerId,
      table.position,
    ),
    oneProgressFieldPerGoal: uniqueIndex('goal_tracker_fields_goal_id_progress_idx')
      .on(table.goalId)
      .where(sql`${table.drivesProgress}`),
    progressAllOrNone: check(
      'goal_tracker_fields_progress_all_or_none',
      sql`(${table.drivesProgress} and ${table.progressKind} is not null
        and ${table.progressStart} is not null and ${table.progressTarget} is not null)
        or (not ${table.drivesProgress} and ${table.progressKind} is null
        and ${table.progressStart} is null and ${table.progressTarget} is null)`,
    ),
  }),
);

export type GoalTrackerField = typeof goalTrackerFields.$inferSelect;

// Like a check-in, a reading is a fact about a day and is never edited (ADR 0020); a mistaken
// one is deleted. `localDate` is the user's own day, sent by the client.
export const goalReadings = pgTable(
  'goal_readings',
  {
    id: serial('id').primaryKey(),
    trackerId: integer('tracker_id')
      .notNull()
      .references(() => goalTrackers.id, { onDelete: 'cascade' }),
    localDate: date('local_date').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    trackerDateIdx: index('goal_readings_tracker_id_local_date_idx').on(
      table.trackerId,
      table.localDate,
    ),
  }),
);

export type GoalReading = typeof goalReadings.$inferSelect;

// One row per field a reading has a value for. `rightValue` is the right side of a pair.
export const goalReadingValues = pgTable(
  'goal_reading_values',
  {
    readingId: integer('reading_id')
      .notNull()
      .references(() => goalReadings.id, { onDelete: 'cascade' }),
    fieldId: integer('field_id')
      .notNull()
      .references(() => goalTrackerFields.id, { onDelete: 'cascade' }),
    value: numeric('value').notNull(),
    rightValue: numeric('right_value'),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.readingId, table.fieldId] }),
    fieldIdx: index('goal_reading_values_field_id_idx').on(table.fieldId),
  }),
);

export type GoalReadingValue = typeof goalReadingValues.$inferSelect;

const bytea = customType<{ data: Buffer }>({
  dataType: () => 'bytea',
});

export const goalAttachmentKindEnum = pgEnum('goal_attachment_kind', ['link', 'file']);

// A Link keeps a web address; a File keeps its bytes here in Postgres, never on a disk or another
// service, so one backup holds everything. The bytes sit in their own table so a query for a
// goal's attachments never reads them.
export const goalAttachments = pgTable(
  'goal_attachments',
  {
    id: serial('id').primaryKey(),
    goalId: integer('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    kind: goalAttachmentKindEnum('kind').notNull(),
    title: text('title').notNull(),
    localDate: date('local_date'),
    url: text('url'),
    fileName: text('file_name'),
    contentType: text('content_type'),
    size: integer('size'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    goalIdx: index('goal_attachments_goal_id_idx').on(table.goalId),
    kindShape: check(
      'goal_attachments_kind_shape',
      sql`(${table.kind} = 'link' and ${table.url} is not null and ${table.contentType} is null)
        or (${table.kind} = 'file' and ${table.url} is null and ${table.contentType} is not null
        and ${table.size} is not null)`,
    ),
  }),
);

export const goalAttachmentBytes = pgTable('goal_attachment_bytes', {
  attachmentId: integer('attachment_id')
    .primaryKey()
    .references(() => goalAttachments.id, { onDelete: 'cascade' }),
  data: bytea('data').notNull(),
});

export type GoalAttachment = typeof goalAttachments.$inferSelect;

export const exerciseKindEnum = pgEnum('exercise_kind', ['weight and reps', 'reps', 'hold']);

// The Exercise library (CONTEXT.md, Workouts). An Exercise keeps its own last weight, so the
// same lift in two Routines is one row. `setsRight` is set only when `oneSideAtATime`, and the
// range is reps, or seconds for a hold. A null weight is asked the first time.
export const exercises = pgTable(
  'exercises',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    kind: exerciseKindEnum('kind').notNull(),
    sets: integer('sets').notNull(),
    setsRight: integer('sets_right'),
    oneSideAtATime: boolean('one_side_at_a_time').notNull().default(false),
    rangeMin: integer('range_min').notNull(),
    rangeMax: integer('range_max').notNull(),
    weight: numeric('weight'),
    weightIsEach: boolean('weight_is_each').notNull().default(false),
    // A weight the user is working towards; the progress graph draws it as a dashed line.
    targetWeight: numeric('target_weight'),
    note: text('note'),
    goesUpOnItsOwn: boolean('goes_up_on_its_own').notNull().default(false),
    // Both null until the muscles are set on the Exercise; the client's starter list fills in.
    musclesMain: text('muscles_main').array(),
    musclesHelping: text('muscles_helping').array(),
    // Finished workouts in a row where a lift that goes up on its own had a set below the top
    // of its range; the third takes 10% off the weight and starts the count again.
    shortWorkoutsInARow: integer('short_workouts_in_a_row').notNull().default(0),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    userIdx: index('exercises_user_id_idx').on(table.userId),
    rangeOrdered: check('exercises_range_ordered', sql`${table.rangeMin} <= ${table.rangeMax}`),
    rightSetsOnlyOneSided: check(
      'exercises_right_sets_one_sided',
      sql`(${table.oneSideAtATime} and ${table.setsRight} is not null)
        or (not ${table.oneSideAtATime} and ${table.setsRight} is null)`,
    ),
  }),
);

export type ExerciseRow = typeof exercises.$inferSelect;
export type NewExerciseRow = typeof exercises.$inferInsert;

// Routines take turns in `position` order, with no weekday.
export const routines = pgTable(
  'routines',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    position: integer('position').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => ({
    userPositionIdx: index('routines_user_id_position_idx').on(table.userId, table.position),
  }),
);

export type RoutineRow = typeof routines.$inferSelect;

// A slot holds one Exercise: doing another lift on the day is a swap during the workout, not
// part of the plan. The exercise key cascades so deleting a user clears their slots: a restrict
// here is checked before the cascade through routines reaches the slot rows, and would refuse
// the delete.
export const routineSlots = pgTable(
  'routine_slots',
  {
    id: serial('id').primaryKey(),
    routineId: integer('routine_id')
      .notNull()
      .references(() => routines.id, { onDelete: 'cascade' }),
    exerciseId: integer('exercise_id')
      .notNull()
      .references(() => exercises.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
  },
  (table) => ({
    routinePositionIdx: index('routine_slots_routine_id_position_idx').on(
      table.routineId,
      table.position,
    ),
  }),
);

export type RoutineSlotRow = typeof routineSlots.$inferSelect;

// One performed session of a Routine (CONTEXT.md, Workouts). The phone makes `clientId`, so the
// first set sent from a workout started with no signal creates it and a resend finds it. The
// routine id goes null if the Routine is deleted; the workout stays.
export const workouts = pgTable(
  'workouts',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    clientId: text('client_id').notNull(),
    routineId: integer('routine_id').references(() => routines.id, { onDelete: 'set null' }),
    startedAt: timestamp('started_at').notNull(),
    finishedAt: timestamp('finished_at'),
  },
  (table) => ({
    clientIdx: uniqueIndex('workouts_user_id_client_id_idx').on(table.userId, table.clientId),
  }),
);

export type WorkoutRow = typeof workouts.$inferSelect;

export const workoutSideEnum = pgEnum('workout_set_side', ['both', 'left', 'right']);

// One set, or one half of a one-side set. `clientId` is the phone's id for it, so a resend is
// one row. `reps` is seconds for a hold, and null once the set is emptied: the row stays as a
// tombstone so an older resend (`loggedAt` is the phone's time of the change) cannot bring a
// cleared set back.
export const workoutSets = pgTable(
  'workout_sets',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    workoutId: integer('workout_id')
      .notNull()
      .references(() => workouts.id, { onDelete: 'cascade' }),
    clientId: text('client_id').notNull(),
    exerciseId: integer('exercise_id').references(() => exercises.id, { onDelete: 'set null' }),
    exerciseName: text('exercise_name').notNull(),
    setNumber: integer('set_number').notNull(),
    side: workoutSideEnum('side').notNull(),
    reps: integer('reps'),
    weight: numeric('weight'),
    loggedAt: timestamp('logged_at').notNull(),
  },
  (table) => ({
    clientIdx: uniqueIndex('workout_sets_user_id_client_id_idx').on(table.userId, table.clientId),
    workoutIdx: index('workout_sets_workout_id_idx').on(table.workoutId),
  }),
);

export type WorkoutSetRow = typeof workoutSets.$inferSelect;
