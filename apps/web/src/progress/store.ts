import { DEFAULT_THRESHOLDS, STATUS_LABEL, TOPIC_STATUSES, type TopicStatus, type WorksheetLevel } from '@study/shared'

/**
 * Progress lives in the browser until Gmail sign-in arrives. The shape mirrors the
 * database tables so a later sync is a straight upload. The status rules here are a
 * TypeScript mirror of compute_topic_status() in the database and must stay in step.
 */
export interface QuestionResult {
  id: string
  skill: string
  gradeBand: '4-5' | '6-7' | '8-9'
  marksScored: number
  marksAvailable: number
  correct: boolean
  /**
   * What the student actually answered, written out as text. Absent on attempts made
   * before this was recorded, and on extended questions, which are self-assessed rather
   * than typed in, so every reader has to cope with it being missing.
   */
  answer?: string
  /** The marker rejected a typed answer and the student counted it as right. */
  claimed?: boolean
  /** Marked by the student against the criteria: an extended answer written on a paper. */
  self?: boolean
}

export interface AttemptRecord {
  id: string
  topicId: string
  /**
   * A review is a "Redo my mistakes" session or a daily recap: it earns XP but never moves a
   * topic's status.
   */
  kind: 'quiz' | 'worksheet' | 'review'
  /**
   * Which kind of review: absent for Redo my mistakes, which came first. A mixed worksheet is
   * one too (WKS-4), and so are a unit test (TOP-3) and a grade 9 set (WKP-5): each counts as a
   * visit to its topics without replacing their quiz in the status rule.
   */
  from?: 'recap' | 'mixed' | 'unit-test' | 'grade-9' | 'challenge'
  /** Sat against the clock (WKP-4), and how long it took, in whole seconds. */
  timed?: { allowedSeconds: number; usedSeconds: number }
  level?: WorksheetLevel
  marksScored: number
  marksAvailable: number
  /** Marks on grade 8 to 9 questions only, for the Mastered rule. */
  grade89Scored?: number
  grade89Available?: number
  markedHow: 'auto' | 'self' | 'mixed'
  completedAt: string
  /** XP earned by this attempt, computed when it was recorded. */
  xp?: number
  /** Per-question results, for strengths and weaknesses by skill. */
  questions?: QuestionResult[]
  /**
   * The seed a worksheet retry drew its generated questions from (WKP-2). The questions are
   * not stored, since the seed rebuilds them exactly; absent when every question was written.
   */
  seed?: string
}

const REVIEW_NAME: Record<NonNullable<AttemptRecord['from']> | 'redo', string> = {
  redo: 'Redo my mistakes', recap: 'Daily recap', mixed: 'Mixed worksheet', 'unit-test': 'Unit test', 'grade-9': 'Grade 9 set', challenge: 'Challenge set',
}

/**
 * What an attempt was, in words: "Quiz", "Core worksheet", "Redo my mistakes". A redo
 * session has no level, and a worksheet saved by an old build may lack one too, so the
 * level is never assumed; the Progress page once crashed on a redo session doing that.
 */
export function attemptName(a: Pick<AttemptRecord, 'kind' | 'level' | 'from'>): string {
  if (a.kind === 'quiz') return 'Quiz'
  if (a.kind === 'review') return REVIEW_NAME[a.from ?? 'redo']
  return a.level ? `${a.level[0]!.toUpperCase()}${a.level.slice(1)} worksheet` : 'Worksheet'
}

export interface LessonRecord {
  topicId: string
  stepIndex: number
  completedAt?: string
  updatedAt: string
}

/**
 * The parts of a topic that produce no attempt and no lesson position.
 *
 * A quiz and a worksheet leave an AttemptRecord because they are marked; a lesson leaves a
 * LessonRecord because it has a place in it. Flashcards, the cheat sheet, the why page and
 * the exam technique page left nothing at all, so a parent looking at Recent work saw an
 * empty list for an evening the student had spent revising. These are that evidence: no
 * score, because there is nothing to score, but a record that it happened.
 */
export interface ActivityRecord {
  id: string
  /**
   * Absent for exam technique, which is one page per subject rather than per topic. It is
   * reached from a topic tile, so a student meets it as part of a topic, but attributing it
   * to whichever topic they happened to come from would be inventing a fact.
   */
  topicId?: string
  subjectId: string
  kind: 'flashcards' | 'cheat-sheet' | 'why' | 'exam-technique'
  at: string
  /** Flashcards only: cards in the deck, and how many turns it took to know them all. */
  cards?: number
  turns?: number
}

/** Every kind of study screen, for time spent. The marked ones and the unmarked ones together. */
export type StudyKind = 'lesson' | 'quiz' | 'worksheet' | 'review' | 'recap' | 'flashcards' | 'cheat-sheet' | 'why' | 'exam-technique' | 'programming'

/** Where a minute of study was spent. `topicId` is absent on the subject-wide exam technique page. */
export interface StudyPlace {
  subjectId: string
  topicId?: string
  kind: StudyKind
}

/**
 * The key a minute is filed under in `time`: day, subject, topic and kind, joined by `|`.
 *
 * A flat map of numbers rather than a list of sessions, for the same reason `minutes` is one:
 * two devices merge by taking the larger count per key, which cannot double a session that
 * both copies already hold. None of the four parts can contain a `|` — days are ISO dates,
 * ids are kebab case and kinds are fixed words.
 */
export function timeKey(day: string, place: StudyPlace): string {
  return `${day}|${place.subjectId}|${place.topicId ?? ''}|${place.kind}`
}

export function parseTimeKey(key: string): StudyPlace & { day: string } {
  const [day = '', subjectId = '', topicId = '', kind = ''] = key.split('|')
  return { day, subjectId, topicId: topicId || undefined, kind: kind as StudyKind }
}

/**
 * The good deed for one day: which one was shown, and, once the student has been asked,
 * whether it was done. Only a deed that was shown is ever asked about, so `seen` is
 * written when the card first appears and the answer comes later, that evening or the
 * next morning.
 */
export interface DeedRecord {
  id: string
  /** ISO time the card was first shown that day. */
  seen: string
  /** Whether it was done; absent until the student answers. */
  done?: boolean
  answeredAt?: string
}

/**
 * A board past paper the student sat and marked themselves (section 14, box 6): the score is
 * theirs, from the board's mark scheme; the grade is read from the board's boundaries when the
 * page shows it, so a correction to a boundary never needs a migration.
 */
export interface PastPaperLog {
  id: string
  subjectId: string
  /** The series and paper ids in the past paper index: "2024-06", "1H". */
  seriesId: string
  paperId: string
  score: number
  /** ISO time it was logged. */
  at: string
  /** Taken back: kept, so a device that still has it does not bring it back. */
  removed?: boolean
}

/**
 * A C# programming task the student marked (section 17): the letters of the scheme they ticked,
 * whether their program gave every row of the hand-check table, the score that makes, and the
 * examiner-report mistakes they said they made. Each marking is its own entry, oldest first, so
 * the page can show the latest score and count mistakes across tasks.
 */
export interface ProgrammingLog {
  id: string
  taskId: string
  /** The task's home topic, for minutes and the parent's view. */
  topicId: string
  ticked: string[]
  worked: boolean
  score: number
  marks: number
  mistakes: string[]
  /** ISO time it was marked. */
  at: string
  /** Taken back: kept, so a device that still has it does not bring it back. */
  removed?: boolean
}

export interface ProgressState {
  attempts: AttemptRecord[]
  lessons: Record<string, LessonRecord>
  /** Revision that produces no mark: flashcards, cheat sheet, why, exam technique. */
  activities: ActivityRecord[]
  /** Study minutes per calendar day, ISO date keys. */
  minutes: Record<string, number>
  /**
   * The same minutes, filed by where they were spent: see `timeKey`. Recorded since 23
   * September 2026, so a day before that has minutes and no `time`, and every reader has to
   * treat the difference as study that was not split rather than as study that did not
   * happen.
   */
  time: Record<string, number>
  /**
   * Daily goal in minutes; a day off has none. Until 6 October 2026 the goal was weekly
   * (`goalMinutes`, 180 by default), which the student was not reaching: a week is too far
   * off to aim at on a Monday. `fromStored` turns a weekly goal into a daily one.
   */
  dailyGoalMinutes: number
  /** ISO dates marked as days off; they do not break the streak. */
  daysOff: string[]
  /** Badge id to the ISO time it was earned. */
  badges: Record<string, string>
  /**
   * Milestones (MTV-3) to the ISO time they were reached: `mastered:<topicId>` when a topic
   * reaches Mastered, `unit:<subjectId>/<unitId>` when every topic in a unit is Secure or
   * better. Recorded once, the first time, so a topic that fades and comes back is not
   * celebrated twice.
   */
  milestones: Record<string, string>
  /** The good deed of each day the student saw one, by ISO date. */
  deeds: Record<string, DeedRecord>
  /** The student's own answers from first-run setup (UXI-10); every field optional. */
  profile: Profile
  /**
   * The grade the student is aiming at in each subject (LRN-6, MTV-2), with when it was set,
   * so two devices keep the later choice. A subject with no entry aims at grade 9 (`targetFor`).
   */
  targets: Record<string, TargetGrade>
  /** Board past papers the student has logged a score for (box 6), oldest first. */
  pastPapers: PastPaperLog[]
  /** C# programming tasks the student has marked (section 17), oldest first. */
  programming: ProgrammingLog[]
}

export interface TargetGrade {
  /** A GCSE grade, 4 to 9. */
  grade: number
  at: string
  /** Cleared: kept, rather than deleted, so a device that still has the old target loses to it. */
  cleared?: boolean
}

export const TARGET_GRADES = [4, 5, 6, 7, 8, 9] as const

/** Every subject aims at grade 9 until the student picks another target (owner's choice, 12 November 2026). */
export const DEFAULT_TARGET = 9

/** The subject's target grade: the one the student set, or grade 9. */
export function targetFor(state: ProgressState, subjectId: string): number {
  const t = state.targets[subjectId]
  return t && !t.cleared ? t.grade : DEFAULT_TARGET
}

/** Sets or, with undefined, clears the target grade for a subject. */
export function setTarget(subjectId: string, grade: number | undefined) {
  const state = read()
  const at = new Date().toISOString()
  state.targets = { ...state.targets, [subjectId]: grade === undefined ? { grade: state.targets[subjectId]?.grade ?? 0, at, cleared: true } : { grade, at } }
  write(state)
}

/**
 * What the student tells the app about themselves: their school year. The plan puts that
 * year's topics first and each subject's map opens on it. `setupAt` records that setup was
 * done (or skipped), so it is offered once.
 *
 * Until 1 October 2026 it also held the subjects they take, which narrowed the plan and the
 * map on Home. The owner found the choice not useful for now, so it went; `read` drops a
 * list saved before then, so it cannot narrow anything if the choice ever comes back.
 */
export interface Profile {
  year?: 9 | 10 | 11
  setupAt?: string
}

export function setProfile(profile: Profile) {
  const state = read()
  state.profile = { ...profile, setupAt: profile.setupAt ?? new Date().toISOString() }
  write(state)
}

/** A profile saved before 1 October 2026 may carry a `subjects` list; see Profile. */
export function withoutSubjects(profile: Profile | undefined): Profile {
  if (!profile || !('subjects' in profile)) return profile ?? {}
  const rest: Profile & { subjects?: unknown } = { ...profile }
  delete rest.subjects
  return rest
}

export const DEFAULT_DAILY_GOAL = 25
/** The weekly goal every state carried before the goal became daily. */
const OLD_DEFAULT_WEEKLY_GOAL = 180
const clampDailyGoal = (m: number) => Math.max(10, Math.min(240, Math.round(m)))

export function emptyState(): ProgressState {
  return { attempts: [], lessons: {}, activities: [], minutes: {}, time: {}, dailyGoalMinutes: DEFAULT_DAILY_GOAL, daysOff: [], badges: {}, milestones: {}, deeds: {}, profile: {}, targets: {}, pastPapers: [], programming: [] }
}

/**
 * A saved state, from this device or the account, in today's shape: fields added since it
 * was written are filled in, and a weekly goal becomes a daily one. The old default of 180
 * becomes the new default; a goal the student chose is a seventh of it, to the nearest 5.
 */
export function fromStored(stored: Partial<ProgressState> & { goalMinutes?: number }): ProgressState {
  const { goalMinutes: weekly, ...rest } = stored
  const daily = typeof rest.dailyGoalMinutes === 'number' ? clampDailyGoal(rest.dailyGoalMinutes)
    : typeof weekly === 'number' && weekly !== OLD_DEFAULT_WEEKLY_GOAL ? clampDailyGoal(Math.round(weekly / 35) * 5)
    : DEFAULT_DAILY_GOAL
  return {
    ...emptyState(), ...rest,
    // A state written before these existed has none, and every reader iterates them.
    activities: rest.activities ?? [], time: rest.time ?? {}, milestones: rest.milestones ?? {}, deeds: rest.deeds ?? {}, targets: rest.targets ?? {}, pastPapers: rest.pastPapers ?? [], programming: rest.programming ?? [],
    dailyGoalMinutes: daily,
    profile: withoutSubjects(rest.profile),
  }
}

const KEY = 'study-companion.progress.v1'

function read(): ProgressState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return fromStored(JSON.parse(raw) as Partial<ProgressState>)
  } catch {
    // storage unavailable or corrupt: start clean
  }
  return emptyState()
}

function write(state: ProgressState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // storage unavailable: progress is lost on reload, the app still works
  }
  listeners.forEach((fn) => fn())
}

const listeners = new Set<() => void>()
export function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getState(): ProgressState {
  return read()
}

export function recordAttempt(attempt: AttemptRecord) {
  const state = read()
  state.attempts = [...state.attempts.filter((a) => a.id !== attempt.id), attempt]
  write(state)
}

/**
 * Records a piece of unmarked revision, at most once per topic, kind and day.
 *
 * Without the collapse a student flicking back to a cheat sheet four times in an evening
 * would push everything else out of a ten-item feed. A parent wants to know the sheet was
 * used that day, not how many times the tab was reopened.
 */
export function recordActivity(
  where: { subjectId: string; topicId?: string },
  kind: ActivityRecord['kind'],
  extra: { cards?: number; turns?: number } = {},
) {
  const state = read()
  const id = `${where.topicId ?? where.subjectId}:${kind}:${isoDate()}`
  const existing = state.activities.find((a) => a.id === id)
  state.activities = [
    ...state.activities.filter((a) => a.id !== id),
    // Keep the largest deck run of the day rather than the last, so a full run is not
    // hidden by a two-card glance at it afterwards.
    {
      id, topicId: where.topicId, subjectId: where.subjectId, kind, at: new Date().toISOString(),
      cards: Math.max(extra.cards ?? 0, existing?.cards ?? 0) || undefined,
      turns: Math.max(extra.turns ?? 0, existing?.turns ?? 0) || undefined,
    },
  ]
  write(state)
}

export function saveLessonPosition(topicId: string, stepIndex: number, completed = false) {
  const state = read()
  const existing = state.lessons[topicId]
  state.lessons[topicId] = {
    topicId,
    stepIndex,
    completedAt: completed ? new Date().toISOString() : existing?.completedAt,
    updatedAt: new Date().toISOString(),
  }
  write(state)
}

/** Records milestones not reached before and returns those, for the screen to celebrate. */
export function recordMilestones(ids: string[]): string[] {
  const state = read()
  const fresh = ids.filter((id) => !state.milestones[id])
  if (fresh.length === 0) return []
  const now = new Date().toISOString()
  for (const id of fresh) state.milestones[id] = now
  write(state)
  return fresh
}

/** Records that the day's deed was shown, once: a second look the same day changes nothing. */
export function noteDeedSeen(day: string, id: string) {
  const state = read()
  if (state.deeds[day]) return
  state.deeds[day] = { id, seen: new Date().toISOString() }
  write(state)
}

/** The student's answer to "did you do it?", for the deed shown on `day`. */
export function answerDeed(day: string, id: string, done: boolean) {
  const state = read()
  const now = new Date().toISOString()
  state.deeds[day] = { id, seen: state.deeds[day]?.seen ?? now, done, answeredAt: now }
  write(state)
}

export function awardBadges(ids: string[]): string[] {
  const state = read()
  const fresh = ids.filter((id) => !state.badges[id])
  if (fresh.length === 0) return []
  const now = new Date().toISOString()
  for (const id of fresh) state.badges[id] = now
  write(state)
  return fresh
}

/** Replaces the whole state, used when the account's synced copy is merged in. */
export function replaceState(state: ProgressState) {
  write({ ...emptyState(), ...state })
}

export function clearProgress() {
  write(emptyState())
}

/**
 * The state with the given topics forgotten: their attempts, their place in the lesson, and
 * the revision recorded against them.
 *
 * Study minutes, the daily goal, days off and badges are deliberately untouched. None of
 * them belongs to a topic — the minutes were still studied and the streak was still kept —
 * so resetting one topic must not cost a student a streak they earned.
 *
 * Pure, like evidenceFor, so it can be tested without a browser's localStorage.
 */
export function withoutTopics(state: ProgressState, topicIds: string[]): ProgressState {
  const wanted = new Set(topicIds)
  if (!wanted.size) return state
  return {
    ...state,
    attempts: state.attempts.filter((a) => !wanted.has(a.topicId)),
    lessons: Object.fromEntries(Object.entries(state.lessons).filter(([id]) => !wanted.has(id))),
    // A subject-wide activity has no topic and survives: resetting one topic did not undo it.
    activities: state.activities.filter((a) => !a.topicId || !wanted.has(a.topicId)),
  }
}

/** Forgets the given topics, leaving minutes, goal, days off and badges alone. */
export function clearTopicProgress(topicIds: string[]): void {
  if (!topicIds.length) return
  write(withoutTopics(read(), topicIds))
}

/** Local calendar date as YYYY-MM-DD. */
export function isoDate(d = new Date()): string {
  const off = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - off).toISOString().slice(0, 10)
}

/**
 * Adds study time to the day, and, when the screen knows where it is, to that place too.
 * The daily total is still kept on its own because the daily goal and every chart read it,
 * and because minutes recorded before places existed are only in it.
 */
export function addStudyMinutes(minutes: number, day = isoDate(), place?: StudyPlace) {
  const state = read()
  state.minutes[day] = (state.minutes[day] ?? 0) + minutes
  if (place) {
    const key = timeKey(day, place)
    state.time[key] = (state.time[key] ?? 0) + minutes
  }
  write(state)
}

/** Logs a score on a board past paper (box 6). */
export function logPastPaper(entry: Omit<PastPaperLog, 'id' | 'at'>, at = new Date().toISOString()): PastPaperLog {
  const log: PastPaperLog = { ...entry, id: crypto.randomUUID(), at }
  const state = getState()
  replaceState({ ...state, pastPapers: [...state.pastPapers, log] })
  return log
}

/** Takes a logged past paper score back; it stays, marked, so a merge does not restore it. */
export function removePastPaper(id: string) {
  const state = getState()
  replaceState({ ...state, pastPapers: state.pastPapers.map((x) => (x.id === id ? { ...x, removed: true } : x)) })
}

/** Records a marked programming task (section 17). */
export function logProgramming(entry: Omit<ProgrammingLog, 'id' | 'at'>, at = new Date().toISOString()): ProgrammingLog {
  const log: ProgrammingLog = { ...entry, id: crypto.randomUUID(), at }
  const state = getState()
  replaceState({ ...state, programming: [...state.programming, log] })
  return log
}

/** Takes a marking back; it stays, marked, so a merge does not restore it. */
export function removeProgramming(id: string) {
  const state = getState()
  replaceState({ ...state, programming: state.programming.map((x) => (x.id === id ? { ...x, removed: true } : x)) })
}

export function setDailyGoal(minutes: number) {
  const state = read()
  state.dailyGoalMinutes = clampDailyGoal(minutes)
  write(state)
}

export function toggleDayOff(day: string) {
  const state = read()
  state.daysOff = state.daysOff.includes(day) ? state.daysOff.filter((d) => d !== day) : [...state.daysOff, day]
  write(state)
}

/** Monday to Sunday containing `day`, as ISO dates. */
export function weekDays(day = isoDate()): string[] {
  const d = new Date(day + 'T12:00:00')
  const monday = new Date(d)
  monday.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(monday)
    x.setDate(monday.getDate() + i)
    return isoDate(x)
  })
}

export function weekMinutes(state: ProgressState, day = isoDate()): number {
  return weekDays(day).reduce((sum, d) => sum + (state.minutes[d] ?? 0), 0)
}

/** Whether the day's minutes reached the daily goal. A day off can still reach it. */
export function goalMet(state: ProgressState, day: string): boolean {
  return (state.minutes[day] ?? 0) >= state.dailyGoalMinutes
}

/**
 * Days of the week so far on which the goal was met, out of the days that had one; `week`
 * names another week, for a chart of weeks gone by.
 *
 * A day off has no goal, so it counts only if the goal was met anyway. Today counts once it
 * is met and not before: at breakfast the day is not yet missed, and "1 of 3" on a
 * Wednesday morning would read as a failure the student has had no chance to avoid. Days
 * before the first study ever recorded have no goal either, so the weeks before the app was
 * opened do not chart as weeks missed.
 */
export function goalDays(state: ProgressState, today = isoDate(), week = weekDays(today)): { met: number; of: number } {
  const off = new Set(state.daysOff)
  const first = Object.keys(state.minutes).filter((d) => (state.minutes[d] ?? 0) > 0).sort()[0]
  let met = 0, of = 0
  for (const d of week) {
    if (d > today) break
    if (!first || d < first) continue
    const hit = goalMet(state, d)
    if (hit) met++
    if (hit || (d < today && !off.has(d))) of++
  }
  return { met, of }
}

/** Days with a completed activity, counting back from today; days off are skipped, not broken on. */
export function streakDays(state: ProgressState, today = isoDate()): number {
  const active = new Set<string>()
  for (const a of state.attempts) active.add(a.completedAt.slice(0, 10))
  for (const l of Object.values(state.lessons)) if (l.completedAt) active.add(l.completedAt.slice(0, 10))
  const off = new Set(state.daysOff)
  let streak = 0
  const d = new Date(today + 'T12:00:00')
  // today counts if active; if not, the streak is still alive until tomorrow
  if (!active.has(isoDate(d))) d.setDate(d.getDate() - 1)
  for (let i = 0; i < 366; i++) {
    const key = isoDate(d)
    if (active.has(key)) streak++
    else if (!off.has(key)) break
    d.setDate(d.getDate() - 1)
  }
  return streak
}

function latest(attempts: AttemptRecord[], topicId: string, kind: 'quiz' | 'worksheet', level?: WorksheetLevel) {
  return attempts
    .filter((a) => a.topicId === topicId && a.kind === kind && (level ? a.level === level : true))
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0]
}

const pct = (a?: AttemptRecord) => (a && a.marksAvailable > 0 ? (100 * a.marksScored) / a.marksAvailable : undefined)

export interface TopicEvidence {
  status: TopicStatus
  /** The status the scores earned, before decay; set only when decay lowered it. */
  decayedFrom?: TopicStatus
  /** Whole weeks since the topic was last touched (an attempt or lesson progress). */
  idleWeeks?: number
  lessonDone: boolean
  quizPct?: number
  quiz89Pct?: number
  higherPct?: number
  advancedPct?: number
}

/** Mirrors compute_topic_status() in supabase/migrations/20260902000003_activity_progress.sql. */
/** When the student last did anything on the topic: an attempt, or a step of its lesson. */
export function lastActivity(topicId: string, state: ProgressState): Date | undefined {
  const times = [...state.attempts.filter((a) => a.topicId === topicId).map((a) => a.completedAt), state.lessons[topicId]?.updatedAt].filter(Boolean) as string[]
  return times.length ? new Date(times.sort().at(-1)!) : undefined
}

/**
 * PRD section 6: Grade 9 ready decays to Secure, and Secure to Developing, when a topic has
 * not been revisited for six weeks. apply_decay() does this nightly in the database, one step
 * per six idle weeks, never below Developing. The app keeps progress in the browser, where no
 * job runs, so the same rule is applied when the status is read. Before this, a topic stayed
 * Secure forever and the six weeks only drove a recap suggestion.
 */
function decay(status: TopicStatus, idleWeeks: number): TopicStatus {
  const steps = Math.floor(idleWeeks / DEFAULT_THRESHOLDS.decayAfterWeeks)
  if (steps < 1 || (status !== 'secure' && status !== 'grade-9-ready')) return status
  const floor = TOPIC_STATUSES.indexOf('developing')
  return TOPIC_STATUSES[Math.max(floor, TOPIC_STATUSES.indexOf(status) - steps)]!
}

/** Why a status is lower than the scores earned, in the student's terms, or nothing. */
export function decayNote(e: TopicEvidence): string | undefined {
  if (!e.decayedFrom || e.idleWeeks === undefined) return undefined
  return `Was ${STATUS_LABEL[e.decayedFrom]}, but not visited for ${e.idleWeeks} weeks. A quiz brings it back.`
}

export function evidenceFor(topicId: string, state: ProgressState = read(), now: Date = new Date()): TopicEvidence {
  const t = DEFAULT_THRESHOLDS
  const quiz = latest(state.attempts, topicId, 'quiz')
  const quizPct = pct(quiz)
  const quiz89Pct =
    quiz && quiz.grade89Available && quiz.grade89Available > 0 ? (100 * (quiz.grade89Scored ?? 0)) / quiz.grade89Available : undefined
  const higherPct = pct(latest(state.attempts, topicId, 'worksheet', 'higher'))
  const advancedPct = pct(latest(state.attempts, topicId, 'worksheet', 'advanced'))
  const lessonDone = Boolean(state.lessons[topicId]?.completedAt)

  let status: TopicStatus = 'not-secure'
  if (
    quizPct !== undefined &&
    quizPct >= t.grade9QuizMin &&
    (quiz89Pct ?? quizPct) >= t.grade9QuizMin &&
    advancedPct !== undefined &&
    advancedPct >= t.grade9AdvancedWorksheetMin
  ) {
    status = 'grade-9-ready'
  } else if (quizPct !== undefined && quizPct >= t.secureQuizMin && higherPct !== undefined && higherPct >= t.secureHigherWorksheetMin) {
    status = 'secure'
  } else if ((quizPct !== undefined && quizPct >= t.developingQuizMin) || (quizPct === undefined && lessonDone)) {
    status = 'developing'
  }
  const last = lastActivity(topicId, state)
  const idleWeeks = last ? Math.max(0, Math.floor((now.getTime() - last.getTime()) / (7 * 86400000))) : undefined
  const decayed = idleWeeks === undefined ? status : decay(status, idleWeeks)
  return {
    status: decayed,
    ...(decayed !== status ? { decayedFrom: status } : {}),
    ...(idleWeeks !== undefined ? { idleWeeks } : {}),
    lessonDone, quizPct, quiz89Pct, higherPct, advancedPct,
  }
}
