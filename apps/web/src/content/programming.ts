import { PROGRAMMING_KINDS, ProgrammingFile, type ProgrammingTask } from '@study/shared'

/**
 * The C# programming tasks (backlog section 17), read once. Only the Programming screens and
 * the topic page's "Practise this in C#" import this, each on demand, so the tasks stay out of
 * the first load and out of the topic page's own chunk.
 */
const files = import.meta.glob('../../../../supabase/seed/programming/*.json', { eager: true, import: 'default' })

/** Every task, in kind order (A to G) and in its file's order within a kind. */
export const PROGRAMMING_TASKS: ProgrammingTask[] = Object.entries(files)
  .map(([path, raw]) => ({ kind: path.replace(/^.*\//, '').replace('.json', ''), tasks: ProgrammingFile.parse(raw).tasks }))
  .sort((a, b) => PROGRAMMING_KINDS.indexOf(a.kind as never) - PROGRAMMING_KINDS.indexOf(b.kind as never))
  .flatMap((f) => f.tasks)

export function programmingTask(id: string): ProgrammingTask | undefined {
  return PROGRAMMING_TASKS.find((t) => t.id === id)
}

/** The tasks that practise a topic, the ones whose main topic it is first. */
export function tasksForTopic(topicId: string): ProgrammingTask[] {
  const hits = PROGRAMMING_TASKS.filter((t) => t.topics.includes(topicId))
  return [...hits.filter((t) => t.topics[0] === topicId), ...hits.filter((t) => t.topics[0] !== topicId)]
}
