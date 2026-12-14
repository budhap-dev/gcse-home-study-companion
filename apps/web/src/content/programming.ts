import { BLOCK_GROUPS, BlocksFile, isBlockQuestion, PROGRAMMING_KINDS, ProgrammingFile, type BlockGroup, type ProgrammingItem, type ProgrammingTask } from '@study/shared'

/**
 * The C# programming tasks (backlog section 17), read once. Only the Programming screens and
 * the topic page's "Practise this in C#" import this, each on demand, so the tasks stay out of
 * the first load and out of the topic page's own chunk.
 */
const files = import.meta.glob('../../../../supabase/seed/programming/*.json', { eager: true, import: 'default' })
const blockFiles = import.meta.glob('../../../../supabase/seed/programming/blocks/*.json', { eager: true, import: 'default' })
const name = (path: string) => path.replace(/^.*\//, '').replace('.json', '')

/** Where a file's tasks go on the ladder: the kinds in order (A to G, then records), then the final questions. */
const fileOrder = (file: string) => (file === 'final' ? PROGRAMMING_KINDS.length : PROGRAMMING_KINDS.indexOf(file as never))

/** The exam-sized tasks, in kind order and in their file's order within a kind, then the final questions. */
export const EXAM_TASKS: ProgrammingTask[] = Object.entries(files)
  .map(([path, raw]) => ({ file: name(path), tasks: ProgrammingFile.parse(raw).tasks }))
  .sort((a, b) => fileOrder(a.file) - fileOrder(b.file))
  .flatMap((f) => f.tasks)

/** The building blocks (box 2), group by group in the plan's order, each group in its file's order. */
export const BLOCKS: { group: BlockGroup; items: ProgrammingItem[] }[] = Object.entries(blockFiles)
  .map(([path, raw]) => ({ group: name(path) as BlockGroup, items: BlocksFile.parse(raw) }))
  .sort((a, b) => BLOCK_GROUPS.indexOf(a.group) - BLOCK_GROUPS.indexOf(b.group))

/** Everything on the ladder, in the order the page lists it: the blocks, then the exam tasks. */
export const PROGRAMMING_ITEMS: ProgrammingItem[] = [...BLOCKS.flatMap((g) => g.items), ...EXAM_TASKS]

/** Every task the student writes and marks by hand, blocks included. */
export const PROGRAMMING_TASKS: ProgrammingTask[] = PROGRAMMING_ITEMS.filter((i): i is ProgrammingTask => !isBlockQuestion(i))

const groupOf = new Map(BLOCKS.flatMap((g) => g.items.map((i) => [i.id, g.group] as const)))
/** The group a building block is filed under; undefined for an exam task. */
export const blockGroup = (id: string): BlockGroup | undefined => groupOf.get(id)

export function programmingItem(id: string): ProgrammingItem | undefined {
  return PROGRAMMING_ITEMS.find((t) => t.id === id)
}

export function programmingTask(id: string): ProgrammingTask | undefined {
  return PROGRAMMING_TASKS.find((t) => t.id === id)
}

/** Marks a block or task is out of. */
export const itemMarks = (item: ProgrammingItem) => (isBlockQuestion(item) ? item.question.marks : item.marks)

/** The exam tasks that practise a topic, the ones whose main topic it is first. */
export function tasksForTopic(topicId: string): ProgrammingTask[] {
  const hits = EXAM_TASKS.filter((t) => t.topics.includes(topicId))
  return [...hits.filter((t) => t.topics[0] === topicId), ...hits.filter((t) => t.topics[0] !== topicId)]
}

/** The building blocks that practise a topic. */
export function blocksForTopic(topicId: string): ProgrammingItem[] {
  return BLOCKS.flatMap((g) => g.items).filter((i) => i.topics.includes(topicId))
}
