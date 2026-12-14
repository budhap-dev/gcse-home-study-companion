import { BLOCK_INFO, getSubject, isBlockQuestion, KIND_INFO, LEARN_CSHARP_URL, MISTAKES, PROGRAMMING_KINDS, PROGRAMMING_SUBJECT, RUNG_INFO, type MistakeId, type ProgrammingItem, type ProgrammingRung } from '@study/shared'
import { Link, useParams } from 'react-router'
import { BackLink } from '../../components/BackLink.tsx'
import { BLOCKS, EXAM_TASKS, itemMarks, PROGRAMMING_ITEMS } from '../../content/programming.ts'
import { useProgress } from '../../progress/useProgress.ts'
import type { ProgrammingLog } from '../../progress/store.ts'

const BAND: Record<string, string> = { '4-5': 'Grade 4–5', '6-7': 'Grade 6–7', '8-9': 'Grade 8–9' }
export const bandLabel = (band: string) => BAND[band] ?? band

/** The student's markings that still count, newest first. */
export function markings(logs: ProgrammingLog[], taskId?: string): ProgrammingLog[] {
  return logs.filter((l) => !l.removed && (taskId === undefined || l.taskId === taskId)).sort((a, b) => b.at.localeCompare(a.at))
}

/** Mistakes ticked on the latest marking of each task, most often first: a habit, not one slip. */
export function repeatedMistakes(logs: ProgrammingLog[]): { id: MistakeId; tasks: string[] }[] {
  const latest = new Map<string, ProgrammingLog>()
  for (const l of markings(logs)) if (!latest.has(l.taskId)) latest.set(l.taskId, l)
  const by = new Map<MistakeId, string[]>()
  for (const l of latest.values()) for (const m of l.mistakes) if (m in MISTAKES) by.set(m as MistakeId, [...(by.get(m as MistakeId) ?? []), l.taskId])
  return [...by.entries()].map(([id, tasks]) => ({ id, tasks })).sort((a, b) => b.tasks.length - a.tasks.length)
}

/** The rungs the plan has but no task fills yet, shown so the whole plan is in view. */
const LATER: { rung: ProgrammingRung | 'reading'; label: string; about: string }[] = [
  { rung: 'final', ...RUNG_INFO.final },
  { rung: 'reading', label: 'Reading C#', about: 'Trace tables and the output of C# code, as the paper prints it.' },
]

/**
 * C# programming practice for Paper 1 (backlog section 17). Half of Paper 1 is writing C# on
 * paper, in seven kinds of program that come back every year; this page lays the tasks out by
 * kind, with each one's latest score and the mistakes the student keeps ticking.
 */
export function Programming() {
  const { subjectId = '' } = useParams()
  const subject = getSubject(subjectId)
  const state = useProgress()
  if (!subject || subject.id !== PROGRAMMING_SUBJECT) return <p>Programming practice is for Computer Science.</p>
  const logs = state.programming
  const done = new Set(markings(logs).map((l) => l.taskId))
  const repeated = repeatedMistakes(logs).filter((m) => m.tasks.length >= 2)
  const rungsWithTasks: ProgrammingRung[] = (['exam', 'final'] as const).filter((r) => EXAM_TASKS.some((t) => t.rung === r))
  // The first group with a block not yet tried opens, so the next one is in sight; the rest stay folded.
  const firstOpen = BLOCKS.find((g) => g.items.some((i) => !done.has(i.id)))?.group

  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <BackLink to={`/subjects/${subject.id}`} label={`Back to ${subject.name}`} />
      <header className="flex flex-col gap-2">
        <p className="text-xs font-bold uppercase tracking-[0.08em] accent-ink">{subject.name} · {subject.board} · Paper 1</p>
        <h1 className="text-3xl font-bold leading-tight">C# programming</h1>
        <p className="text-ink-2">
          About half of Paper 1 is writing C# on paper, with no computer to catch a slip, and the same seven kinds of program come back every year, with records asked in pseudo-code. Write each one as you would in the exam, check it by hand against its table, then mark it the way AQA does.
        </p>
        <p className="text-sm text-ink-2">
          {PROGRAMMING_ITEMS.filter((i) => done.has(i.id)).length} of {PROGRAMMING_ITEMS.length} tried so far. To type a program in and run it, use{' '}
          <a href={LEARN_CSHARP_URL} target="_blank" rel="noopener noreferrer" className="font-bold underline">Learn C# <span aria-hidden>↗</span></a> or your own editor.
        </p>
      </header>

      <HowItIsMarked />

      {repeated.length > 0 && (
        <section aria-labelledby="repeated-heading" className="flex flex-col gap-3 rounded-2xl border border-rule bg-surface p-4 sm:p-5">
          <h2 id="repeated-heading" className="text-lg font-bold">Your repeated mistakes</h2>
          <p className="text-sm text-ink-2">Ticked on more than one task when you marked it. Each is on the examiners’ list of marks lost every year.</p>
          <ul className="flex flex-col divide-y divide-rule">
            {repeated.map((m) => (
              <li key={m.id} className="flex flex-col gap-1 py-2 first:pt-0 last:pb-0">
                <span className="text-sm font-bold">{MISTAKES[m.id]} <span className="font-normal text-ink-2">· {m.tasks.length} tasks</span></span>
                <MistakePractice id={m.id} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {BLOCKS.length > 0 && (
        <section aria-labelledby="rung-blocks" className="flex flex-col gap-4">
          <div>
            <h2 id="rung-blocks" className="text-2xl font-bold">{RUNG_INFO.blocks.label}</h2>
            <p className="text-sm text-ink-2">{RUNG_INFO.blocks.about} Most have one right answer and are marked for you; the ones you write are marked by you, like the exam programs.</p>
          </div>
          {BLOCKS.map(({ group, items }) => {
            const tried = items.filter((i) => done.has(i.id)).length
            return (
              <details key={group} open={group === firstOpen} className="group rounded-2xl border border-rule bg-surface">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 sm:px-5">
                  <span className="flex flex-col">
                    <span className="font-bold">{BLOCK_INFO[group].label}</span>
                    <span className="text-sm text-ink-2">{BLOCK_INFO[group].about}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-sm">
                    <span className={tried ? 'font-bold' : 'text-ink-2'}>{tried} of {items.length}</span>
                    <span className="text-ink-2 transition-transform group-open:rotate-180" aria-hidden>▾</span>
                  </span>
                </summary>
                <ul className="flex flex-col divide-y divide-rule border-t border-rule px-4 sm:px-5">
                  {items.map((t) => <TaskRow key={t.id} task={t} logs={logs} />)}
                </ul>
              </details>
            )
          })}
        </section>
      )}

      {rungsWithTasks.map((rung) => (
        <section key={rung} aria-labelledby={`rung-${rung}`} className="flex flex-col gap-4">
          <div>
            <h2 id={`rung-${rung}`} className="text-2xl font-bold">{RUNG_INFO[rung].label}</h2>
            <p className="text-sm text-ink-2">{RUNG_INFO[rung].about}</p>
          </div>
          {rung === 'final' ? (
            <section aria-label="The final questions" className="flex flex-col gap-2 rounded-2xl border border-rule bg-surface p-4 sm:p-5">
              <p className="text-sm text-ink-2">Each mixes two or three kinds of program, as the last question on the paper does. Paper 1 allows about a minute and a third a mark, so 11 to 15 minutes for one.</p>
              <ul className="flex flex-col divide-y divide-rule">
                {EXAM_TASKS.filter((t) => t.rung === 'final').map((t) => <TaskRow key={t.id} task={t} logs={logs} />)}
              </ul>
            </section>
          ) : PROGRAMMING_KINDS.map((kind, i) => {
            const tasks = EXAM_TASKS.filter((t) => t.rung === rung && t.kind === kind)
            return (
              <section key={kind} aria-labelledby={`kind-${rung}-${kind}`} className="flex flex-col gap-2 rounded-2xl border border-rule bg-surface p-4 sm:p-5">
                <h3 id={`kind-${rung}-${kind}`} className="font-bold">
                  <span className="mark-letter mr-2 align-middle" aria-hidden>{String.fromCharCode(65 + i)}</span>{KIND_INFO[kind].label}
                </h3>
                <p className="text-sm text-ink-2">{KIND_INFO[kind].about}</p>
                {tasks.length === 0 ? (
                  <p className="text-sm font-bold text-ink-2">Coming soon</p>
                ) : (
                  <ul className="flex flex-col divide-y divide-rule">
                    {tasks.map((t) => <TaskRow key={t.id} task={t} logs={logs} />)}
                  </ul>
                )}
              </section>
            )
          })}
        </section>
      ))}

      {LATER.filter((l) => !rungsWithTasks.includes(l.rung as ProgrammingRung)).map((l) => (
        <section key={l.rung} className="flex flex-col gap-1 rounded-2xl border border-dashed border-rule p-4 sm:p-5">
          <h2 className="text-lg font-bold">{l.label}</h2>
          <p className="text-sm text-ink-2">{l.about}</p>
          <p className="text-sm font-bold text-ink-2">Coming soon</p>
        </section>
      ))}
    </article>
  )
}

function TaskRow({ task, logs }: { task: ProgrammingItem; logs: ProgrammingLog[] }) {
  const last = markings(logs, task.id)[0]
  const marks = itemMarks(task)
  const band = isBlockQuestion(task) ? task.question.gradeBand : task.band
  return (
    <li>
      <Link to={`/subjects/${PROGRAMMING_SUBJECT}/programming/${task.id}`} className="flex min-h-11 items-center justify-between gap-3 py-2 hover:underline">
        <span className="flex flex-col">
          <span className="font-bold">{task.title}</span>
          <span className="text-xs text-ink-2">{marks} mark{marks === 1 ? '' : 's'} · {bandLabel(band)}{isBlockQuestion(task) ? ' · marked for you' : task.rung === 'blocks' ? ' · you write it and mark it' : ''}{!isBlockQuestion(task) && task.rung === 'final' ? ` · ${[task.kind!, ...task.also].map((k) => KIND_INFO[k].label.toLowerCase()).join(', ')}` : ''}</span>
        </span>
        <span className={`shrink-0 text-sm ${last ? 'font-bold' : 'text-ink-2'}`}>{last ? `${last.score} of ${last.marks}` : 'Not tried'}</span>
      </Link>
    </li>
  )
}

/** Blocks and tasks that practise this mistake, as links: blocks first, being the quickest. */
function MistakePractice({ id }: { id: MistakeId }) {
  const tasks = PROGRAMMING_ITEMS.filter((t) => (isBlockQuestion(t) ? t.mistake === id : t.mistakes.includes(id))).slice(0, 4)
  if (!tasks.length) return null
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
      Practise it:
      {tasks.map((t) => <Link key={t.id} to={`/subjects/${PROGRAMMING_SUBJECT}/programming/${t.id}`} className="font-bold underline">{t.title}</Link>)}
    </span>
  )
}

/**
 * How AQA marks a program, from its mark schemes and its Marking guidance: C# (September
 * 2025). Folded away: it is for reading once, and the task screen applies it.
 */
function HowItIsMarked() {
  return (
    <details className="group rounded-2xl border border-rule bg-surface">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 font-bold sm:px-5">
        How AQA marks a program
        <span className="text-ink-2 transition-transform group-open:rotate-180" aria-hidden>▾</span>
      </summary>
      <div className="flex flex-col gap-2 border-t border-rule px-4 py-3 text-sm sm:px-5">
        <p><strong>Lettered marks.</strong> Up to four <em>design</em> marks come first: meaningful variable names, and choosing the right structure (a loop, selection). They are given for any genuine attempt, even if the code would not run. Then a <em>logic</em> mark for roughly each bullet in the question.</p>
        <p><strong>The last mark needs a working program.</strong> Most schemes say “Maximum N marks if any errors in code”: a mistake in the logic or the types caps you one below full marks. A minor slip such as a missing <code>;</code> does not. That is why every task here asks whether your program gave every row of its table.</p>
        <p><strong>Forgiven on paper:</strong> capital letters, spaces and indentation (the braces decide), a missing <code>;</code>, missing <code>using</code> and declarations, a prompt such as <code>Console.Write("Age? ")</code> before an input, or none. <code>Write</code> for <code>WriteLine</code> is usually accepted, unless the question wants separate lines. AQA also accepts <code>≥</code> and <code>=</code> for <code>==</code>, which a compiler does not: write real C#.</p>
        <p><strong>Never forgiven:</strong> printing a value the question says to return, or the reverse; a missing <code>$</code> before <code>{'{'}…{'}'}</code> in a string; an index that can run past the end; a calculation after the final output; a built-in search when it says to write your own.</p>
        <p><strong>Always attempt it.</strong> A blank answer scores nothing, but the design marks and the line that gets the input are there for any real try.</p>
      </div>
    </details>
  )
}
