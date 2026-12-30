export interface AuthUser {
  id: number;
  username: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  user: AuthUser;
}

export interface ApiErrorResponse {
  error: string;
}

export type PrimaryMood = 'happy' | 'calm' | 'sad' | 'anxious' | 'angry' | 'steady';

export type SpecificEmotion = string;

export const MOOD_TAXONOMY: Record<PrimaryMood, string[]> = {
  happy: ['content', 'proud', 'excited', 'grateful'],
  calm: ['peaceful', 'relaxed', 'relieved', 'secure'],
  steady: ['ordinary', 'settled', 'unremarkable', 'quiet'],
  sad: ['lonely', 'disappointed', 'hurt', 'grieving'],
  anxious: ['nervous', 'overwhelmed', 'insecure', 'worried'],
  angry: ['frustrated', 'irritated', 'resentful', 'jealous'],
};

export interface Entry {
  id: number;
  userId: number;
  date: string;
  title: string;
  primaryMood: PrimaryMood;
  specificEmotion: SpecificEmotion | null;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEntryRequest {
  date: string;
  title: string;
  primaryMood: PrimaryMood;
  specificEmotion: SpecificEmotion | null;
  content: string;
}

export type UpdateEntryRequest = CreateEntryRequest;

export interface EntryListResponse {
  entries: Entry[];
}

export interface EntryDetailResponse {
  entry: Entry;
  nextEntryId: number | null;
  previousEntryId: number | null;
}

export interface EntryRangeQuery {
  start: string;
  end: string;
}

export interface JournalSummaryResponse {
  recentEntries: Array<Pick<Entry, 'id' | 'date' | 'title' | 'primaryMood'>>;
  streak: { current: number };
  moodSnapshot: Record<PrimaryMood, number>;
}

export interface Dream {
  id: number;
  userId: number;
  date: string;
  narrative: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateDreamRequest {
  date: string;
  narrative: string;
}

export interface DreamListResponse {
  dreams: Dream[];
}

export type UpdateDreamRequest = CreateDreamRequest;

// The dashboard's Dream Journal card. `reEncounter` is the single Dream currently eligible
// for Re-encounter (see CONTEXT.md and ADR 0010) - no Anchor, no Analysis pass, recorded at
// least seven nights ago - or null when nothing qualifies. The full narrative comes back
// rather than a server-truncated snippet, so truncation stays one client-side rule; the card
// shows the Dream's own `date`, which is why `createdAt` is absent.
export interface DreamSummaryResponse {
  hasAnyDreams: boolean;
  reEncounter: Pick<Dream, 'id' | 'date' | 'narrative'> | null;
}

export interface Anchor {
  id: number;
  dreamId: number;
  createdAt: string;
}

export interface EmotionalBeat {
  id: number;
  anchorId: number;
  label: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnchorWithBeats extends Anchor {
  emotionalBeats: EmotionalBeat[];
}

export interface CreateEmotionalBeatRequest {
  label: string;
}

export type UpdateEmotionalBeatRequest = CreateEmotionalBeatRequest;

// Named DreamSymbol (not Symbol) to avoid colliding with the ES global.
export interface DreamSymbol {
  id: number;
  userId: number;
  name: string;
  createdAt: string;
}

export interface SymbolListResponse {
  symbols: DreamSymbol[];
}

export interface SymbolAttachment {
  id: number;
  symbolId: number;
  anchorId: number;
  createdAt: string;
}

export type AssociationKind = 'personal' | 'cultural';

export interface Association {
  id: number;
  anchorId: number;
  symbolAttachmentId: number | null;
  content: string;
  kind: AssociationKind;
  createdAt: string;
  updatedAt: string;
}

// A symbol attachment as the Analysis page consumes it: joined with its Symbol's
// display name and carrying its Associations.
export interface SymbolAttachmentDetail extends SymbolAttachment {
  symbolName: string;
  associations: Association[];
}

export interface CreateSymbolAttachmentRequest {
  name: string;
}

export interface CreateAssociationRequest {
  content: string;
  kind?: AssociationKind;
  symbolAttachmentId?: number | null;
}

export interface UpdateAssociationRequest {
  content: string;
  kind?: AssociationKind;
}

export type AnalysisPassType = 'analytic' | 'synthetic';

export interface AnalysisPass {
  id: number;
  dreamId: number;
  anchorId: number | null;
  type: AnalysisPassType;
  content: string;
  createdAt: string;
}

export interface CreateAnalysisPassRequest {
  type: AnalysisPassType;
  content: string;
  anchorId?: number | null;
}

export interface AnchorWithAttachments extends AnchorWithBeats {
  // Associations attached directly to this Anchor, without naming a Symbol - rendered
  // above the Symbol tags below (issue #52).
  associations: Association[];
  symbolAttachments: SymbolAttachmentDetail[];
}

export interface DreamDetailResponse {
  dream: Dream;
  anchors: AnchorWithAttachments[];
  analysisPasses: AnalysisPass[];
}

// A cross-cutting label carried by a Source or a Permanent note, never a container
// (CONTEXT.md, Topic). One vocabulary per user, unique on the lowercased name, created by
// typing a new one - the Symbol vocabulary's shape, in its own table, because a Symbol and a
// Topic mean different things even when they are spelled the same.
export interface Topic {
  id: number;
  userId: number;
  name: string;
  createdAt: string;
}

// A Topic as the vocabulary is read back, with how many carriers wear it. The counts travel
// with every read rather than only with the index, because they are what a Topic is worth
// knowing at a glance - and a Topic nobody carries any more is a real row with zeroes on it
// rather than an absence (CONTEXT.md, Topic).
export interface TopicListEntry extends Topic {
  permanentNoteCount: number;
  sourceCount: number;
}

export interface TopicListResponse {
  topics: TopicListEntry[];
}

// A Permanent note as the Topic view lists it: with the number of Links at either end of it,
// which is the order the list is in. Link count is the uncurated front door - the note most
// connected to the box sits first - rather than a score shown for its own sake (#88).
export interface TopicPermanentNote extends PermanentNote {
  linkCount: number;
}

// The Topic view's payload: the Topic itself, the Permanent notes carrying it most-linked
// first, and then the Sources carrying it. Individual Literature notes are deliberately
// absent - they inherit their Source's Topics and stay reachable through their Source, and
// listing them here would reproduce the flood the research named (CONTEXT.md, Topic view).
export interface TopicDetailResponse {
  topic: TopicListEntry;
  permanentNotes: TopicPermanentNote[];
  sources: Source[];
}

// Renaming is the only write a Topic takes, and it is also the merge: a name that already
// belongs to another Topic folds the two together rather than being refused (CONTEXT.md,
// Topic). There is no separate merge request.
export interface RenameTopicRequest {
  name: string;
  // A merge is destructive in a way a rename is not - one of the two Topics leaves the
  // vocabulary - so the server performs it only when the request says the merge was agreed to.
  // Without this the confirmation would be advisory: a client that had not managed to read the
  // vocabulary could not tell a rename from a merge, and would fold two Topics together without
  // ever asking (#88).
  merge?: boolean;
}

// What a rename that turned out to be a merge is answered with when the request did not agree
// to one: the Topic the name already belongs to, so the client can confirm against the real
// carrier counts and send the rename again with `merge`.
export interface TopicMergeConflictResponse {
  error: string;
  mergeTarget: TopicListEntry;
}

// `merged` says which of the two things the rename turned out to be, so the client can report
// it: false renamed the Topic in place, true folded it into the Topic that already had the
// name, and `topic` is the one that survived either way.
export interface RenameTopicResponse {
  topic: TopicListEntry;
  merged: boolean;
}

// Topics travel as names rather than ids on every write, because typing a name is how a Topic
// is created: the name is resolved against the vocabulary case-insensitively, so "water"
// attaches the existing "Water" and a genuinely new name is added. The array is the whole set
// the carrier should end up with - an empty one detaches every Topic - which is the same
// whole-payload rule the rest of a Source follows (#83).
export type TopicNames = string[];

// A Source has no lifecycle: no reading status, no "finished" flag (CONTEXT.md, Source).
// `kind` is a label only - it changes no fields, so changing it strands nothing.
export const SOURCE_KINDS = ['book', 'article', 'video', 'other'] as const;

export type SourceKind = (typeof SOURCE_KINDS)[number];

export interface Source {
  id: number;
  userId: number;
  title: string;
  kind: SourceKind;
  author: string | null;
  url: string | null;
  createdAt: string;
  updatedAt: string;
}

// A Source as it is read back, with the Topics it carries. They ride with the Source wherever
// it is sent rather than being fetched per card: a Source's Topics are part of what it is, and
// the catalog filters on them (CONTEXT.md, Topic).
export interface SourceWithTopics extends Source {
  topics: Topic[];
}

// `noteCount` and `lastNoteAt` are derived per request, never stored (#70). The recency of a
// Source's Literature notes is the only signal that it is active, and unlike a status left
// unmaintained, a derived signal cannot go stale.
export interface SourceListEntry extends SourceWithTopics {
  noteCount: number;
  lastNoteAt: string | null;
}

// A Source is editable in place after the fact, kind included: `kind` is a label only, so
// changing it strands no field (#83). The payload is the whole Source rather than a patch of
// it, which is what lets clearing the author or the link mean "there is none".
export type UpdateSourceRequest = CreateSourceRequest;

export interface SourceListResponse {
  sources: SourceListEntry[];
}

export interface CreateSourceRequest {
  title: string;
  kind: SourceKind;
  author?: string | null;
  url?: string | null;
  // Optional, and never required: object-tag discipline - tag a thing only when it is *about*
  // that thing - is guidance copy in the field rather than a constraint, because a required
  // Topic guarantees vague ones (#87). Omitted means the Source keeps no Topics.
  topicNames?: TopicNames;
}

// Both note kinds are one table behind a `kind` discriminator (ADR 0012); the client sees it
// as a discriminated union, so it gets exhaustiveness where the database has CHECKs.
export interface NoteBase {
  id: number;
  userId: number;
  // Plain text, in a Textarea, rendered as written (ADR 0017). Line breaks the user typed are
  // the one piece of structure the field carries.
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface LiteratureNote extends NoteBase {
  kind: 'literature';
  sourceId: number;
  // The two halves of the Locator. At least one is non-empty; either alone is complete.
  // Rendering them as one string ("Ch. 3 · p. 42", a digits-only position as "p. N") is a
  // client-side rule over these two fields - `position` is stored exactly as typed.
  section: string | null;
  position: string | null;
  // The author's exact words, never merged into the body (CONTEXT.md, Excerpt).
  excerpt: string | null;
  openQuestion: boolean;
}

export interface PermanentNote extends NoteBase {
  kind: 'permanent';
  title: string;
}

export type Note = LiteratureNote | PermanentNote;

export interface CreateLiteratureNoteRequest {
  body: string;
  section?: string | null;
  position?: string | null;
  excerpt?: string | null;
  openQuestion?: boolean;
}

// A filed note is fully editable after capture - body, excerpt, both Locator halves and the
// open-question flag - because writing it closed-book is a discipline at the moment of
// capture, not a constraint on the stored text (CONTEXT.md, Literature note). As with a
// Source, the payload is the whole note, so an emptied excerpt is stored as no excerpt.
export type UpdateLiteratureNoteRequest = CreateLiteratureNoteRequest;

// A Link as the client sees it. `reason` is the origin end's, written when the Link was made
// and required; `targetReason` is the other end's, present only once that end has linked back
// (ADR 0013, ADR 0015). A null `targetReason` is a fact about the Link - nobody has linked
// back - rather than missing data.
export interface Link {
  id: number;
  originNoteId: number;
  targetNoteId: number;
  reason: string;
  targetReason: string | null;
  createdAt: string;
  updatedAt: string;
}

// One row of a connections view. The note at the other end travels with the Link, because a
// row has to name it: a Permanent note by its title, a Literature note - which has none - by
// its Source's title, its Locator and its opening words, which is why `sourceTitle` rides
// along with the note itself (CONTEXT.md, Literature note).
export interface NoteConnection {
  link: Link;
  other: Note;
  sourceTitle: string | null;
}

// The two direction groups every note's connections are read in. "Connects to" is the Links
// this note made, "Connected from" the Links made to it; on a Literature note the inbound
// group is what the user has built from that reading.
export interface NoteConnections {
  connectsTo: NoteConnection[];
  connectedFrom: NoteConnection[];
}

// A Literature note as the reading page receives it: the note plus the connections view it is
// read with, folded into the page's one payload rather than fetched per card.
export interface LiteratureNoteWithConnections extends LiteratureNote {
  connections: NoteConnections;
}

// The reading page's payload, in one request: the Source, its notes oldest-first with their
// connections, and the distinct sections of those notes for the tab's suggestions. `sections`
// is folded in here rather than given its own endpoint so capture never waits on a second
// round trip (#72). The Source carries its Topics, which its Literature notes inherit: there is
// no per-note Topic list in this payload because a Literature note has none of its own
// (CONTEXT.md, Topic).
export interface SourceDetailResponse {
  source: SourceWithTopics;
  notes: LiteratureNoteWithConnections[];
  sections: string[];
}

export interface LiteratureNoteResponse {
  note: LiteratureNote;
}

export interface SourceResponse {
  source: SourceWithTopics;
}

// A target picked in the composer, with the line saying why the two notes belong together. The
// reason travels with the target rather than being collected afterwards: it is required at
// link time, and a target picked without one blocks the save exactly as a missing Link does
// (ADR 0015).
export interface LinkDraft {
  targetNoteId: number;
  reason: string;
}

// A Permanent note and its first Links in one request, because they are created in one
// transaction: a Permanent note cannot exist without a Link at any moment, so there is no
// endpoint that creates a bare one and no save-and-link-later (ADR 0014). An empty `links` is
// rejected rather than accepted as a note to be connected later.
export interface CreatePermanentNoteRequest {
  title: string;
  body: string;
  links: LinkDraft[];
  // Optional here as on a Source. A Permanent note is the one note kind that carries its own
  // Topics: anything worth a Topic of its own is an idea, not a reading note (CONTEXT.md, Topic).
  topicNames?: TopicNames;
}

// One note read with its connections, for either kind. The note travels with the groups
// because a connections view is read about a note, and the caller may not be holding it.
export interface NoteConnectionsResponse {
  note: Note;
  connections: NoteConnections;
}

// A Permanent note read back with the Topics it carries, as a Source is read back with its own.
export interface PermanentNoteWithTopics extends PermanentNote {
  topics: Topic[];
}

export interface PermanentNoteResponse {
  note: PermanentNoteWithTopics;
  links: Link[];
}

// The notes that share a Topic with one note, which is the link panel's middle tier: it sits
// between the same-Source notes above it and full-text search below (#85, #87). Each note
// travels with the Topics that put it in this list and, for a Literature note, its Source's
// title, so a row is readable without a second fetch.
export interface TopicRelatedNote {
  note: Note;
  sourceTitle: string | null;
  topics: Topic[];
}

export interface TopicRelatedNotesResponse {
  notes: TopicRelatedNote[];
}

// One note offered as a Link target by the browsable panel, carrying everything a row needs
// to be readable without a second fetch: the note itself, its Source's title where it has one,
// and the Link that already connects it to the note being linked from. A non-null
// `existingLink` is what the panel shows instead of offering to make a second Link, since
// there is at most one per unordered pair (ADR 0013).
export interface LinkTargetCandidate {
  note: Note;
  sourceTitle: string | null;
  existingLink: Link | null;
}

// The panel's browsable tiers, in the order it reads them. `sameSource` is this Source's other
// Literature notes, offered without the user having to recall any wording; `results` is the
// full-text tier, empty until something is typed. The Topic tier sits between them and is read
// separately, through the Topics endpoint #87 shipped. Linking must not depend on remembering
// how an older note was worded, which is why browsing comes first and search second (#67).
export interface LinkTargetsResponse {
  sameSource: LinkTargetCandidate[];
  results: LinkTargetCandidate[];
  // Every Link this note is already an end of, in either direction. The tiers above carry
  // their own, but the Topic tier is read from a different endpoint (#87), which knows about
  // Topics and nothing about Links - so the panel marks those rows from this list. There is at
  // most one Link per unordered pair, so the note at the other end identifies it (ADR 0013).
  existingLinks: Link[];
}

// A Link between two notes that both already exist - the panel's own write, distinct from the
// Permanent note composer's, where the note and its Links are created together (ADR 0014).
// `originNoteId` is the end making the Link, so it is also the end the reason is attributed to.
export interface CreateLinkRequest {
  originNoteId: number;
  targetNoteId: number;
  reason: string;
}

// A reason edited in place by the end that wrote it: `fromNoteId` says which end is speaking,
// and the server writes the column that end owns - `reason` for the origin, `targetReason` for
// the target (ADR 0013).
export interface UpdateLinkReasonRequest {
  fromNoteId: number;
  reason: string;
}

export interface LinkResponse {
  link: Link;
}

// What Review asks of one Literature note, exactly one of three (CONTEXT.md, Answer). None of
// them is a grade: "nothing of mine here" is a complete, successful outcome and most notes
// will get it (ADR 0016).
export type ReviewAnswerKind = 'nothing_here' | 'link_made' | 'permanent_note_written';

// One Answer as it was recorded. `producedLinkId` and `producedNoteId` are what the sitting
// yielded where it yielded something, and either may be null on a row that once carried it:
// the produced reference nulls out when the Link or Permanent note is deleted, while the
// Answer itself survives (ADR 0011).
export interface ReviewAnswer {
  id: number;
  noteId: number;
  answer: ReviewAnswerKind;
  producedLinkId: number | null;
  producedNoteId: number | null;
  createdAt: string;
}

// Which band of the queue a note is in, in the order Review hands them over (ADR 0016):
// notes that have never been answered, then answered notes still flagged as an open question
// whose most recent Answer was "nothing of mine here", then the rest of the answered notes.
// The band is computed from the Answer history and carried on the row, so the client groups
// rather than re-deriving the rule.
export type ReviewBand = 'never-answered' | 'open-question' | 'answered';

// One note as Review receives it: the note, the Source that labels its card, and the Topics it
// inherits from that Source. Everything the card shows travels with it, since Review reaches a
// note without the reading page it belongs to.
export interface ReviewQueueNote {
  note: LiteratureNote;
  sourceTitle: string;
  inheritedTopics: Topic[];
  band: ReviewBand;
}

// The queue, in band order, and the one number the module has. `dueCount` is both the length
// of the first band and what the rail badge reads, because they are the same fact: a pass ends
// at the end of the never-answered band, which is what lets "N due" reach zero (ADR 0016).
// Nothing here is an interval, a next-due date, a pass count or a streak, and there is no
// overdue state to carry.
export interface ReviewQueueResponse {
  notes: ReviewQueueNote[];
  dueCount: number;
}

// The badge's own read, so the rail does not pull the whole queue on every page.
export interface ReviewDueCountResponse {
  dueCount: number;
}

// An Answer is recorded on completion rather than on intent (ADR 0011): the client sends this
// once the Link or the Permanent note actually exists, naming what the sitting produced, and
// an abandoned composer sends nothing at all.
export interface RecordReviewAnswerRequest {
  noteId: number;
  answer: ReviewAnswerKind;
  producedLinkId?: number | null;
  producedNoteId?: number | null;
}

export interface ReviewAnswerResponse {
  reviewAnswer: ReviewAnswer;
}

// Goals (CONTEXT.md, Goals; ADR 0019). Nothing here is lateness, pace or a streak: time is a
// countdown the client computes from `targetDate`, and progress is the milestones plus the one
// Tracker field that drives it.
export const GOAL_STATUSES = ['active', 'achieved', 'let_go'] as const;

export type GoalStatus = (typeof GOAL_STATUSES)[number];

// How a Tracker field drives progress: its latest reading ("longest run, km") or a running
// total ("books read").
export const GOAL_MEASURE_KINDS = ['latest', 'total'] as const;

export type GoalMeasureKind = (typeof GOAL_MEASURE_KINDS)[number];

// What a Tracker field holds (ADR 0020). `pair` is one value per side (left and right) with a
// single unit; `duration` is stored in seconds. The workout module reuses these kinds for its
// own inputs, but its sets, sessions and routines are never Readings.
export const TRACKER_FIELD_KINDS = ['number', 'pair', 'count', 'duration'] as const;

export type TrackerFieldKind = (typeof TRACKER_FIELD_KINDS)[number];

export const GOAL_DIRECTIONS = ['closer', 'held', 'drifted'] as const;

export type GoalDirection = (typeof GOAL_DIRECTIONS)[number];

// What a Goal's File may be: a photo, which the client stores as JPEG, or a PDF. The server
// enforces the same cap and types, since a client is never the only caller.
export const GOAL_FILE_TYPES = ['image/jpeg', 'application/pdf'] as const;
export type GoalFileType = (typeof GOAL_FILE_TYPES)[number];
export const GOAL_FILE_MAX_BYTES = 20 * 1024 * 1024;
export const GOAL_ATTACHMENT_KINDS = ['link', 'file'] as const;
export type GoalAttachmentKind = (typeof GOAL_ATTACHMENT_KINDS)[number];

// How many Goals may sit On home at once.
export const GOAL_HOME_LIMIT = 3;

// How one Tracker field drives a Goal's progress (CONTEXT.md, Goals). `start` and `target` are in
// the field's own unit: seconds for a duration, one side's value for a pair.
export interface TrackerFieldProgress {
  kind: GoalMeasureKind;
  start: number;
  target: number;
}

export interface TrackerField {
  id: number;
  trackerId: number;
  name: string;
  kind: TrackerFieldKind;
  // Number and pair fields carry one; a count and a duration do not.
  unit: string | null;
  position: number;
  // Set on at most one field per Goal.
  progress: TrackerFieldProgress | null;
}

// One value of a Reading. `right` is the second side of a pair and null for every other kind.
export interface ReadingValue {
  fieldId: number;
  value: number;
  right: number | null;
}

// Never edited: a mistaken Reading is deleted (ADR 0020). It holds a value for some of its
// tracker's fields, since a check-in saves the progress field alone.
export interface TrackerReading {
  id: number;
  trackerId: number;
  localDate: string;
  createdAt: string;
  values: ReadingValue[];
}

export interface Tracker {
  id: number;
  goalId: number;
  name: string;
  position: number;
  fields: TrackerField[];
  // Newest first.
  readings: TrackerReading[];
}

// The Tracker field that drives a Goal's progress, with where it stands. For a pair, `current`
// is the side farther from the target, so both sides must arrive.
export interface GoalProgressField {
  trackerId: number;
  fieldId: number;
  name: string;
  fieldKind: TrackerFieldKind;
  unit: string | null;
  kind: GoalMeasureKind;
  start: number;
  target: number;
  current: number;
}

export interface GoalMilestone {
  id: number;
  goalId: number;
  title: string;
  position: number;
  targetDate: string | null;
  doneAt: string | null;
}

// Append-only (ADR 0011): there is no update or delete for a check-in.
export interface GoalCheckIn {
  id: number;
  goalId: number;
  localDate: string;
  note: string | null;
  direction: GoalDirection | null;
  createdAt: string;
}

export interface Goal {
  id: number;
  userId: number;
  title: string;
  why: string | null;
  // Null means Someday.
  year: number | null;
  targetDate: string | null;
  targetName: string | null;
  quote: string | null;
  // 1 to GOAL_HOME_LIMIT while On home, else null.
  homePosition: number | null;
  status: GoalStatus;
  statusNote: string | null;
  statusAt: string | null;
  // Null when no Tracker field drives progress.
  progress: GoalProgressField | null;
  createdAt: string;
  updatedAt: string;
}

// A goal with its milestones, which is all a list card or the home band needs to draw progress.
export interface GoalWithMilestones extends Goal {
  milestones: GoalMilestone[];
}

// A Link (a web address) or a File (a photo or PDF), kept on one Goal. The file's bytes are
// never part of this shape: they are fetched from the download route.
export interface GoalAttachment {
  id: number;
  goalId: number;
  kind: GoalAttachmentKind;
  title: string;
  localDate: string | null;
  // Set on a link only.
  url: string | null;
  // Set on a file only.
  fileName: string | null;
  contentType: GoalFileType | null;
  size: number | null;
  createdAt: string;
}

export interface CreateGoalLinkRequest {
  title: string;
  localDate?: string | null;
  url: string;
}

export interface GoalAttachmentResponse {
  attachment: GoalAttachment;
}

export interface GoalDetail extends GoalWithMilestones {
  attachments: GoalAttachment[];
  trackers: Tracker[];
  // Newest first.
  checkIns: GoalCheckIn[];
}

export interface GoalMilestoneInput {
  title: string;
  targetDate?: string | null;
}

export interface TrackerFieldInput {
  name: string;
  kind: TrackerFieldKind;
  unit?: string | null;
  progress?: TrackerFieldProgress | null;
}

export interface TrackerInput {
  name: string;
  fields: TrackerFieldInput[];
}

export interface CreateGoalRequest {
  title: string;
  why?: string | null;
  year?: number | null;
  targetDate?: string | null;
  targetName?: string | null;
  quote?: string | null;
  milestones?: GoalMilestoneInput[];
  trackers?: TrackerInput[];
}

// Every field is optional, and a field left out keeps its stored value. `trackers` adds new
// ones; removing one and adding Readings have their own endpoints, as do milestones, check-ins,
// status and home position.
export type UpdateGoalRequest = Partial<Omit<CreateGoalRequest, 'milestones'>>;

// A saved tracker keeps its field kinds, which field drives progress and its list of fields, so
// its readings stay valid; names, units and the progress field's kind, start and target can
// change. Every field of the tracker is listed by id.
export interface UpdateTrackerRequest {
  name: string;
  fields: {
    id: number;
    name: string;
    unit?: string | null;
    // Sent for the field that drives progress, and only for it.
    progress?: { kind: GoalMeasureKind; start: number; target: number };
  }[];
}

export interface CreateReadingRequest {
  // The user's own day.
  localDate: string;
  values: { fieldId: number; value: number; right?: number | null }[];
}

export interface ReadingResponse {
  reading: TrackerReading;
}

export interface UpdateGoalMilestoneRequest {
  title?: string;
  targetDate?: string | null;
  done?: boolean;
}

export interface CreateGoalCheckInRequest {
  // The user's own day, so the Sunday rule reads the day they lived rather than the server's.
  localDate: string;
  note?: string | null;
  // The progress field's value, saved as a Reading on `localDate`.
  reading?: { value: number; right?: number | null } | null;
  direction?: GoalDirection | null;
}

export interface CloseGoalRequest {
  status: Exclude<GoalStatus, 'active'>;
  note: string;
}

// The goals On home, in order. Sending fewer than before takes the rest off home.
export interface SetGoalHomeRequest {
  goalIds: number[];
}

export interface GoalsResponse {
  goals: GoalWithMilestones[];
}

export interface GoalResponse {
  goal: GoalDetail;
}

export interface GoalMilestoneResponse {
  milestone: GoalMilestone;
}

export interface GoalCheckInResponse {
  checkIn: GoalCheckIn;
}

// What the Goals rail link and the home band read. `openCheckInCount` is the active goals with
// no check-in since the most recent Sunday on or before `asOf`, so it resets each Sunday and
// can never exceed the number of active goals.
export interface GoalSummaryResponse {
  homeGoals: GoalWithMilestones[];
  openCheckInCount: number;
  // The same goals, by id, for the Sunday check-in to walk one at a time.
  openCheckInGoalIds: number[];
  hasAnyGoals: boolean;
}

// Workouts (CONTEXT.md, Workouts). An Exercise's kind is made from the Tracker field kinds
// (ADR 0020): the weight is a `number` in lb, reps are a `count`, a hold is a `duration` in
// seconds, and an Exercise done one side at a time carries a `pair` - left and right.
export const EXERCISE_KINDS = ['weight and reps', 'reps', 'hold'] as const;

export type ExerciseKind = (typeof EXERCISE_KINDS)[number];

// A rep range, or a seconds range for a hold. Equal ends are a single target ("5").
export interface ExerciseRange {
  min: number;
  max: number;
}

export const MUSCLES = [
  { id: 'traps', name: 'Traps' },
  { id: 'chest', name: 'Chest' },
  { id: 'front-shoulders', name: 'Front shoulders' },
  { id: 'side-shoulders', name: 'Side shoulders' },
  { id: 'rear-shoulders', name: 'Rear shoulders' },
  { id: 'biceps', name: 'Biceps' },
  { id: 'triceps', name: 'Triceps' },
  { id: 'forearms', name: 'Forearms' },
  { id: 'upper-back', name: 'Upper back' },
  { id: 'lats', name: 'Lats' },
  { id: 'abs', name: 'Abs' },
  { id: 'obliques', name: 'Obliques' },
  { id: 'lower-back', name: 'Lower back' },
  { id: 'hip-flexors', name: 'Hip flexors' },
  { id: 'glutes', name: 'Glutes' },
  { id: 'abductors', name: 'Abductors', hint: 'outer hip' },
  { id: 'adductors', name: 'Adductors', hint: 'inner thigh' },
  { id: 'quads', name: 'Quads' },
  { id: 'hamstrings', name: 'Hamstrings' },
  { id: 'calves', name: 'Calves' },
  { id: 'shins', name: 'Shins', hint: 'tibialis' },
] as const;

export type MuscleId = (typeof MUSCLES)[number]['id'];

// The named sections of a Muscle, such as the heads of the triceps (CONTEXT.md, Part). Each
// split Muscle lists its parts in the order chips and saves use; a Muscle id on its own means
// all its parts.
export const MUSCLE_PARTS = {
  chest: [
    { id: 'chest-upper', name: 'Upper chest' },
    { id: 'chest-middle', name: 'Middle chest' },
    { id: 'chest-lower', name: 'Lower chest' },
  ],
  biceps: [
    { id: 'biceps-long', name: 'Biceps long head', hint: 'outer' },
    { id: 'biceps-short', name: 'Biceps short head', hint: 'inner' },
  ],
  triceps: [
    { id: 'triceps-long', name: 'Triceps long head' },
    { id: 'triceps-lateral', name: 'Triceps lateral head' },
    { id: 'triceps-medial', name: 'Triceps medial head' },
  ],
  traps: [
    { id: 'traps-upper', name: 'Upper traps' },
    { id: 'traps-middle', name: 'Middle traps' },
    { id: 'traps-lower', name: 'Lower traps' },
  ],
  glutes: [
    { id: 'glutes-max', name: 'Gluteus maximus' },
    { id: 'glutes-medius', name: 'Gluteus medius', hint: 'upper glute' },
  ],
  quads: [
    { id: 'quads-rectus', name: 'Rectus femoris', hint: 'middle quad' },
    { id: 'quads-outer', name: 'Outer quad' },
    { id: 'quads-inner', name: 'Inner quad' },
  ],
  calves: [
    { id: 'calves-gastroc', name: 'Gastrocnemius', hint: 'upper calf' },
    { id: 'calves-soleus', name: 'Soleus', hint: 'lower calf' },
  ],
  hamstrings: [
    { id: 'hamstrings-outer', name: 'Outer hamstring', hint: 'biceps femoris' },
    { id: 'hamstrings-inner', name: 'Inner hamstrings', hint: 'semitendinosus' },
  ],
  forearms: [
    { id: 'forearms-flexors', name: 'Forearm flexors', hint: 'palm side' },
    { id: 'forearms-extensors', name: 'Forearm extensors', hint: 'back of the forearm' },
  ],
  abs: [
    { id: 'abs-upper', name: 'Upper abs' },
    { id: 'abs-lower', name: 'Lower abs' },
  ],
} as const;

export type SplitMuscleId = keyof typeof MUSCLE_PARTS;

export type MusclePartId = (typeof MUSCLE_PARTS)[SplitMuscleId][number]['id'];

// What a Workouts figure draws and an Exercise saves: a whole Muscle or one of its parts.
export type MuscleArea = MuscleId | MusclePartId;

// The muscles an Exercise works hardest, and the ones that only help (CONTEXT.md, Workouts).
// A Muscle id means all of its parts; a part id means that part alone.
export interface ExerciseMuscles {
  main: MuscleArea[];
  helps: MuscleArea[];
}

export interface Exercise {
  id: number;
  name: string;
  kind: ExerciseKind;
  // Sets of a two-sided Exercise, or the left side's sets when `oneSideAtATime`.
  sets: number;
  // The right side's sets, which may differ from the left; null unless `oneSideAtATime`.
  setsRight: number | null;
  oneSideAtATime: boolean;
  range: ExerciseRange;
  // Pounds. Null is asked the first time the Exercise is done. Always null for a hold or reps.
  weight: number | null;
  // Dumbbells: the weight is per hand.
  weightIsEach: boolean;
  // Pounds the user is working towards, drawn as a dashed line on the progress graph. Null for none.
  targetWeight: number | null;
  note: string | null;
  goesUpOnItsOwn: boolean;
  // Null until set; the client then falls back to its starter list by name.
  muscles: ExerciseMuscles | null;
}

export interface ExerciseInput {
  name: string;
  kind: ExerciseKind;
  sets: number;
  setsRight?: number | null;
  oneSideAtATime?: boolean;
  range: ExerciseRange;
  weight?: number | null;
  weightIsEach?: boolean;
  targetWeight?: number | null;
  note?: string | null;
  goesUpOnItsOwn?: boolean;
  muscles?: ExerciseMuscles | null;
}

export type UpdateExerciseRequest = Partial<ExerciseInput>;

export interface RoutineSlot {
  id: number;
  exerciseId: number;
}

export interface Routine {
  id: number;
  name: string;
  slots: RoutineSlot[];
}

// Routines are in turn order; there is no weekday.
export interface WorkoutPlan {
  exercises: Exercise[];
  routines: Routine[];
}

export interface WorkoutPlanResponse {
  plan: WorkoutPlan;
}

export interface CreateRoutineRequest {
  name: string;
}

export type UpdateRoutineRequest = CreateRoutineRequest;

export interface SlotRequest {
  exerciseId: number;
}

export interface OrderRequest {
  ids: number[];
}

// The shape of a plan file: rep or seconds ranges are written "5" or "8-10".
export interface PlanFileExercise {
  name: string;
  kind: ExerciseKind;
  sets?: number;
  setsLeft?: number;
  setsRight?: number;
  oneSideAtATime?: boolean;
  reps?: string;
  seconds?: string;
  weight?: number | null;
  weightIsEach?: boolean;
  note?: string;
  goesUpOnItsOwn?: boolean;
}

export interface PlanFileSlot {
  exercise: PlanFileExercise;
}

export interface PlanFile {
  routines: { name: string; slots: PlanFileSlot[] }[];
}

// Workouts: logging (CONTEXT.md, Workouts). A Workout is one performed session of a Routine.
export type WorkoutSide = 'both' | 'left' | 'right';

export const WORKOUT_SIDES: readonly WorkoutSide[] = ['both', 'left', 'right'];

// What the phone sends for one set, or one half of a one-side set, and again whenever the set
// changes. `clientId` is made on the phone; the server keeps one row per id. `reps` is seconds
// for a hold and null once the set is emptied. Times are ISO strings from the phone's clock.
export interface WorkoutSetRequest {
  clientId: string;
  workout: { clientId: string; routineId: number | null; startedAt: string };
  exerciseId: number;
  setNumber: number;
  side: WorkoutSide;
  reps: number | null;
  weight: number | null;
  loggedAt: string;
}

export interface SavedWorkoutSet {
  clientId: string;
  exerciseId: number;
  setNumber: number;
  side: WorkoutSide;
  reps: number;
  weight: number | null;
  loggedAt: string;
}

export interface OpenWorkout {
  clientId: string;
  routineId: number | null;
  startedAt: string;
  sets: SavedWorkoutSet[];
}

export interface WorkoutStateResponse {
  // The Routine whose turn it is, null with no Routines.
  nextRoutineId: number | null;
  open: OpenWorkout | null;
}

// What a finished workout did to an Exercise's weight. `add-load` is a lift that does not go up
// on its own reaching the top of its range, where the user sets the next weight.
export type WeightOutcome = 'up' | 'kept' | 'lighter' | 'add-load' | 'none';

export interface WorkoutSummaryLine {
  exerciseId: number;
  name: string;
  // Every set the Exercise has, in order, with null reps for one left empty; the weight is the
  // one the set was done at.
  sets: { side: WorkoutSide; reps: number | null; weight: number | null }[];
  outcome: WeightOutcome;
  // Today's weight: the lift's last set in set order, or the plan's when no set has one.
  weight: number | null;
  // The plan's weight when it differs from today's, else the same number.
  planWeight: number | null;
  nextWeight: number | null;
}

export interface WorkoutSummaryResponse {
  lines: WorkoutSummaryLine[];
}

export interface FinishWorkoutRequest {
  // The new weight the user chose for a lift that said add-load, by Exercise id.
  newWeights?: Record<number, number>;
}

// Workouts: history. Progress only (ADR 0019): a finished Workout and what was done in it, with
// no streaks, gaps or lateness.
export interface WorkoutHistoryLine {
  exerciseId: number | null;
  name: string;
  // The first logged set's weight, null for a hold or an Exercise with no weight. This client reads
  // each set's; a client from before per-set weights reads this one, and the service worker keeps
  // such a client running until the app is closed (docs/offline.md).
  weight: number | null;
  // Dumbbells: the weight is per hand. False once the Exercise is deleted.
  weightIsEach: boolean;
  // Null once the Exercise is deleted; a `reps` line with no weight reads "bodyweight".
  kind: ExerciseKind | null;
  // Only the sets done, in order; a set left empty is not listed.
  // Each set carries the weight it was done at, null for a hold or an Exercise with no weight.
  sets: { side: WorkoutSide; reps: number; weight: number | null }[];
}

export interface WorkoutHistoryCard {
  clientId: string;
  // Null once the Routine is deleted.
  routineName: string | null;
  // When the Workout began on the phone, so one left open and finished on a later day still
  // reads as the day it was done.
  startedAt: string;
  lines: WorkoutHistoryLine[];
}

export interface WorkoutHistoryResponse {
  workouts: WorkoutHistoryCard[];
}

export interface ExerciseWeightEntry {
  clientId: string;
  startedAt: string;
  // The day's first weight, for a client from before per-set weights, as on WorkoutHistoryLine.
  weight: number;
  // Every weight of the day, in the order done.
  weights: number[];
}

export interface ExerciseWeightsResponse {
  entries: ExerciseWeightEntry[];
}

// One finished workout's done sets of an Exercise, for its progress graph.
export interface ExerciseProgressEntry {
  clientId: string;
  startedAt: string;
  sets: { side: WorkoutSide; reps: number; weight: number | null }[];
}

// Oldest first, so the graph reads left to right.
export interface ExerciseProgressResponse {
  entries: ExerciseProgressEntry[];
}
