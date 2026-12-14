import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { mark } from './marking.ts'
import { ANSWER_SLOT, BLOCK_GROUPS, BlocksFile, GAP, gapFills, isBlockQuestion, MISTAKES, modelLines, optionCode, plainModel, PROGRAMMING_KINDS, PROGRAMMING_SUBJECT, ProgrammingFile, programmingScore, type ProgrammingQuestion, type ProgrammingTask } from './programming.ts'
import { run as runPseudo } from './generators/computer-science/pseudo.ts'
import { specPoints } from './specPoints/index.ts'

const DIR = new URL('../../../supabase/seed/programming/', import.meta.url)
const CONTENT = new URL(`../../../supabase/seed/content/${PROGRAMMING_SUBJECT}/`, import.meta.url)
const files = readdirSync(DIR).filter((f) => f.endsWith('.json')).sort()
const byFile = files.map((f) => ({ file: f, tasks: ProgrammingFile.parse(JSON.parse(readFileSync(new URL(f, DIR), 'utf8'))).tasks }))
const BLOCKS_DIR = new URL('blocks/', DIR)
const blockFiles = readdirSync(BLOCKS_DIR).filter((f) => f.endsWith('.json')).sort()
const blocks = blockFiles.map((f) => ({ file: f, items: BlocksFile.parse(JSON.parse(readFileSync(new URL(f, BLOCKS_DIR), 'utf8'))) }))
const blockItems = blocks.flatMap((b) => b.items)
const questions: ProgrammingQuestion[] = blockItems.filter(isBlockQuestion)
const tasks: ProgrammingTask[] = [...byFile.flatMap((f) => f.tasks), ...blockItems.filter((i): i is ProgrammingTask => !isBlockQuestion(i))]
const topicIds = new Set(readdirSync(CONTENT).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', '')))
const specCodes = new Set(specPoints(PROGRAMMING_SUBJECT).flatMap((s) => s.points.map((p) => p.code)))

/**
 * The C# programming tasks (backlog section 17). The schema holds each task's own shape (its
 * scheme adds up, its letters run A, B, C, each logic mark is on a model line); these hold the
 * collection. That the answers are right is held by real .NET in CI: check-programming.mjs.
 */
describe('the programming tasks', () => {
  it('are filed one kind to a file, named for the kind, and the final questions in final.json', () => {
    for (const { file, tasks } of byFile) {
      const name = file.replace('.json', '')
      if (name === 'final') {
        for (const t of tasks) expect(t.rung, t.id).toBe('final')
        continue
      }
      expect(PROGRAMMING_KINDS as readonly string[]).toContain(name)
      for (const t of tasks) {
        expect(t.kind, t.id).toBe(name)
        expect(t.rung, t.id).toBe('exam')
      }
    }
  })

  it('have ids used once, blocks and tasks together, since one route opens both', () => {
    const ids = [...tasks, ...questions].map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('cite real Computer Science topics and specification points', () => {
    for (const t of [...tasks, ...questions]) {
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

/** The whole of a question's prompt and options, for checks on what it shows. */
const csharpBlocks = (text: string) => [...text.matchAll(/```csharp\n([\s\S]*?)\n```/g)].map((m) => m[1]!)

/**
 * The building blocks (box 2). .NET runs their code in CI (check-programming.mjs); these hold
 * what it cannot see: that the code run is the code shown, and that the app's own marker agrees
 * with what the code prints.
 */
describe('the building blocks', () => {
  it('are filed one group to a file, every group with blocks, about 60 in all', () => {
    expect(blockFiles.map((f) => f.replace('.json', ''))).toEqual([...BLOCK_GROUPS].sort())
    for (const b of blocks) expect(b.items.length, b.file).toBeGreaterThanOrEqual(8)
    expect(blockItems.length).toBeGreaterThanOrEqual(60)
  })

  it('run the code they print, word for word, and run every piece of code they print', () => {
    for (const b of questions) {
      const shown = csharpBlocks(b.question.prompt)
      if (shown.length) expect(b.run, `${b.id}: a prompt with C# in it needs a run`).toBeDefined()
      if (b.run?.shown) expect(b.question.prompt, b.id).toContain(b.run.code)
    }
  })

  it('print a gap only where the run puts the answers, and only with options that are code', () => {
    for (const b of questions) {
      const gap = b.run?.code.includes(GAP)
      if (gap && b.question.type === 'multiple-choice') for (const o of b.question.options) expect(optionCode(o), `${b.id}: ${o}`).toBeDefined()
      if (!gap) expect(b.question.prompt.includes(GAP), `${b.id}: a gap in the prompt that nothing fills`).toBe(false)
    }
  })

  it('mark what the code prints as right: the answer is the output, or the number of lines', () => {
    let n = 0
    for (const b of questions) {
      const r = b.run
      if (!r || r.code.includes(GAP) || !r.compiles) continue
      const q = b.question
      n++
      if (r.answer === 'stated') {
        // The code is run to prove what the prompt says of it ("it prints 15"); the answer is about why.
        for (const line of r.output) expect(q.prompt, `${b.id}: the prompt says it prints ${line}`).toContain(line)
      } else if (r.answer === 'lines') {
        expect(q.type === 'numeric' && q.answer, b.id).toBe(r.output.length)
      } else if (q.type === 'multiple-choice') {
        const plain = (o: string) => optionCode(o) ?? o
        const printed = r.output.join('\n')
        expect(q.options.map(plain).filter((o) => o === printed), `${b.id}: one option is what it prints`).toEqual([printed])
        expect(plain(q.options[q.correct[0]!]!), b.id).toBe(printed)
      } else {
        expect(mark(q, r.output.join('\n')).correct, `${b.id}: ${JSON.stringify(r.output)} is marked wrong`).toBe(true)
      }
    }
    expect(n).toBeGreaterThan(15)
  })

  it('refuse every answer that looks right and is not, and accept every listed one', () => {
    for (const b of questions) {
      if (!b.run?.code.includes(GAP)) continue
      const q = b.question
      const { right, wrong } = gapFills(b)
      if (q.type === 'short-text' || q.type === 'numeric') {
        for (const f of right) expect(mark(q, f).correct, `${b.id}: ${f}`).toBe(true)
        for (const f of b.wrongFills) expect(mark(q, f).correct, `${b.id}: ${f} is marked right`).toBe(false)
        // The same code with the statement's semicolon, as it is often typed.
        if (q.type === 'short-text') for (const f of right) expect(mark(q, `${f};`).correct, `${b.id}: ${f};`).toBe(true)
      }
      expect(right.length + wrong.length, b.id).toBeGreaterThan(1)
    }
  })

  it('print C# in the AQA guide’s style, as the tasks do', () => {
    for (const b of questions) {
      for (const code of [...csharpBlocks(b.question.prompt), b.run?.shown ? b.run.code : '']) {
        for (const line of code.split('\n')) {
          expect(line, b.id).not.toMatch(/\t/)
          expect((line.match(/^ */)![0].length) % 3, `${b.id}: "${line}"`).toBe(0)
        }
      }
    }
  })

  it('do not make the right option the longest one more often than chance', () => {
    const mcqs = questions.map((b) => b.question).filter((q) => q.type === 'multiple-choice')
    const longest = mcqs.filter((q) => {
      const lengths = q.options.map((o) => o.length)
      return lengths[q.correct[0]!] === Math.max(...lengths) && lengths.filter((l) => l === Math.max(...lengths)).length === 1
    })
    expect(longest.length / mcqs.length).toBeLessThanOrEqual(0.4)
  })
})

/**
 * Records are asked in pseudo-code on the paper, so those tasks are answered in it, and .NET
 * cannot run them: the pack's own interpreter does, as check-programming.mjs runs the C# ones.
 */
describe('the pseudo-code tasks', () => {
  const pseudo = tasks.filter((t) => t.language === 'pseudo')
  const program = (t: ProgrammingTask, answer: string) => (t.given ? (t.given.includes(ANSWER_SLOT) ? t.given.replace(ANSWER_SLOT, answer) : `${t.given}\n${answer}`) : answer)
  const attempt = (t: ProgrammingTask, answer: string, input: string[]) => {
    try {
      return runPseudo(program(t, answer), { inputs: input }).lines
    } catch (e) {
      return `fails: ${(e as Error).message}`
    }
  }

  it('are the records tasks the paper asks in pseudo-code', () => {
    expect(pseudo.length).toBeGreaterThanOrEqual(2)
    for (const t of pseudo) expect(t.kind, t.id).toBe('records')
  })

  it('give every row of the table with the model answer, and the other way', () => {
    for (const t of pseudo) {
      for (const [what, code] of [['model', plainModel(t.model)], ['alternative', t.alternative?.code]] as const) {
        if (!code) continue
        for (const row of t.checks) expect(attempt(t, code, row.input), `${t.id} ${what}, input ${JSON.stringify(row.input)}`).toEqual(row.output)
      }
    }
  })

  it('go wrong on at least one row with each common wrong answer', () => {
    for (const t of pseudo) {
      t.wrong.forEach((w, i) => {
        const fails = t.checks.some((row) => JSON.stringify(attempt(t, w.code, row.input)) !== JSON.stringify(row.output))
        expect(fails, `${t.id} wrong ${i + 1} gives every row`).toBe(true)
      })
    }
  })

  it('offer no mistake that only C# can make', () => {
    for (const t of pseudo) for (const m of t.mistakes) expect(['no-convert', 'output-keyword', 'join', 'wrong-type'], `${t.id}: ${m}`).not.toContain(m)
  })

  it('read the whole of what they type: every row uses every input line', () => {
    for (const t of pseudo) {
      for (const row of t.checks) expect(runPseudo(program(t, plainModel(t.model)), { inputs: row.input }).inputsRead, `${t.id} ${JSON.stringify(row.input)}`).toBe(row.input.length)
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
