import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MISTAKES, modelLines, plainModel, PROGRAMMING_KINDS, PROGRAMMING_SUBJECT, ProgrammingFile, programmingScore, type ProgrammingTask } from './programming.ts'
import { specPoints } from './specPoints/index.ts'

const DIR = new URL('../../../supabase/seed/programming/', import.meta.url)
const CONTENT = new URL(`../../../supabase/seed/content/${PROGRAMMING_SUBJECT}/`, import.meta.url)
const files = readdirSync(DIR).filter((f) => f.endsWith('.json')).sort()
const byFile = files.map((f) => ({ file: f, tasks: ProgrammingFile.parse(JSON.parse(readFileSync(new URL(f, DIR), 'utf8'))).tasks }))
const tasks: ProgrammingTask[] = byFile.flatMap((f) => f.tasks)
const topicIds = new Set(readdirSync(CONTENT).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')))
const specCodes = new Set(specPoints(PROGRAMMING_SUBJECT).flatMap((s) => s.points.map((p) => p.code)))

/**
 * The C# programming tasks (backlog section 17). The schema holds each task's own shape (its
 * scheme adds up, its letters run A, B, C, each logic mark is on a model line); these hold the
 * collection. That the answers are right is held by real .NET in CI: check-programming.mjs.
 */
describe('the programming tasks', () => {
  it('are filed one kind to a file, named for the kind', () => {
    for (const { file, tasks } of byFile) {
      expect(PROGRAMMING_KINDS as readonly string[]).toContain(file.replace('.json', ''))
      for (const t of tasks) expect(t.kind, t.id).toBe(file.replace('.json', ''))
    }
  })

  it('have ids used once', () => {
    const ids = tasks.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('cite real Computer Science topics and specification points', () => {
    for (const t of tasks) {
      for (const id of t.topics) expect(topicIds.has(id), `${t.id}: topic ${id}`).toBe(true)
      for (const c of t.specPoints) expect(specCodes.has(c), `${t.id}: spec ${c}`).toBe(true)
    }
  })

  it('print C# in the AQA guide’s style: three spaces a level, no tabs, braces on every block', () => {
    for (const t of tasks) {
      for (const [what, code] of [['model', plainModel(t.model)], ['alternative', t.alternative?.code ?? ''], ...t.wrong.map((w, i) => [`wrong ${i + 1}`, w.code])] as const) {
        for (const line of code.split('\n')) {
          expect(line, `${t.id} ${what}`).not.toMatch(/\t/)
          expect((line.match(/^ */)![0].length) % 3, `${t.id} ${what}: "${line}"`).toBe(0)
          expect(line, `${t.id} ${what}`).not.toMatch(/\b(if|while|for|foreach)\b.*\)\s*[^\s{].*;\s*$/)
        }
      }
    }
  })

  it('never show a mark marker outside the model answer', () => {
    for (const t of tasks) {
      for (const code of [t.alternative?.code ?? '', ...t.wrong.map((w) => w.code), t.hints[1]]) expect(code, t.id).not.toMatch(/\/\/\s*@[A-L]/)
    }
  })

  it('give every wrong answer a different program from the model', () => {
    for (const t of tasks) for (const w of t.wrong) expect(w.code.trim(), t.id).not.toBe(plainModel(t.model).trim())
  })

  it('offer mistakes from the examiner reports’ list, each wrong answer’s own among them', () => {
    for (const t of tasks) {
      for (const m of t.mistakes) expect(MISTAKES, t.id).toHaveProperty(m)
      for (const w of t.wrong) expect(t.mistakes, `${t.id} wrong answer's ${w.mistake}`).toContain(w.mistake)
    }
  })
})

describe('marking a task', () => {
  const task = { marks: 7, scheme: { design: [{ letter: 'A', text: 'a' }, { letter: 'B', text: 'b' }], logic: 'CDEFG'.split('').map((letter) => ({ letter, text: letter })), cap: 6 } }

  it('gives a mark a letter, each letter once, and ignores letters the scheme does not have', () => {
    expect(programmingScore(task, ['A', 'C', 'C', 'Z'], true)).toBe(2)
  })

  it('caps the score when the program did not give every row, as AQA caps code with an error', () => {
    expect(programmingScore(task, 'ABCDEFG', true)).toBe(7)
    expect(programmingScore(task, 'ABCDEFG', false)).toBe(6)
    expect(programmingScore(task, 'ABC', false)).toBe(3)
    expect(programmingScore({ ...task, scheme: { ...task.scheme, cap: undefined } }, 'ABCDEFG', false)).toBe(7)
  })

  it('reads the mark letters off a model line and leaves the code as printed', () => {
    expect(modelLines('int a = 1; // @C\nif (a > 0) // @D, E\n{\n}')).toEqual([
      { code: 'int a = 1;', letters: ['C'] },
      { code: 'if (a > 0)', letters: ['D', 'E'] },
      { code: '{', letters: [] },
      { code: '}', letters: [] },
    ])
  })
})
