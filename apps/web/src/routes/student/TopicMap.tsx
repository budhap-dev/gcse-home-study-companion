import { examPapers, getSubject, NO_PAPER_SPLIT, PROGRAMMING_SUBJECT, specPlace, specPoints, subsection, STATUS_LABEL, SYLLABUS, TOPIC_STATUSES } from '@study/shared'
import type { Subject, SyllabusBlock } from '@study/shared'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { StatusIcon } from '../../components/StatusChip.tsx'
import { SpecNumber } from '../../components/SpecNumber.tsx'
import { specOrdered, topicsForSubject, yearsForSubject } from '../../content/index.ts'
import { setTopicOrder, useTopicOrder } from '../../theme/prefs.ts'
import { evidenceFor, type ProgressState } from '../../progress/store.ts'
import { PART_LETTERS, partsDone, partsLabel, type PartsDone } from '../../progress/parts.ts'
import { useProgress } from '../../progress/useProgress.ts'
import { ResetProgress } from '../../components/ResetProgress.tsx'
import { MAP_LEVEL_LABEL, countLevels, isSecure, nextRung, square, unitGroups, type MapSquare } from '../../progress/map.ts'
import { MasteryLadder, SQUARES_GRID, SquareIcon, squareName, TopicSquare } from '../../components/map/MapParts.tsx'
import { useWide } from '../../components/useWide.ts'
import { SheetsIcon } from '../../components/icons.tsx'
import { GradePanel } from '../../components/GradePanel.tsx'
import { CHALLENGE_SET, challengePath, challengeProblems, GRADE_9_SET, grade9Path, unitTestPath } from '../../content/paper.ts'
import { newSheetCode } from '../../content/sheetCode.ts'

/**
 * A year's note, relative to the student's own year (UXI-10). These were fixed for a Year
 * 10 student: "This year's work" on Year 10 whoever was reading.
 */
function yearNote(year: number, mine: number): string | undefined {
  if (year < mine) return 'Taught in an earlier year. Kept as recap, because mocks and the final exams keep coming back to it.'
  if (year === mine) return 'This year’s work.'
  if (year === mine + 1) return 'Next year’s work.'
  return undefined
}

/**
 * A subject (Option C). A header with a ring of topics secure and the count at each level,
 * then two views of the same topics: the map, one square per topic grouped by unit, with the
 * picked topic opened in a panel beside it (a sheet from the bottom on a phone); and the
 * list, the school's plan year by year and term by term, as it was before the map. The
 * choice of view is in the address, so a link or the back button keeps it.
 */
export function TopicMap() {
  const { subjectId } = useParams()
  const subject = subjectId ? getSubject(subjectId) : undefined
  const progress = useProgress()
  const [params, setParams] = useSearchParams()
  if (!subject) return <p>Unknown subject.</p>
  const written = topicsForSubject(subject.id)
  const squares = written.map((t) => square(t, progress))
  // In the specification's order the list, which is the school's plan term by term, has no place.
  const spec = useTopicOrder() === 'spec'
  // The specification's order opens on its tree (29 November 2026: the owner found the unit
  // cards hid the board's hierarchy), with the map one press away; the school's order opens on the map.
  const view = spec ? (params.get('view') === 'map' ? 'map' : 'tree') : params.get('view') === 'list' ? 'list' : 'map'
  const views = spec ? ([['tree', 'Tree'], ['map', 'Map']] as const) : ([['map', 'Map'], ['list', 'List by year']] as const)
  /** Has the student done anything on any of these topics? Drives whether a reset is offered. */
  const studied = (ids: string[]) => ids.some((id) => progress.attempts.some((a) => a.topicId === id) || Boolean(progress.lessons[id]))
  const subjectTopicIds = written.map((t) => t.id)

  return (
    <article className="mx-auto flex w-full max-w-7xl flex-col gap-5">
      <p className="text-sm text-ink-2">
        <Link to="/subjects" className="-my-1 inline-block py-1 underline">Subjects</Link> <span aria-hidden>/</span> {subject.name}
      </p>
      <SubjectHeader subject={subject} squares={squares} spec={spec} />
      <GradePanel subjectId={subject.id} topics={written} progress={progress} />

      {spec ? (
        <p className="text-sm text-ink-2">
          Following the {subject.board} specification: topics by unit, in the board’s order, with its numbers.{' '}
          {specPoints(subject.id).length > 0 && <><Link to={`/subjects/${subject.id}/specification`} className="-my-1 inline-block py-1 font-bold underline">Specification checklist</Link>{' · '}</>}
          <button type="button" onClick={() => setTopicOrder('school')} className="-my-1 inline-block py-1 underline">Use my school’s plan instead</button>
        </p>
      ) : null}
      <div role="group" aria-label="View" className="flex w-fit gap-1 rounded-xl bg-panel p-1">
        {views.map(([v, name], i) => (
          <button
            key={v}
            type="button"
            aria-pressed={view === v}
            // The first view is the default and keeps the address bare.
            onClick={() => setParams(i === 0 ? {} : { view: v }, { replace: true })}
            className={`min-h-9 rounded-lg px-4 text-sm font-bold transition-colors ${view === v ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(30_35_48/0.12)]' : 'text-ink-2 hover:text-ink'}`}
          >
            {name}
          </button>
        ))}
      </div>

      {view === 'tree' ? <SpecTree subject={subject} progress={progress} />
        : view === 'map' ? <MapView key={String(spec)} subject={subject} progress={progress} spec={spec} />
          : <ListView subject={subject} progress={progress} studied={studied} />}

      <ResetProgress
        label={`Reset all ${subject.name}`}
        what={`all of ${subject.name}`}
        topicIds={subjectTopicIds}
        hasProgress={studied(subjectTopicIds)}
      />
    </article>
  )
}

/** The subject's banner: a ring of topics secure, its name and board, and a count at each level. */
function SubjectHeader({ subject, squares, spec }: { subject: Subject; squares: MapSquare[]; spec: boolean }) {
  const secure = squares.filter(isSecure).length
  const counts = countLevels(squares)
  const r = 42
  const c = 2 * Math.PI * r
  // The school's years, which the specification's order does not show.
  const years = spec ? [] : yearsForSubject(subject.id)
  // A solid band of the subject's colour (19 November 2026: the 20% tint into white read as
  // pale). It only darkens towards the right: every subject colour is held at 4.5:1 under
  // white text as a fill, and darker can only raise that. The chips and the links keep their
  // own surface, so they stand out on the band in every theme.
  return (
    <header
      className="anim-rise relative flex flex-col gap-5 overflow-hidden rounded-3xl p-5 text-white shadow-[0_14px_34px_-14px_color-mix(in_srgb,var(--subject)_70%,transparent)] sm:p-6 xl:flex-row xl:items-center xl:gap-7"
      style={{ background: 'linear-gradient(120deg, var(--subject), color-mix(in srgb, var(--subject) 68%, #000))' }}
      data-subject-header=""
    >
      <span className="hero-shine" aria-hidden />
      <svg width="104" height="104" viewBox="0 0 104 104" role="img" aria-label={`${secure} of ${squares.length} topics secure`} className="relative shrink-0">
        <circle cx="52" cy="52" r={r} fill="none" stroke="rgb(255 255 255 / 0.25)" strokeWidth="12" />
        <circle className="anim-ring" cx="52" cy="52" r={r} fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(c * secure) / Math.max(1, squares.length)} ${c}`} transform="rotate(-90 52 52)" />
        <text x="52" y="53" textAnchor="middle" fontFamily="Bricolage Grotesque, Arial, sans-serif" fontSize="26" fontWeight="700" fill="#fff">{secure}</text>
        <text x="52" y="71" textAnchor="middle" fontSize="12" fill="#fff">of {squares.length} secure</text>
      </svg>
      <div className="relative flex min-w-0 flex-grow flex-col gap-1">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-white">
          {subject.board}{years.length ? ` · Year${years.length > 1 ? 's' : ''} ${years[0]}${years.length > 1 ? ` to ${years.at(-1)}` : ''}` : ''}
        </p>
        <h1 className="text-[34px] font-bold leading-[1.05] sm:text-[42px]">{subject.name}</h1>
        <ul className="mt-2 flex flex-wrap gap-2">
          {[4, 3, 2, 1, 0].map((level) => (
            <li key={level} className="flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-[13px] font-bold text-ink">
              <span aria-hidden className={`map-sq map-l${level} inline-block h-3 w-3 rounded-[3px]`} />
              {counts[level]} {MAP_LEVEL_LABEL[level]!.toLowerCase()}
            </li>
          ))}
        </ul>
      </div>
      <div className="relative flex shrink-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2 xl:flex-col xl:flex-nowrap xl:gap-2 xl:items-stretch">
        <Link to={`/subjects/${subject.id}/exam-technique`} className="lift flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-rule bg-surface px-5 font-bold accent-ink">
          <span aria-hidden>✎</span> Exam technique guide
        </Link>
        <Link to={`/subjects/${subject.id}/past-papers`} className="lift flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-rule bg-surface px-5 font-bold accent-ink">
          <span aria-hidden>▤</span> Past papers
        </Link>
        <Link to={`/resources?subject=${subject.id}`} className="lift flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-rule bg-surface px-5 font-bold accent-ink">
          <SheetsIcon width={18} height={18} /> Resources
        </Link>
        <Link to={`/subjects/${subject.id}/make-worksheet`} className="lift flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-rule bg-surface px-5 font-bold accent-ink">
          <span aria-hidden>⊞</span> Make a worksheet
        </Link>
        {subject.id === PROGRAMMING_SUBJECT && (
          <Link to={`/subjects/${subject.id}/programming`} className="lift flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-rule bg-surface px-5 font-bold accent-ink">
            <span aria-hidden>⌨</span> C# programming
          </Link>
        )}
        {challengeProblems(topicsForSubject(subject.id)).length >= CHALLENGE_SET && <ChallengeLink subjectId={subject.id} />}
      </div>
    </header>
  )
}

/**
 * The line under the year tabs, for the year shown. The student's own year used to sit in the
 * header as "You are in Year 9", which stayed put while the tabs changed and read as a label
 * that failed to follow them (8 October 2026). It now says what the year shown is to them.
 */
function shownYearNote(shown: number | 'all', mine?: number): string {
  if (!mine) return shown === 'all' ? 'Every year’s topics.' : `Topics taught in Year ${shown}.`
  if (shown === 'all') return `Every year’s topics. You are in Year ${mine}.`
  if (shown === mine) return `Year ${mine} is your year: this year’s work.`
  if (shown < mine) return `Taught before your year (Year ${mine}). Kept as recap, because mocks and the final exams keep coming back to it.`
  return `${shown === mine + 1 ? 'Next year’s work' : 'Taught after next year'}: you are in Year ${mine}.`
}

/**
 * The map: every written topic as a square, grouped by unit, filterable by school year. It
 * opens on the student's own year when they have said it and the subject teaches in it
 * (UXI-10): this year's work is what is being studied, and the whole subject at once is for
 * looking back over. The picked topic opens in the panel. The first pick is the topic the
 * student is most likely to want among those shown: a lesson under way, then a topic begun
 * and not yet secure, then the first not started.
 */
function MapView({ subject, progress, spec }: { subject: Subject; progress: ProgressState; spec: boolean }) {
  // The specification's order has no school years: every topic, no year tabs.
  const years = spec ? [] : yearsForSubject(subject.id)
  const mine = progress.profile?.year
  const [year, setYear] = useState<number | 'all'>(mine && years.includes(mine) ? mine : 'all')
  // ...and is read by exam paper instead, where the board sets units on different papers.
  const papers = spec ? examPapers(subject.id) : []
  const [paper, setPaper] = useState('all')
  const all = spec ? specOrdered(topicsForSubject(subject.id)) : topicsForSubject(subject.id)
  const groupsFor = (y: number | 'all', p = paper) => {
    const units = papers.find((x) => x.id === p)?.units
    return unitGroups(subject.id, y === 'all' ? all : all.filter((t) => t.year === y), progress).filter((g) => !units || units.includes(g.id))
  }
  const groups = groupsFor(year)
  const shownPaper = papers.find((x) => x.id === paper)
  const bestPick = (squares: MapSquare[]) => firstPick(squares, progress)
  const [picked, setPicked] = useState<string | undefined>(() => bestPick(groups.flatMap((g) => g.squares)))
  // Another year: the pick moves with it when the picked topic is not in that year, or the
  // panel would be describing a square that is not on the map.
  const showYear = (y: number | 'all') => {
    setYear(y)
    const shown = groupsFor(y).flatMap((g) => g.squares)
    if (!shown.some((s) => s.topic.id === picked)) setPicked(bestPick(shown))
  }
  const showPaper = (p: string) => {
    setPaper(p)
    const shown = groupsFor(year, p).flatMap((g) => g.squares)
    if (!shown.some((s) => s.topic.id === picked)) setPicked(bestPick(shown))
  }
  // On a phone the panel is a sheet, shut until a square is pressed; on a wide screen it is always open.
  const [sheet, setSheet] = useState(false)
  const pickedSquare = all.find((t) => t.id === picked)
  let n = 0

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22.5rem)] lg:items-start">
      <section className="flex flex-col gap-3" aria-labelledby="units-heading">
        <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
          <h2 id="units-heading" className="text-xl font-bold">By unit <span className="font-sans text-sm font-normal text-ink-2">· press any topic</span></h2>
          {years.length > 1 && (
            <div role="group" aria-label="School year" className="flex w-fit flex-wrap gap-1 rounded-xl bg-panel p-1">
              {(['all', ...years] as const).map((y) => (
                <button key={y} type="button" aria-pressed={year === y} onClick={() => showYear(y)}
                  className={`min-h-9 rounded-lg px-3 text-sm font-bold transition-colors ${year === y ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(30_35_48/0.12)]' : 'text-ink-2 hover:text-ink'}`}>
                  {y === 'all' ? 'All years' : `Year ${y}`}
                  {y === mine && <span className="font-normal"> · yours</span>}
                </button>
              ))}
            </div>
          )}
          {spec && <PaperTabs papers={papers} paper={paper} onPick={showPaper} />}
        </div>
        {spec && (
          <p aria-live="polite" className="text-sm text-ink-2">
            {papers.length === 0
              ? NO_PAPER_SPLIT[subject.id]
              : shownPaper
                ? shownPaper.note ?? `The units ${shownPaper.name}’s questions are set on.`
                : `Each paper is set on its own units: pick one to see them.`}
          </p>
        )}
        {years.length > 1 && (
          <p aria-live="polite" className="text-sm text-ink-2">
            {shownYearNote(year, mine)} <Link to="/settings" className="-my-1 inline-block py-1 underline">{mine ? 'Change your year' : 'Set your year'}</Link>
          </p>
        )}
        <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-2">
          {groups.map((g, gi) => (
            <section key={g.id} className="anim-rise flex flex-col gap-2.5 rounded-2xl border border-rule bg-surface p-4" style={{ '--d': `${(0.1 + gi * 0.05).toFixed(2)}s` } as React.CSSProperties}>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-sans text-base font-bold leading-snug">{g.name}</h3>
                <span className="shrink-0 text-[13px] text-ink-2">{g.squares.filter(isSecure).length} of {g.squares.length} secure</span>
              </div>
              {subsectionRuns(subject.id, g.squares, spec).map((r, ri) => (
                <div key={`${r.key}-${ri}`} className="flex flex-col gap-1.5">
                  {r.sub && (
                    <h4 className="text-[13px] font-bold leading-snug text-ink-2">
                      <span className="accent-ink">{r.sub.code}</span> {r.sub.name}
                    </h4>
                  )}
                  <div className={SQUARES_GRID}>
                    {r.squares.map((s) => (
                      <TopicSquare key={s.topic.id} square={s} picked={s.topic.id === picked} delay={`${(0.2 + Math.min(n++, 100) * 0.008).toFixed(3)}s`} number={spec ? specPlace(s.topic)?.label ?? '' : undefined}
                        onPick={() => { setPicked(s.topic.id); setSheet(true) }} />
                    ))}
                  </div>
                </div>
              ))}
              {g.id !== 'other' && <UnitPractice subjectId={subject.id} unitId={g.id} year={year === 'all' ? undefined : year} count={g.squares.length} />}
            </section>
          ))}
        </div>
      </section>

      {pickedSquare && <TopicPanel key={pickedSquare.id} square={square(pickedSquare, progress)} progress={progress} open={sheet} onClose={() => setSheet(false)} spec={spec} />}
    </div>
  )
}

/**
 * The specification as a tree (29 November 2026), the default view in the board's order: unit,
 * then the board's sub-section where it numbers one, then each topic as a row with its square,
 * its title, its numbers and its five parts. The unit cards it replaces set topics side by side,
 * which hid the order and wrapped long numbers into tiles; a tree reads top to bottom as the
 * specification does. Each unit folds shut, and the paper tabs choose the units as on the map.
 */
function SpecTree({ subject, progress }: { subject: Subject; progress: ProgressState }) {
  const papers = examPapers(subject.id)
  const [paper, setPaper] = useState('all')
  const all = specOrdered(topicsForSubject(subject.id))
  const groupsFor = (p: string) => {
    const units = papers.find((x) => x.id === p)?.units
    return unitGroups(subject.id, all, progress).filter((g) => !units || units.includes(g.id))
  }
  const shownPaper = papers.find((x) => x.id === paper)
  const groups = groupsFor(paper)
  // The panel beside the tree, as beside the map (29 November 2026: without it the right of a
  // wide screen stood empty). A row picks its topic; on a phone the panel is a sheet.
  const [picked, setPicked] = useState<string | undefined>(() => firstPick(groups.flatMap((g) => g.squares), progress))
  const [sheet, setSheet] = useState(false)
  const showPaper = (p: string) => {
    setPaper(p)
    const shown = groupsFor(p).flatMap((g) => g.squares)
    if (!shown.some((s) => s.topic.id === picked)) setPicked(firstPick(shown, progress))
  }
  const pickedTopic = all.find((t) => t.id === picked)
  const pick = (id: string) => { setPicked(id); setSheet(true) }
  // The units folded shut. One button folds or opens them all (29 November 2026, the owner's ask).
  const [shut, setShut] = useState<ReadonlySet<string>>(new Set())
  const anyOpen = groups.some((g) => !shut.has(g.id))
  const toggle = (id: string, open: boolean) => setShut((was) => {
    if (open !== was.has(id)) return was
    const next = new Set(was)
    if (open) next.delete(id)
    else next.add(id)
    return next
  })

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22.5rem)] lg:items-start">
    <section className="flex min-w-0 flex-col gap-3" aria-labelledby="tree-heading">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="tree-heading" className="text-xl font-bold">By unit <span className="font-sans text-sm font-normal text-ink-2">· in the board’s order</span></h2>
        <div className="flex flex-wrap items-center gap-2">
          <PaperTabs papers={papers} paper={paper} onPick={showPaper} />
          <button type="button" onClick={() => setShut(anyOpen ? new Set(groups.map((g) => g.id)) : new Set())}
            aria-label={anyOpen ? 'Collapse all units' : 'Expand all units'} className="btn btn-secondary btn-sm">
            <span aria-hidden>{anyOpen ? '▴' : '▾'}</span> {anyOpen ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
      </div>
      <p aria-live="polite" className="text-sm text-ink-2">
        {papers.length === 0
          ? NO_PAPER_SPLIT[subject.id]
          : shownPaper
            ? shownPaper.note ?? `The units ${shownPaper.name}’s questions are set on.`
            : `Each paper is set on its own units: pick one to see them.`}
      </p>
      {groups.map((g) => (
        <details key={g.id} open={!shut.has(g.id)} onToggle={(e) => toggle(g.id, e.currentTarget.open)} className="accordion group rounded-2xl border border-rule bg-surface">
          <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
            <span aria-hidden className="text-ink-3 transition-transform group-open:rotate-90">▶</span>
            <h3 className="font-sans text-base font-bold leading-snug">{g.name}</h3>
            <span className="ml-auto shrink-0 text-[13px] text-ink-2">{g.squares.filter(isSecure).length} of {g.squares.length} secure</span>
          </summary>
          <div className="accordion-panel">
            <div className="flex flex-col gap-3 border-t border-rule px-3 pb-4 pt-3 sm:px-4">
              {subsectionRuns(subject.id, g.squares, true).map((r, ri) => r.sub ? (
                <div key={`${r.key}-${ri}`} className="flex flex-col gap-1">
                  <h4 className="px-2 text-[13px] font-bold leading-snug text-ink-2">
                    <span className="accent-ink">{r.sub.code}</span> {r.sub.name}
                  </h4>
                  <TreeRows squares={r.squares} progress={progress} picked={picked} onPick={pick} nested />
                </div>
              ) : (
                <TreeRows key={`${r.key}-${ri}`} squares={r.squares} progress={progress} picked={picked} onPick={pick} />
              ))}
              {g.id !== 'other' && <UnitPractice subjectId={subject.id} unitId={g.id} count={g.squares.length} />}
            </div>
          </div>
        </details>
      ))}
    </section>
    {pickedTopic && <TopicPanel key={pickedTopic.id} square={square(pickedTopic, progress)} progress={progress} open={sheet} onClose={() => setSheet(false)} spec />}
    </div>
  )
}

/**
 * A run of the tree's topic rows. Under a sub-section the run hangs from a rule on its left,
 * the tree's branch, so it reads as that section's own.
 */
function TreeRows({ squares, progress, picked, onPick, nested = false }: { squares: MapSquare[]; progress: ProgressState; picked?: string; onPick: (id: string) => void; nested?: boolean }) {
  return (
    <ul className={`flex flex-col ${nested ? 'ml-3 border-l-2 border-rule pl-2' : ''}`}>
      {squares.map((s) => {
        const number = specPlace(s.topic)?.label ?? ''
        const done = partsDone(s.topic.id, progress)
        return (
          <li key={s.topic.id} className="border-b border-rule/60 last:border-b-0">
            <button type="button" onClick={() => onPick(s.topic.id)} aria-pressed={s.topic.id === picked} aria-label={`${squareName(s, number)}, ${partsLabel(done)}`}
              className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-panel ${s.topic.id === picked ? 'bg-panel shadow-[inset_3px_0_0_var(--subject)]' : ''}`}>
              <SquareIcon level={s.level} />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-bold leading-snug">{s.topic.title}</span>
                {number && <span data-spec-number className="text-[12px] leading-tight"><SpecNumber code={number} /></span>}
              </span>
              <Parts done={done} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * The topic to open first among those shown: a lesson under way, then a topic begun and not
 * yet secure, then the first not started.
 */
function firstPick(squares: MapSquare[], progress: ProgressState): string | undefined {
  const underway = Object.values(progress.lessons)
    .filter((l) => !l.completedAt && squares.some((s) => s.topic.id === l.topicId))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0]?.topicId
  return underway ?? squares.find((s) => s.level === 1 || s.level === 2)?.topic.id ?? squares.find((s) => s.level === 0)?.topic.id ?? squares[0]?.topic.id
}

/**
 * A unit's squares cut into the board's sub-sections (specification order, step 4), each run
 * under its number and name: Chemical changes reads 4.4.1 Reactivity of metals, 4.4.2
 * Reactions of acids, 4.4.3 Electrolysis. A topic sits in the sub-section of the first point it
 * cites, as it sits in the order. In the school's order, or a subject numbered straight from
 * unit to point, the unit is one run with no heading.
 */
function subsectionRuns(subjectId: string, squares: MapSquare[], spec: boolean) {
  const runs: { key: string; sub?: { code: string; name: string }; squares: MapSquare[] }[] = []
  for (const s of squares) {
    const home = spec ? specPlace(s.topic)?.home : undefined
    const sub = home ? subsection(subjectId, home) : undefined
    const last = runs.at(-1)
    if (last && last.key === (sub?.code ?? 'none')) last.squares.push(s)
    else runs.push({ key: sub?.code ?? 'none', sub, squares: [s] })
  }
  return runs
}

/** In the specification's order, the board's exam papers in place of the school years. */
function PaperTabs({ papers, paper, onPick }: { papers: { id: string; name: string }[]; paper: string; onPick: (p: string) => void }) {
  if (papers.length < 2) return null
  return (
    <div role="group" aria-label="Exam paper" className="flex w-fit flex-wrap gap-1 rounded-xl bg-panel p-1">
      {[{ id: 'all', name: 'All papers' }, ...papers].map((p) => (
        <button key={p.id} type="button" aria-pressed={paper === p.id} onClick={() => onPick(p.id)}
          className={`min-h-9 rounded-lg px-3 text-sm font-bold transition-colors ${paper === p.id ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(30_35_48/0.12)]' : 'text-ink-2 hover:text-ink'}`}>
          {p.name}
        </button>
      ))}
    </div>
  )
}

/**
 * The subject's Challenge set (section 13, box 12): problems that need more than one unit at
 * once, beside the other ways in. Each press makes a new set.
 */
function ChallengeLink({ subjectId }: { subjectId: string }) {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={() => navigate(challengePath(subjectId, newSheetCode()))} title={`${CHALLENGE_SET} problems, each across more than one unit`}
      className="lift flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-rule bg-surface px-5 font-bold accent-ink">
      <span aria-hidden>★</span> Challenge set
    </button>
  )
}

/**
 * A unit's papers, under its squares: a unit test and a grade 9 set of the topics the card
 * shows, so the year tabs choose between Year 10 and the whole unit. Each press makes a new
 * paper.
 */
function UnitPractice({ subjectId, unitId, year, count }: { subjectId: string; unitId: string; year?: number; count: number }) {
  const navigate = useNavigate()
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-rule pt-2.5">
      <button type="button" onClick={() => navigate(unitTestPath(subjectId, unitId, newSheetCode(), year))}
        className="btn btn-secondary btn-sm accent-ink">
        Unit test <span className="font-normal text-ink-2">· {count} {count === 1 ? 'topic' : 'topics'} · grades 4–9</span>
      </button>
      <button type="button" onClick={() => navigate(grade9Path(subjectId, unitId, newSheetCode(), year))}
        className="btn btn-secondary btn-sm accent-ink">
        Grade 9 set <span className="font-normal text-ink-2">· {GRADE_9_SET} problems · hardest</span>
      </button>
    </div>
  )
}

/**
 * The picked topic: where it sits, what it holds, its place on the ladder, what moves it up
 * one rung, and the way in. A sticky card beside the map on a wide screen; on a phone a sheet
 * that slides up above the menu bar when a square is pressed, and slides away again when it is
 * swiped down or shut with its button or Escape.
 */
function TopicPanel({ square: s, progress, open, onClose, spec }: { square: MapSquare; progress: ProgressState; open: boolean; onClose: () => void; spec: boolean }) {
  const t = s.topic
  const place = spec ? specPlace(t) : undefined
  const number = spec ? place?.label : t.specCode
  const subject = getSubject(t.subjectId)!
  const lesson = progress.lessons[t.id]
  const steps = t.lesson.steps.length
  const heading = useRef<HTMLHeadingElement>(null)
  const sheet = useRef<HTMLElement>(null)
  const wide = useWide()
  // Shutting slides the sheet down first and hides it when the slide ends; `onClose` alone
  // would hide it on the spot, with no frame left for the slide to play in.
  const [closing, setClosing] = useState(false)
  const close = useCallback(() => {
    if (wide || !motionOn()) onClose()
    else setClosing(true)
  }, [wide, onClose])
  const closed = () => {
    const el = sheet.current
    if (el) { el.style.transform = ''; el.style.transition = '' }
    setClosing(false)
    onClose()
  }
  // A transition that never starts (the tab hidden mid-slide, say) must not leave it half shut.
  useEffect(() => {
    if (!closing) return
    const fallback = setTimeout(closed, 500)
    return () => clearTimeout(fallback)
  })
  useEffect(() => {
    if (!open) return
    heading.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, close])
  useSwipeDown(sheet, open && !wide, close)
  const base = `/subjects/${t.subjectId}/topics/${t.id}`
  const status = s.level > 0 ? TOPIC_STATUSES[s.level - 1] : undefined

  const panel = (
    <aside
      ref={sheet}
      aria-label="Topic"
      onTransitionEnd={(e) => { if (closing && e.target === e.currentTarget && e.propertyName === 'transform') closed() }}
      // Set here as well as by SubjectTheme, because on a phone the sheet is rendered outside it.
      style={{ '--subject': subject.colour } as React.CSSProperties}
      className={wide
        ? 'card-top sticky top-24 flex flex-col gap-3.5 rounded-3xl border border-rule bg-surface p-5 shadow-[0_8px_28px_rgb(16_24_40/0.08)]'
        // A card floating just above the menu dock, like the dock itself: full width on a
        // phone, in the corner on a tablet.
        : `${open ? 'flex' : 'hidden'} ${closing ? 'sheet-closing' : ''} sheet-up card-top bottom-nav-clear fixed inset-x-3 z-40 max-h-[65dvh] flex-col gap-3.5 overflow-y-auto overscroll-contain rounded-3xl border border-rule bg-surface p-5 shadow-[0_-12px_40px_rgb(16_24_40/0.22)] md:left-auto md:right-6 md:w-[25rem]`}
    >
      {!wide && <span aria-hidden className="-mb-2 -mt-2 h-1.5 w-10 shrink-0 self-center rounded-full bg-rule" />}
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-[0.1em] text-ink-2">{subject.units.find((u) => u.id === t.unitId)?.name}{spec ? '' : ` · Year ${t.year}`}</span>
        <button type="button" onClick={close} className="-m-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl text-ink-2 hover:bg-panel lg:hidden" aria-label="Close">×</button>
      </div>
      <div key={t.id} className="anim-fade-up flex flex-col gap-3.5">
        <span className="flex w-fit items-center gap-1.5 rounded-full bg-panel px-2.5 py-1 text-[13px] font-bold">
          <span aria-hidden className={`map-sq map-l${s.level} inline-block h-3 w-3 rounded-[3px]`} />
          {status ? STATUS_LABEL[status] : 'Not started'}
        </span>
        <h2 ref={heading} tabIndex={-1} className="text-[26px] font-bold leading-[1.1] outline-none">
          {number && <><SpecNumber code={number} className="text-[0.6em]" />{' '}</>}{t.title}
        </h2>
        {place?.also && <p className="-mt-2 text-sm text-ink-2">Also teaches <SpecNumber code={place.also} tone="text-ink-2" />, which the specification places earlier.</p>}
        <p className="text-sm text-ink-2">
          Lesson of {steps} steps · Core, Higher and Advanced sheets of {t.worksheets.core.questionIds.length}, {t.worksheets.higher.questionIds.length} and {t.worksheets.advanced.questionIds.length} questions · a quiz of {t.quiz.sampleSize}
        </p>
        {lesson && !lesson.completedAt && (
          <div className="flex flex-col gap-1">
            <span className="text-[13px] text-ink-2">Lesson: step {lesson.stepIndex + 1} of {steps}</span>
            <span className="h-2 overflow-hidden rounded-full bg-panel"><span className="anim-grow-x block h-full rounded-full" style={{ width: `${Math.round(((lesson.stepIndex + 1) / steps) * 100)}%`, background: 'var(--subject)' }} /></span>
          </div>
        )}
        <MasteryLadder level={s.level} />
        <p className="rounded-2xl px-3.5 py-3 text-sm leading-snug" style={{ background: 'color-mix(in srgb, var(--color-status-developing) 16%, var(--color-surface))' }}>
          <strong>Next:</strong> {nextRung(s, Boolean(lesson && !lesson.completedAt))}
        </p>
        <div className="flex gap-2.5">
          <Link to={base} className="hero-gradient lift flex min-h-12 flex-grow items-center justify-center gap-2 rounded-2xl px-4 font-bold shadow-[0_8px_20px_rgb(47_95_184/0.25)]">
            Open topic <span aria-hidden>→</span>
          </Link>
          <Link to={s.level === 0 || (lesson && !lesson.completedAt) ? `${base}/lesson` : `${base}/quiz`} className="lift flex min-h-12 items-center justify-center rounded-2xl border border-rule px-4 font-bold">
            {s.level === 0 ? 'Start lesson' : lesson && !lesson.completedAt ? 'Resume lesson' : 'Quiz'}
          </Link>
        </div>
      </div>
    </aside>
  )
  // On a phone the sheet goes straight into the body: the page's entrance animation leaves a
  // transform on an ancestor, and a transform makes `position: fixed` fix to that ancestor
  // instead of the window, which put the sheet 444px down the page under the menu bar.
  return wide ? panel : createPortal(panel, document.body)
}

/** Whether animations are on: the Settings switch, and the device's reduce-motion preference. */
function motionOn(): boolean {
  return document.documentElement.dataset.motion !== 'off' && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/**
 * Lets a sheet be dragged down and let go to shut, as a phone's own sheets are. The drag
 * starts only from the top of the sheet's scroll, so a sheet with more below still scrolls,
 * and a swipe on a sheet with nothing to scroll is kept from moving the page behind it.
 */
function useSwipeDown(ref: React.RefObject<HTMLElement | null>, on: boolean, close: () => void) {
  const shut = useRef(close)
  shut.current = close
  useEffect(() => {
    const el = ref.current
    if (!on || !el) return
    let startY = 0
    let dy = 0
    // Recent positions, for the speed at the moment of letting go: a flick is fast at the end.
    let trail: { y: number; at: number }[] = []
    let atTop = true
    let dragging = false
    const start = (e: TouchEvent) => {
      startY = e.touches[0]!.clientY
      trail = [{ y: startY, at: e.timeStamp }]
      dy = 0
      atTop = el.scrollTop <= 0
      dragging = false
    }
    const move = (e: TouchEvent) => {
      dy = e.touches[0]!.clientY - startY
      trail = [...trail.filter((p) => e.timeStamp - p.at < 100), { y: e.touches[0]!.clientY, at: e.timeStamp }]
      if (!dragging && atTop && dy > 6) {
        dragging = true
        el.style.transition = 'none'
      }
      if (dragging) {
        e.preventDefault()
        el.style.transform = `translateY(${Math.max(0, dy)}px)`
      } else if (el.scrollHeight <= el.clientHeight + 1) {
        e.preventDefault()
      }
    }
    const end = () => {
      if (!dragging) return
      dragging = false
      const first = trail[0]!
      const last = trail.at(-1)!
      const flick = dy > 30 && (last.y - first.y) / Math.max(1, last.at - first.at) > 0.5
      if (dy > 90 || flick) {
        shut.current()
      } else {
        el.style.transition = 'transform 0.2s ease-out'
        el.style.transform = ''
      }
    }
    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', end)
    el.addEventListener('touchcancel', end)
    return () => {
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchmove', move)
      el.removeEventListener('touchend', end)
      el.removeEventListener('touchcancel', end)
    }
  }, [ref, on])
}

/**
 * The list: the school's plan, year by year and term by term, every row either a written
 * topic or marked Coming soon, so the whole scope is visible (it was the subject page before
 * the map). One accordion per year; the student's own year starts open.
 */
function ListView({ subject, progress, studied }: { subject: Subject; progress: ProgressState; studied: (ids: string[]) => boolean }) {
  const written = topicsForSubject(subject.id)
  const blocks: SyllabusBlock[] = SYLLABUS[subject.id] ?? []
  const years = [...new Set(blocks.map((b) => b.year))].sort((a, b) => a - b)
  // The student's own year opens first when they have said it; otherwise the latest year with topics.
  const mine = progress.profile?.year
  const current = mine && years.includes(mine) ? mine : years.filter((y) => blocks.some((b) => b.year === y && b.topics.some((t) => t.topicId))).pop() ?? years[0]
  // Where the board numbers its sections, the number goes in front of the title.
  const specCodes = new Map(written.map((t) => [t.id, t.specCode]))

  return (
    <section className="flex flex-col gap-3">
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-2">
        {TOPIC_STATUSES.map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <StatusIcon status={s} size={12} />
            {STATUS_LABEL[s]}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full border border-dashed border-ink-3" />
          Coming soon
        </li>
      </ul>

      {/*
        One accordion per school year, holding the whole syllabus for that year as a
        list. Native details and summary, so it opens without JavaScript and a keyboard
        reaches it. The year in progress starts open; recap and future years start shut.
      */}
      {years.map((year) => {
        const inYear = blocks.filter((b) => b.year === year)
        const total = inYear.reduce((n, b) => n + b.topics.length, 0)
        const done = inYear.reduce((n, b) => n + b.topics.filter((t) => t.topicId).length, 0)
        const yearTopicIds = inYear.flatMap((b) => b.topics.map((t) => t.topicId).filter((id): id is string => Boolean(id)))
        return (
          <details key={year} open={year === current} className="accordion group rounded-xl border border-rule bg-surface">
            <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
              <span aria-hidden className="text-ink-3 transition-transform group-open:rotate-90">▶</span>
              <span className="text-lg font-bold">Year {year}</span>
              <span className="ml-auto shrink-0 text-sm text-ink-2">{done} of {total} available</span>
            </summary>

            {/* The clipped box carries no border or padding of its own: a border on it
                would still paint a hairline when the row has collapsed to nothing. */}
            <div className="accordion-panel">
              <div className="flex flex-col gap-5 border-t border-rule px-4 pb-4 pt-3">
              {yearNote(year, mine ?? 10) && <p className="text-sm text-ink-3">{yearNote(year, mine ?? 10)}</p>}
              {inYear.map((block) => (
                <div key={`${year}-${block.term}`} className="flex flex-col gap-1.5">
                  <h3 className="text-xs font-bold uppercase tracking-[0.08em] accent-ink">{block.term}</h3>
                  <ul className="flex flex-col">
                    {block.topics.map((entry) =>
                      entry.topicId ? (
                        <li key={entry.topicId} className="border-b border-rule/60 last:border-b-0">
                          <Link
                            to={`/subjects/${subject.id}/topics/${entry.topicId}`}
                            className="flex min-h-11 items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-panel"
                          >
                            <StatusIcon status={evidenceFor(entry.topicId, progress).status} />
                            {/* One run of text, so a long number wraps with the title rather than squeezing it. */}
                            <span className="min-w-0">
                              {specCodes.get(entry.topicId) && <><SpecNumber code={specCodes.get(entry.topicId)} />{' '}</>}
                              {entry.title}
                            </span>
                            <Parts done={partsDone(entry.topicId, progress)} />
                          </Link>
                        </li>
                      ) : (
                        <li key={entry.title} className="border-b border-rule/60 last:border-b-0">
                          <span className="flex min-h-11 items-center gap-3 px-2 py-2 text-sm text-ink-3">
                            <span aria-hidden className="inline-block h-4 w-4 shrink-0 rounded-full border border-dashed border-ink-3" />
                            <span>{entry.title}</span>
                            <span className="ml-auto shrink-0 rounded-full bg-panel px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em] text-ink-3">
                              Coming soon
                            </span>
                          </span>
                        </li>
                      ),
                    )}
                  </ul>
                </div>
              ))}
              <ResetProgress
                label={`Reset Year ${year}`}
                what={`Year ${year} ${subject.name}`}
                topicIds={yearTopicIds}
                hasProgress={studied(yearTopicIds)}
              />
              </div>
            </div>
          </details>
        )
      })}
    </section>
  )
}

/**
 * Which of the topic's five parts are done, as five small letters at the end of the row:
 * lesson, Core, Higher, Advanced and quiz, filled once done. The status icon says how well
 * the topic is known; this says what is left to do in it (LRN-1).
 */
function Parts({ done }: { done: PartsDone }) {
  return (
    <span className="ml-auto flex shrink-0 gap-0.5" role="img" aria-label={partsLabel(done)}>
      {PART_LETTERS.map(([key, letter]) => (
        <span key={key} aria-hidden
          className={`flex h-[18px] w-[18px] items-center justify-center rounded-full text-[11px] font-bold ${done[key] ? 'bg-[color:var(--subject)] text-white' : 'border border-rule text-ink-3'}`}>
          {letter}
        </span>
      ))}
    </span>
  )
}
