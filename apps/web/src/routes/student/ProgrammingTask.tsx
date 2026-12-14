import { useEffect, useState } from 'react'
import { BLOCK_INFO, claimAnswer, isBlockQuestion, KIND_INFO, LEARN_CSHARP_LESSONS, learnCsharpLesson, mark, MISTAKES, plainModel, PROGRAMMING_SUBJECT, programmingScore, type MarkResult, type MistakeId, type ProgrammingCheck, type ProgrammingItem, type ProgrammingQuestion, type ProgrammingTask as Task } from '@study/shared'
import { Link, useParams } from 'react-router'
import { BackLink } from '../../components/BackLink.tsx'
import { RichText } from '../../components/RichText.tsx'
import { SpecNumber } from '../../components/SpecNumber.tsx'
import { AnswerBox, CodeView } from '../../components/programming/Code.tsx'
import { Feedback } from '../../components/questions/Feedback.tsx'
import { QuestionInput, type Answer } from '../../components/questions/QuestionInput.tsx'
import { QuestionPrompt } from '../../components/questions/QuestionPrompt.tsx'
import { blockGroup, PROGRAMMING_ITEMS, programmingItem } from '../../content/programming.ts'
import { logProgramming, removeProgramming } from '../../progress/store.ts'
import { useActivityTimer } from '../../progress/useActivityTimer.ts'
import { useProgress } from '../../progress/useProgress.ts'
import { bandLabel, markings } from './Programming.tsx'

const DRAFTS = 'study-companion.programming-drafts.v1'
/**
 * Enough to be a real attempt: a line of C#, not a letter typed to get past the button. A
 * building block's whole answer can be one short line, so it asks for half the model's length.
 */
const minAttempt = (task: Task) => Math.min(20, Math.floor(plainModel(task.model).replace(/\s/g, '').length / 2))

function readDraft(id: string): string {
  try {
    return (JSON.parse(localStorage.getItem(DRAFTS) ?? '{}') as Record<string, string>)[id] ?? ''
  } catch {
    return ''
  }
}
function saveDraft(id: string, text: string) {
  try {
    const all = JSON.parse(localStorage.getItem(DRAFTS) ?? '{}') as Record<string, string>
    if (text) all[id] = text
    else delete all[id]
    localStorage.setItem(DRAFTS, JSON.stringify(all))
  } catch {
    // Storage full or blocked: the answer stays on screen, it just is not kept.
  }
}

type Phase = 'write' | 'check' | 'mark' | 'done'

/**
 * One C# programming task (section 17), worked the way the exam is: write the program, trace it
 * by hand through the table, then mark it against AQA's lettered scheme. The scheme and the model
 * answer wait for an attempt, written here or on paper, because reading the answer first makes
 * the marking meaningless. Nothing is run: the table is what the program must give.
 */
export function ProgrammingTask() {
  const { taskId = '' } = useParams()
  const task = programmingItem(taskId)
  if (!task) {
    return (
      <article className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <BackLink to={`/subjects/${PROGRAMMING_SUBJECT}/programming`} label="Back to C# programming" />
        <p>That task is not in the app.</p>
      </article>
    )
  }
  // Keyed by task, so moving to the next task starts it afresh.
  return isBlockQuestion(task) ? <BlockScreen key={task.id} block={task} /> : <TaskScreen key={task.id} task={task} />
}

/** What the header calls an item: its kind of program, or a building block's group. */
function itemLabel(item: ProgrammingItem): string {
  const group = blockGroup(item.id)
  if (group) return `Building block · ${BLOCK_INFO[group].label}`
  if (isBlockQuestion(item) || !item.kind) return ''
  if (item.rung === 'final') return `Final question · ${[item.kind, ...item.also].map((k) => KIND_INFO[k].label.toLowerCase()).join(', ').replace(/^./, (c) => c.toUpperCase())}`
  return KIND_INFO[item.kind].label
}

/** The next item on the ladder, for the button after marking. */
function nextItem(item: ProgrammingItem): ProgrammingItem | undefined {
  return PROGRAMMING_ITEMS[PROGRAMMING_ITEMS.indexOf(item) + 1]
}

/**
 * A building block with one right answer (box 2): asked and marked as any question in the pack
 * is, with its worked answer after. Each answer is recorded like a marked task, so the page
 * shows its score; a wrong one adds the block's mistake to the student's count.
 */
function BlockScreen({ block }: { block: ProgrammingQuestion }) {
  const state = useProgress()
  const q = block.question
  const [answered, setAnswered] = useState<{ result: MarkResult; logId: string }>()
  const [round, setRound] = useState(0)
  useActivityTimer({ subjectId: PROGRAMMING_SUBJECT, topicId: block.topics[0], kind: 'programming' })
  const past = markings(state.programming, block.id)
  const next = nextItem(block)
  const back = `/subjects/${PROGRAMMING_SUBJECT}/programming`

  const record = (result: MarkResult) =>
    logProgramming({ taskId: block.id, topicId: block.topics[0]!, ticked: [], worked: result.correct, score: result.marksScored, marks: q.marks, mistakes: !result.correct && block.mistake ? [block.mistake] : [] })
  function submit(answer: Answer) {
    const result = mark(q, answer)
    setAnswered({ result, logId: record(result).id })
  }
  function claim() {
    if (!answered) return
    const result = claimAnswer(answered.result)
    removeProgramming(answered.logId)
    setAnswered({ result, logId: record(result).id })
  }

  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <BackLink to={back} label="Back to C# programming" />
      <header className="flex flex-col gap-1">
        <p className="text-xs font-bold uppercase tracking-[0.08em] accent-ink">{itemLabel(block)} · {q.marks} mark{q.marks === 1 ? '' : 's'} · {bandLabel(q.gradeBand)}</p>
        <h1 className="text-3xl font-bold leading-tight">{block.title} <SpecNumber code={block.specPoints.join(', ')} className="text-[0.5em] align-middle" /></h1>
        {past[0] && <p className="text-sm text-ink-2">Last time {past[0].score} of {past[0].marks}, {new Date(past[0].at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}.</p>}
      </header>
      <section aria-label="The question" className="flex flex-col gap-4">
        <QuestionPrompt question={q} />
        <QuestionInput key={round} subjectId={PROGRAMMING_SUBJECT} question={q} disabled={Boolean(answered)} onSubmit={submit} />
        {answered && <Feedback question={q} result={answered.result} onClaim={claim} />}
      </section>
      {answered && (
        <div className="flex flex-wrap gap-2">
          {next ? <Link to={`/subjects/${PROGRAMMING_SUBJECT}/programming/${next.id}`} className="btn btn-primary">Next: {next.title}</Link> : <Link to={back} className="btn btn-primary">All the tasks</Link>}
          <button type="button" onClick={() => { setAnswered(undefined); setRound((r) => r + 1) }} className="btn btn-secondary">Try this one again</button>
        </div>
      )}
      <LearnLinks task={block} />
    </article>
  )
}

function TaskScreen({ task }: { task: Task }) {
  const state = useProgress()
  const [text, setText] = useState(() => readDraft(task.id))
  const [onPaper, setOnPaper] = useState(false)
  const [phase, setPhase] = useState<Phase>('write')
  const [hints, setHints] = useState(0)
  const [worked, setWorked] = useState<boolean>()
  const [ticked, setTicked] = useState<Set<string>>(new Set())
  const [mistakes, setMistakes] = useState<Set<MistakeId>>(new Set())
  const [recorded, setRecorded] = useState<number>()
  useActivityTimer({ subjectId: PROGRAMMING_SUBJECT, topicId: task.topics[0], kind: 'programming' })
  useEffect(() => saveDraft(task.id, text), [task.id, text])

  const attempted = text.replace(/\s/g, '').length >= minAttempt(task) || onPaper
  const pseudo = task.language === 'pseudo'
  const points = [...task.scheme.design, ...task.scheme.logic]
  const score = programmingScore(task, ticked, worked ?? false)
  const past = markings(state.programming, task.id)
  const next = nextItem(task)
  const back = `/subjects/${PROGRAMMING_SUBJECT}/programming`

  function record() {
    logProgramming({ taskId: task.id, topicId: task.topics[0]!, ticked: [...ticked].sort(), worked: worked ?? false, score, marks: task.marks, mistakes: [...mistakes] })
    setRecorded(score)
    setPhase('done')
  }
  function again() {
    setPhase('write'); setWorked(undefined); setTicked(new Set()); setMistakes(new Set()); setRecorded(undefined); setHints(0)
  }

  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <BackLink to={back} label="Back to C# programming" />
      <header className="flex flex-col gap-1">
        <p className="text-xs font-bold uppercase tracking-[0.08em] accent-ink">{itemLabel(task)} · {task.marks} mark{task.marks === 1 ? '' : 's'} · {bandLabel(task.band)}</p>
        <h1 className="text-3xl font-bold leading-tight">{task.title} <SpecNumber code={task.specPoints.join(', ')} className="text-[0.5em] align-middle" /></h1>
        {past[0] && <p className="text-sm text-ink-2">Last marked {past[0].score} of {past[0].marks}, {new Date(past[0].at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}.</p>}
      </header>

      <Statement task={task} />

      {phase === 'write' && (
        <section aria-labelledby="write-heading" className="flex flex-col gap-3">
          <h2 id="write-heading" className="text-lg font-bold">Write it</h2>
          <AnswerBox value={text} onChange={setText} pseudo={pseudo} />
          <p id="answer-keys" className="text-xs text-ink-2">Tab indents three spaces, like the lines on the exam’s answer grid; press Esc, then Tab, to move on.{pseudo ? ' Type ← as <- if your keyboard has no arrow.' : ''} Your answer is kept on this device.</p>
          <Hints task={task} shown={hints} onMore={() => setHints((h) => Math.min(2, h + 1))} />
          <button type="button" onClick={() => setPhase('check')} disabled={!attempted} className="btn btn-primary w-fit">Check it by hand</button>
          {!attempted && (
            <p className="text-xs text-ink-2">
              Write your program first: the table and the mark scheme are for checking it, not reading instead of it.{' '}
              <button type="button" onClick={() => setOnPaper(true)} className="font-bold underline">I wrote it on paper</button>
            </p>
          )}
        </section>
      )}

      {phase !== 'write' && (
        <section aria-labelledby="check-heading" className="flex flex-col gap-3">
          <h2 id="check-heading" className="text-lg font-bold">Check it by hand</h2>
          <p className="text-sm text-ink-2">Trace your program through each row, as you would fill in a trace table: what it is given, what is typed, and exactly what it should print{task.checks.some((c) => c.call) ? ' or return' : ''}. Normal rows test it works, boundary rows sit either side of each limit. If you print a prompt such as <code>Age?</code> before an input, leave it out when you compare: AQA ignores prompts.</p>
          <CheckTable task={task} />
          {phase === 'check' ? (
            <div className="flex flex-col gap-2 rounded-xl border border-rule bg-surface p-4">
              <p className="font-bold">Did your program give every row exactly, with no crash and no endless loop?</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-primary" onClick={() => { setWorked(true); setPhase('mark') }}>Yes, every row</button>
                <button type="button" className="btn btn-secondary" onClick={() => { setWorked(false); setPhase('mark') }}>No, at least one was wrong</button>
              </div>
            </div>
          ) : (
            <p className="text-sm">{worked ? 'Your program gave every row.' : `Your program missed a row.${task.scheme.cap !== undefined ? ` AQA’s rule for code with an error applies: at most ${task.scheme.cap} of ${task.marks}.` : ''}`}</p>
          )}
        </section>
      )}

      {(phase === 'mark' || phase === 'done') && (
        <section aria-labelledby="mark-heading" className="@container flex flex-col gap-4">
          <h2 id="mark-heading" className="text-lg font-bold">Mark it like AQA</h2>
          <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-ink-3">Your answer</p>
              {text.trim() ? <CodeView code={text} label={pseudo ? 'Your pseudo-code' : 'Your C# program'} /> : <p className="rounded-lg border border-dashed border-rule p-3 text-sm text-ink-2">Written on paper. Have it beside you as you tick.</p>}
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-ink-3">Model answer, full marks</p>
              <CodeView code={task.model} marked label="The model answer, each line with the marks it earns" />
            </div>
          </div>
          {task.alternative && (
            <details className="rounded-xl border border-rule bg-surface px-4 py-2">
              <summary className="min-h-11 cursor-pointer py-2 font-bold">Another way that earns every mark</summary>
              <RichText source={task.alternative.note} className="text-sm" />
              <CodeView code={task.alternative.code} label="Another full-mark answer" />
            </details>
          )}

          <div className="flex flex-col gap-3 rounded-xl border border-rule bg-surface p-4">
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-ink-3">Tick each mark your program earns</p>
            {task.scheme.design.length > 0 && <p className="text-sm text-ink-2">Design marks are given for choosing the right approach, even if the code has errors.</p>}
            <ul className="flex flex-col gap-2">
              {points.map((p) => (
                <li key={p.letter}>
                  <label className="flex min-h-11 cursor-pointer items-start gap-3">
                    <input type="checkbox" disabled={phase === 'done'} checked={ticked.has(p.letter)} className="mt-1 h-5 w-5"
                      onChange={(e) => setTicked((s) => { const n = new Set(s); if (e.target.checked) n.add(p.letter); else n.delete(p.letter); return n })} />
                    <span className="mark-letter mt-0.5 shrink-0" aria-hidden>{p.letter}</span>
                    <span className="flex-grow text-sm"><RichText source={p.text} inline /></span>
                  </label>
                </li>
              ))}
            </ul>
            {task.scheme.cap !== undefined && <p className="text-sm text-ink-2">Maximum {task.scheme.cap} marks if any errors in code{worked === false ? ': yours missed a row, so this applies.' : '.'}</p>}
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-rule bg-surface p-4">
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-ink-3">Where marks are lost on this kind of question</p>
            {task.wrong.map((w, i) => (
              <div key={i} className="flex flex-col gap-1">
                <p className="text-sm font-bold">{MISTAKES[w.mistake]} <span className="font-normal text-ink-2">· loses {w.loses.join(' and ')}</span></p>
                <RichText source={w.why} className="text-sm" />
                <details>
                  <summary className="min-h-11 cursor-pointer py-2 text-sm font-bold underline">Show that answer</summary>
                  <CodeView code={w.code} label="An answer that loses marks" />
                </details>
              </div>
            ))}
            <fieldset className="flex flex-col gap-1 border-t border-rule pt-3">
              <legend className="text-sm font-bold">Did you make any of these? Tick them, and the Programming page keeps count.</legend>
              {task.mistakes.map((m) => (
                <label key={m} className="flex min-h-11 cursor-pointer items-start gap-3">
                  <input type="checkbox" disabled={phase === 'done'} checked={mistakes.has(m)} className="mt-1 h-5 w-5"
                    onChange={(e) => setMistakes((s) => { const n = new Set(s); if (e.target.checked) n.add(m); else n.delete(m); return n })} />
                  <span className="text-sm">{MISTAKES[m]}</span>
                </label>
              ))}
            </fieldset>
          </div>

          {phase === 'mark' ? (
            <button type="button" onClick={record} className="btn btn-primary btn-lg w-fit">Record {score} of {task.marks} marks</button>
          ) : (
            <div className="flex flex-col gap-3 rounded-xl border border-rule bg-surface p-4" role="status">
              <p className="text-lg font-bold">Recorded: {recorded} of {task.marks}</p>
              <div className="flex flex-wrap gap-2">
                {next ? <Link to={`/subjects/${PROGRAMMING_SUBJECT}/programming/${next.id}`} className="btn btn-primary">Next: {next.title}</Link> : <Link to={back} className="btn btn-primary">All the tasks</Link>}
                <button type="button" onClick={again} className="btn btn-secondary">Try this one again</button>
              </div>
            </div>
          )}
        </section>
      )}

      <LearnLinks task={task} />
    </article>
  )
}

/** The task as the paper prints it: the scenario, what is given, the bullets, the marks. */
function Statement({ task }: { task: Task }) {
  const pseudo = task.language === 'pseudo'
  const asks = pseudo ? `Write an algorithm, using pseudo-code, that${task.given ? ' follows the code above and' : ''}:`
    : task.requirements[0]!.startsWith('write a subroutine') ? 'Using C#, write a subroutine that meets these points:'
      : task.rung === 'blocks' ? `Write C# that${task.given ? ', with the code above,' : ''}:`
        : `Write a C# program that${task.given ? ' extends the code above so that it' : ''}:`
  return (
    <section aria-label="The task" className="flex flex-col gap-3 rounded-2xl border border-rule bg-surface p-4 sm:p-5">
      <RichText source={task.scenario} />
      {task.values.length > 0 && (
        <div className="flex flex-col gap-1 text-sm">
          <p>{task.values.length === 1 ? 'This variable already has a value' : 'These variables already have values'}:</p>
          <ul className="list-disc pl-5">
            {task.values.map((v) => <li key={v.name}><code className="font-bold">{v.name}</code> ({v.type}): <RichText source={v.about} inline /></li>)}
          </ul>
        </div>
      )}
      {task.subroutines.length > 0 && (
        <table className="w-full border-collapse text-sm">
          <caption className="pb-1 text-left text-sm">Subroutines the program can use:</caption>
          <thead><tr className="border-b border-rule text-left"><th className="py-1 pr-3">Subroutine</th><th className="py-1">Purpose</th></tr></thead>
          <tbody>
            {task.subroutines.map((s) => (
              <tr key={s.signature} className="border-b border-rule align-top last:border-0">
                <td className="py-2 pr-3"><code className="whitespace-nowrap font-bold">{s.signature}</code></td>
                <td className="py-2"><RichText source={s.purpose} inline /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {task.record && (
        <div className="flex flex-col gap-1">
          <p className="text-sm">The record structure, declared as AQA’s C# guide declares one:</p>
          <CodeView code={task.record} label="The record structure" />
        </div>
      )}
      {task.given && <CodeView code={task.given} label="The code you are given" />}
      <div className="flex flex-col gap-1">
        <p className="font-bold">{asks}</p>
        <ul className="list-disc pl-5">
          {task.requirements.map((r, i) => <li key={i}><RichText source={r} inline /></li>)}
        </ul>
      </div>
      <p className="text-sm text-ink-2">You should use meaningful variable names and {pseudo ? 'AQA pseudo-code' : 'C# syntax'} in your answer. <strong className="text-ink">[{task.marks} mark{task.marks === 1 ? '' : 's'}]</strong></p>
    </section>
  )
}

function Hints({ task, shown, onMore }: { task: Task; shown: number; onMore: () => void }) {
  return (
    <div className="flex flex-col gap-2">
      {shown >= 1 && <div className="rounded-xl border border-rule bg-panel p-3 text-sm"><RichText source={task.hints[0]} /></div>}
      {shown >= 2 && <CodeView code={task.hints[1]} label="A skeleton to fill in" />}
      {shown < 2 && (
        <button type="button" onClick={onMore} className="btn btn-secondary btn-sm w-fit">{shown === 0 ? 'Stuck? Show a hint' : 'Still stuck? Show a skeleton'}</button>
      )}
    </div>
  )
}

const KIND_LABEL: Record<ProgrammingCheck['kind'], string> = { normal: 'Normal', boundary: 'Boundary', erroneous: 'Erroneous' }
/**
 * What is typed or printed, a line of the program's to a line of the table. Joined with ⏎, a
 * line such as `Wrong, it is 144` wrapped on a phone and read as two lines of output; now a
 * line too long for the cell wraps with its continuation indented, so it reads as one.
 */
function Lines({ xs }: { xs: string[] }) {
  if (!xs.length) return <>(nothing)</>
  return <>{xs.map((x, i) => <span key={i} className="block pl-4 -indent-4">{x === '' ? '(blank)' : x}</span>)}</>
}

/** The hand-check table: one row per test, its kind, what it is given, and what it must give. */
function CheckTable({ task }: { task: Task }) {
  const hasValues = task.values.length > 0
  const hasCall = task.checks.some((c) => c.call)
  const hasRandom = task.checks.some((c) => c.random)
  // A program that reads nothing gets no "Typed in" column of "(nothing)", which on a phone
  // squeezed the given arrays onto three lines.
  const typed = task.checks.some((c) => c.input.length > 0)
  return (
    <div className="overflow-x-auto rounded-xl border border-rule bg-surface">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-rule text-left">
            <th className="px-3 py-2">Test</th>
            {hasValues && <th className="px-3 py-2">Given</th>}
            {hasCall && <th className="px-3 py-2">Called as</th>}
            {hasRandom && <th className="px-3 py-2">rGen.Next gives</th>}
            {typed && <th className="px-3 py-2">Typed in</th>}
            <th className="px-3 py-2">{hasCall ? 'Returns' : 'Should output'}</th>
          </tr>
        </thead>
        <tbody>
          {task.checks.map((c, i) => (
            <tr key={i} className="border-b border-rule align-top last:border-0">
              <td className="px-3 py-2">
                <span className="font-bold">{KIND_LABEL[c.kind]}</span>
                {c.note && <span className="block text-xs text-ink-2">{c.note}</span>}
              </td>
              {hasValues && (
                <td className="px-3 py-2 font-mono text-[13px]">
                  {task.values.map((v) => <GivenValue key={v.name} name={v.name} literal={c.values?.[v.name] ?? ''} />)}
                </td>
              )}
              {hasCall && <td className="px-3 py-2 font-mono text-[13px]">{c.call}</td>}
              {hasRandom && <td className="px-3 py-2 font-mono text-[13px]">{c.random?.length ? c.random.join(', ') : '(none)'}</td>}
              {typed && <td className="px-3 py-2 font-mono text-[13px]"><Lines xs={c.input} /></td>}
              <td className="px-3 py-2 font-mono text-[13px] font-bold">{c.call ? c.returns : <Lines xs={c.output} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {task.checks.some((c) => c.input.length > 1 || c.output.length > 1) && <p className="border-t border-rule px-3 py-2 text-xs text-ink-2">Each line in a cell is typed, or printed, on a line of its own. A line too long for the cell carries on indented.</p>}
      {hasRandom && <p className="border-t border-rule px-3 py-2 text-xs text-ink-2">A random number cannot be predicted, so each row says which numbers <code>rGen.Next</code> gives, in order. Trace your program with those, one for each time it calls <code>rGen.Next</code>: it should use every one, and no more.</p>}
    </div>
  )
}

/**
 * One given value in a row. A grid (`{{1, 2}, {3, 4}}`) or an array of records
 * (`{ new Item("A1", 5, 5), … }`) is printed an item to a line, so it reads as the grid or list
 * it is and a phone never breaks it mid-item; anything else on one line.
 */
function GivenValue({ name, literal }: { name: string; literal: string }) {
  const items = /^\{\s*(\{|new )/.test(literal) ? topLevelItems(literal) : undefined
  if (!items?.length) return <span className="block">{name} = {literal}</span>
  return (
    <span className="block">
      {name} = {'{'}
      {items.map((r, i) => <span key={i} className="block whitespace-nowrap pl-3">{r}{i < items.length - 1 ? ',' : ''}</span>)}
      {'}'}
    </span>
  )
}

/** The items of a C# array literal, split at its top-level commas: `{ {1, 2}, {3} }` gives `{1, 2}` and `{3}`. */
function topLevelItems(literal: string): string[] {
  const inner = literal.trim().slice(1, -1)
  const out: string[] = []
  let depth = 0
  let quoted = false
  let from = 0
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i]
    if (ch === '"') quoted = !quoted
    if (quoted) continue
    if (ch === '{' || ch === '(') depth++
    else if (ch === '}' || ch === ')') depth--
    else if (ch === ',' && depth === 0) { out.push(inner.slice(from, i).trim()); from = i + 1 }
  }
  out.push(inner.slice(from).trim())
  return out.filter(Boolean)
}

function LearnLinks({ task }: { task: ProgrammingItem }) {
  if (!task.learn.length) return null
  return (
    <p className="text-sm text-ink-2">
      Learn the C# it needs, and type it in and run it, in Learn C#:{' '}
      {task.learn.map((id, i) => (
        <span key={id}>
          {i > 0 && ' and '}
          <a href={learnCsharpLesson(id)} target="_blank" rel="noopener noreferrer" className="font-bold underline">{id} {LEARN_CSHARP_LESSONS[id]} <span aria-hidden>↗</span></a>
        </span>
      ))}
      .
    </p>
  )
}
