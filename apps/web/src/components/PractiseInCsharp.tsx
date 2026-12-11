import { Link } from 'react-router'
import { PROGRAMMING_SUBJECT } from '@study/shared'
import { Smiley } from './Smiley.tsx'
import { blocksForTopic, tasksForTopic } from '../content/programming.ts'
import { useProgress } from '../progress/useProgress.ts'

/**
 * "Practise this in C#" on a Computer Science topic page (section 17): the programming tasks
 * that practise the topic, each with its latest score, and a line for its building blocks (the
 * first not yet tried is the link). Loaded on demand (React.lazy), so the
 * tasks stay out of the topic page's own chunk. Nothing is shown for a topic no task practises.
 */
export default function PractiseInCsharp({ topicId }: { topicId: string }) {
  const state = useProgress()
  const tasks = tasksForTopic(topicId)
  const blocks = blocksForTopic(topicId)
  if (!tasks.length && !blocks.length) return null
  const latest = (id: string) => state.programming.filter((l) => !l.removed && l.taskId === id).sort((a, b) => b.at.localeCompare(a.at))[0]
  return (
    <section aria-labelledby="csharp-heading" className="flex flex-col gap-2">
      <h2 id="csharp-heading" className="chip w-fit" style={{ '--chip': '#4a6fa5' } as React.CSSProperties}><Smiley>⌨️</Smiley>Practise this in C#</h2>
      <p className="text-sm text-ink-2">
        Paper 1 asks you to write programs like these in C#, on paper. All of them are on the{' '}
        <Link to={`/subjects/${PROGRAMMING_SUBJECT}/programming`} className="font-bold underline">C# programming</Link> page.
      </p>
      {blocks.length > 0 && (
        <p className="text-sm">
          <Link to={`/subjects/${PROGRAMMING_SUBJECT}/programming/${(blocks.find((b) => !latest(b.id)) ?? blocks[0]!).id}`} className="font-bold underline">
            {blocks.length} building block{blocks.length === 1 ? '' : 's'}
          </Link>{' '}
          <span className="text-ink-2">practise the pieces first: {blocks.filter((b) => latest(b.id)).length} tried.</span>
        </p>
      )}
      {tasks.length > 0 && <ul className="flex flex-col divide-y divide-rule rounded-2xl border border-rule bg-surface">
        {tasks.map((t) => {
          const last = latest(t.id)
          return (
            <li key={t.id}>
              <Link to={`/subjects/${PROGRAMMING_SUBJECT}/programming/${t.id}`} className="flex min-h-11 items-center justify-between gap-3 px-4 py-2 text-sm hover:bg-panel">
                <span><span className="font-bold">{t.title}</span><span className="text-ink-2"> · {t.marks} marks</span></span>
                <span className={last ? 'font-bold' : 'text-ink-2'}>{last ? `${last.score} of ${last.marks}` : 'Not tried'}</span>
              </Link>
            </li>
          )
        })}
      </ul>}
    </section>
  )
}
