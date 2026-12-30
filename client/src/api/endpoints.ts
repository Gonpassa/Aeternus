export const endpoints = {
  health: '/health',
  auth: {
    register: '/auth/register',
    login: '/auth/login',
    logout: '/auth/logout',
    me: '/auth/me',
  },
  journal: {
    entries: '/journal/entries',
    entry: (id: number) => `/journal/entries/${id}`,
    entryByDate: (date: string) => `/journal/entries/by-date/${date}`,
    entriesByRange: '/journal/entries/by-range',
    summary: '/journal/entries/summary',
  },
  dreams: '/dreams',
  dreamsSummary: '/dreams/summary',
  dream: (id: number) => `/dreams/${id}`,
  dreamAnchors: (id: number) => `/dreams/${id}/anchors`,
  dreamAnalysisPasses: (id: number) => `/dreams/${id}/analysis-passes`,
  anchor: (id: number) => `/anchors/${id}`,
  anchorEmotionalBeats: (id: number) => `/anchors/${id}/emotional-beats`,
  anchorSymbols: (id: number) => `/anchors/${id}/symbols`,
  anchorAssociations: (id: number) => `/anchors/${id}/associations`,
  emotionalBeat: (id: number) => `/emotional-beats/${id}`,
  symbols: '/symbols',
  symbolAttachment: (id: number) => `/symbol-attachments/${id}`,
  association: (id: number) => `/associations/${id}`,
  sources: '/sources',
  source: (id: number) => `/sources/${id}`,
  sourceNotes: (id: number) => `/sources/${id}/notes`,
  // Correcting or deleting a filed note is addressed by the note's own id: capture needs a
  // Source open, a correction needs only the note (#83).
  note: (id: number) => `/notes/${id}`,
  permanentNotes: '/notes/permanent',
  noteConnections: (id: number) => `/notes/${id}/connections`,
  // The Topic vocabulary, read for the autocomplete that creates Topics by typing a name and
  // for the Topic index, which is the same list read for its carrier counts.
  topics: '/topics',
  // A Topic's own address: the view it is browsed in, the rename that is also the merge, and
  // the deletion that detaches it from every carrier (#88).
  topic: (id: number) => `/topics/${id}`,
  // The notes sharing a Topic with one note: the link panel's middle tier (#87).
  topicRelatedNotes: (id: number) => `/notes/${id}/topic-notes`,
  // The browsable panel's two tiers, keyed on the note being linked from rather than on a
  // Source, so Review asks the same question without a fork (#85).
  noteLinkTargets: '/notes/link-targets',
  // A Link belongs to neither of its ends - it is a relation between two notes, made and
  // unmade from either side (ADR 0013) - so it has a resource of its own.
  // Review is the module's other page, and its queue belongs to the whole corpus rather than
  // to any one note or Source, so it has a resource of its own. `dueCount` is read apart from
  // the queue because the rail badge carries it on every page.
  review: {
    queue: '/review/queue',
    dueCount: '/review/due-count',
    answers: '/review/answers',
  },
  // Goals: the summary and the home order are read and written apart from any one goal, so they
  // are not addressed as /goals/:id. A check-in has no address of its own - it is appended
  // under its goal and never changed (ADR 0019).
  goals: '/goals',
  goalsSummary: '/goals/summary',
  goalsHome: '/goals/home',
  goal: (id: number) => `/goals/${id}`,
  goalStatus: (id: number) => `/goals/${id}/status`,
  goalMilestones: (id: number) => `/goals/${id}/milestones`,
  goalMilestone: (goalId: number, milestoneId: number) =>
    `/goals/${goalId}/milestones/${milestoneId}`,
  goalLinks: (id: number) => `/goals/${id}/links`,
  goalFiles: (id: number) => `/goals/${id}/files`,
  goalFile: (goalId: number, attachmentId: number) => `/goals/${goalId}/files/${attachmentId}`,
  goalAttachment: (goalId: number, attachmentId: number) =>
    `/goals/${goalId}/attachments/${attachmentId}`,
  goalCheckIns: (id: number) => `/goals/${id}/check-ins`,
  goalTracker: (goalId: number, trackerId: number) => `/goals/${goalId}/trackers/${trackerId}`,
  goalReadings: (goalId: number, trackerId: number) =>
    `/goals/${goalId}/trackers/${trackerId}/readings`,
  goalReading: (goalId: number, trackerId: number, readingId: number) =>
    `/goals/${goalId}/trackers/${trackerId}/readings/${readingId}`,
  // Workouts: every read and write answers with the whole plan, which is small and read as one.
  workoutPlan: '/workouts/plan',
  workoutPlanImport: '/workouts/plan/import',
  workoutExercises: '/workouts/exercises',
  workoutExercise: (id: number) => `/workouts/exercises/${id}`,
  workoutRoutines: '/workouts/routines',
  workoutRoutinesOrder: '/workouts/routines/order',
  workoutRoutine: (id: number) => `/workouts/routines/${id}`,
  workoutSlots: (routineId: number) => `/workouts/routines/${routineId}/slots`,
  workoutSlotsOrder: (routineId: number) => `/workouts/routines/${routineId}/slots/order`,
  workoutSlot: (routineId: number, slotId: number) =>
    `/workouts/routines/${routineId}/slots/${slotId}`,
  workoutState: '/workouts/state',
  workoutHistory: '/workouts/history',
  workoutExerciseWeights: (exerciseId: number) => `/workouts/exercises/${exerciseId}/weights`,
  workoutExerciseProgress: (exerciseId: number) => `/workouts/exercises/${exerciseId}/progress`,
  workoutSets: '/workouts/sets',
  workoutSummary: (clientId: string) => `/workouts/sessions/${clientId}/summary`,
  workoutFinish: (clientId: string) => `/workouts/sessions/${clientId}/finish`,
  workoutSession: (clientId: string) => `/workouts/sessions/${clientId}`,
  links: '/links',
  link: (id: number) => `/links/${id}`,
} as const;
