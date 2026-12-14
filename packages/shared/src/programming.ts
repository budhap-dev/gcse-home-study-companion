import { z } from 'zod'
import { GradeBand, RichText, Slug } from './content/common.ts'
import { Question } from './content/questions.ts'

/**
 * C# programming practice for AQA Paper 1 (backlog section 17, 10 December 2026).
 *
 * Paper 1 gives 42 to 46 of its 90 marks to writing C# on paper, in seven kinds of program
 * that come back every year. A task here is one such question, written in the paper's shape
 * with our own scenario (the papers belong to AQA and this repository is public), and marked
 * the way AQA marks it: lettered design marks, then logic marks, and a cap when the code has
 * an error. Nothing runs in the app (owner, 10 December 2026): the student writes the program,
 * traces it by hand through the task's table, and ticks the scheme. CI compiles and runs
 * every model answer and every common wrong answer with real `dotnet`
 * (supabase/scripts/check-programming.mjs), so the answers and tables are known to be right.
 */

/** The only subject with programming practice: AQA 8525, whose Paper 1 is sat in C#. */
export const PROGRAMMING_SUBJECT = 'computer-science'

/** The family's own Learn C# app; a lesson is `#/lesson/<id>`. */
export const LEARN_CSHARP_URL = 'https://red-dune-0f7372e10.7.azurestaticapps.net/'
export const learnCsharpLesson = (id: string) => `${LEARN_CSHARP_URL}#/lesson/${id}`

/** Learn C#'s Module 1, the C# the GCSE needs, as its syllabus names the lessons (read 10 December 2026). */
export const LEARN_CSHARP_LESSONS: Record<string, string> = {
  '1.1': 'Hello World and the shape of a C# program',
  '1.2': 'Variables, data types and constants',
  '1.3': 'Console input, output and formatting',
  '1.4': 'Operators and expressions',
  '1.5': 'Selection: if, else, switch, pattern matching',
  '1.6': 'Iteration: for, while, do-while, foreach',
  '1.7': 'Arrays: 1D, 2D and jagged',
  '1.8': 'Strings and text handling',
  '1.9': 'Methods: parameters, return values, overloading',
  '1.10': 'Type conversion, casting, Math and Random',
  '1.11': 'Errors, exceptions and debugging',
}

/**
 * The seven kinds of program on every Paper 1, A to G in the plan's order, then records: asked
 * every year since 2023, in pseudo-code on the paper and as a `struct` in AQA's C# guide.
 */
export const PROGRAMMING_KINDS = ['tiers', 'repeat', 'strings', 'arrays', 'subroutines', 'grids', 'random', 'records'] as const
export const ProgrammingKind = z.enum(PROGRAMMING_KINDS)
export type ProgrammingKind = z.infer<typeof ProgrammingKind>

export const KIND_INFO: Record<ProgrammingKind, { label: string; about: string }> = {
  tiers: { label: 'Calculate in tiers', about: 'Input, a charge or score worked out in bands, a floor or a cap, output.' },
  repeat: { label: 'Repeat until right', about: 'Keep asking until the input is right, counting the tries.' },
  strings: { label: 'Work with strings', about: 'Characters by position, Substring, Length, building text from parts.' },
  arrays: { label: 'Work through an array', about: 'Your own search, the smallest or largest, never past the end.' },
  subroutines: { label: 'Subroutines', about: 'Write one that takes a parameter and returns, or call the ones a table describes.' },
  grids: { label: 'Two-dimensional arrays', about: 'A grid: count, check a row, find a cell.' },
  random: { label: 'Random numbers', about: 'rGen.Next(a, b), where b itself never comes out.' },
  records: { label: 'Records', about: 'Fields with names: make a record, read a field, change one. In C# a struct; on the paper, AQA pseudo-code.' },
}

/**
 * The building blocks (box 2) come in six groups, the pieces the plan names, rather than by
 * kind of program: a block is one line or three, not a program of any kind yet.
 */
export const BLOCK_GROUPS = ['io', 'numbers', 'strings', 'conditions', 'loops', 'fixing'] as const
export const BlockGroup = z.enum(BLOCK_GROUPS)
export type BlockGroup = z.infer<typeof BlockGroup>

export const BLOCK_INFO: Record<BlockGroup, { label: string; about: string }> = {
  io: { label: 'Input, output and types', about: 'Read a value, convert it, keep it in the right type, and print it with + or $"…".' },
  numbers: { label: 'Division, remainder and random', about: '/ and % on whole numbers, the order a sum is worked in, and rGen.Next with the right bounds.' },
  strings: { label: 'Strings', about: 'Length, Substring, IndexOf, a character by its position, and character codes.' },
  conditions: { label: 'Conditions', about: 'One condition, two joined with && or ||, a range check, and else if in the right order.' },
  loops: { label: 'Loops', about: 'for, while, do … while and foreach: how many times each runs, and when it stops.' },
  fixing: { label: 'Gaps, errors and test plans', about: 'Fill the gaps, find the syntax and the logic errors, rewrite a loop, choose test data.' },
}

/** The ladder: short blocks, exam-sized programs, and the paper's big last question. */
export const ProgrammingRung = z.enum(['blocks', 'exam', 'final'])
export type ProgrammingRung = z.infer<typeof ProgrammingRung>

export const RUNG_INFO: Record<ProgrammingRung, { label: string; about: string }> = {
  blocks: { label: 'Building blocks', about: 'One to three lines: the pieces every program is made of.' },
  exam: { label: 'Exam programs', about: 'The size of a real question, 4 to 8 marks.' },
  final: { label: 'Final questions', about: '8 to 11 marks, like the last question on the paper.' },
}

/**
 * The mistakes AQA's examiner reports name, June 2022 to June 2025, then the slips the
 * building blocks practise (from `wrong-type` on) rather than a line the reports quote, and
 * `and-or`, which the 2025 mark scheme gives a mark for getting right. While marking, the student ticks the ones they made, and a building block
 * missed adds its own; the Programming page counts them across tasks.
 */
export const MISTAKES = {
  'no-loop': 'No loop where the task says “repeat until” or “keep asking”',
  'or-not-tested': 'A condition like name == "A" || "B" that does not test the variable each time',
  boundary: 'A limit on the wrong side: < where it needed <=, or “inclusive” misread',
  'band-order': 'Bands checked in the wrong order, so one of them is never reached',
  'output-keyword': 'OUTPUT or print written instead of Console.WriteLine',
  'output-vs-return': 'Printed a value the task says to return, or returned one it says to output',
  'off-by-one': 'A loop that runs one time too many or one too few',
  'out-of-range': 'An index that can go past the end of the array or the string',
  'substring-from-1': 'Substring or an index counted from 1 instead of 0',
  'no-convert': 'Input used as a number without Convert.ToInt32 or Convert.ToDouble',
  'start-at-zero': 'The smallest value started at 0 instead of the first item',
  'given-not-used': 'A subroutine the task gives was not used, or was called wrongly',
  'output-placement': 'The output in the wrong place: inside the loop, or before the last change',
  'missed-requirement': 'A bullet in the task left out',
  'record-field': 'A whole record used where one of its fields was meant: B1 for B1.price',
  'wrong-type': 'A value kept in the wrong type: a price in an int, a number left as text',
  join: 'Text joined wrongly: a comma for +, a missing $ before {…}, or numbers joined as digits',
  'whole-division': 'Two whole numbers divided when the answer needed its decimals, or / and % mixed up',
  'fixed-position': 'A position or length written into the code that should come from the data (Length, IndexOf)',
  'random-bounds': 'rGen.Next(1, 6) for 1 to 6: the second number itself never comes out',
  'and-or': '&& and || mixed up, so a loop meant to stop on either of two things stops on one only, or never',
} as const
export type MistakeId = keyof typeof MISTAKES
const MistakeId = z.enum(Object.keys(MISTAKES) as [MistakeId, ...MistakeId[]])

const Letter = z.string().regex(/^[A-L]$/)
const SchemePoint = z.object({ letter: Letter, text: RichText })

/**
 * A C# type a given variable can have: a simple type, an array of one (`int[]`), a grid of one
 * (`int[,]`), or a record the task's `record` declares (`Item[]`), whose name starts with a capital.
 */
const CsType = z.string().regex(/^(int|double|string|char|bool|[A-Z]\w*)(\[\]|\[,\])?$/, 'a C# type such as int, int[], int[,] or a record name')

/**
 * One row of the hand-check table. `values` sets the variables the task says already have
 * values (C# literals, as `{3, -1, 4}` for an array); `input` is what is typed, one line each;
 * `output` is every line the program should print. A task that asks for a subroutine says how
 * it is called (`call`), and the row gives what that call should return.
 */
const Check = z.object({
  kind: z.enum(['normal', 'boundary', 'erroneous']),
  values: z.record(z.string(), z.string()).optional(),
  input: z.array(z.string()),
  call: z.string().optional(),
  returns: z.string().optional(),
  output: z.array(z.string()),
  /**
   * The numbers `rGen.Next` gives in this row, in order. The row is a trace of one run: the
   * student follows their program with these as the random numbers, and CI makes `rGen` give
   * exactly these, refusing one its bounds could not give and a row that draws more or fewer.
   */
  random: z.array(z.number().int()).optional(),
  /** Why the row is there, when it is not obvious: "8 characters is the shortest allowed". */
  note: z.string().optional(),
})
export type ProgrammingCheck = z.infer<typeof Check>

/** Where the student's answer goes inside given code. */
export const ANSWER_SLOT = '/* your code */'

export const ProgrammingTask = z
  .object({
    id: Slug,
    title: z.string().min(3),
    /** The kind of program, A to G. A building block is a piece of one, filed by its group instead. */
    kind: ProgrammingKind.optional(),
    /** A final question mixes kinds, as the paper's last question does: `kind` is the main one, these the rest. */
    also: z.array(ProgrammingKind).default([]),
    rung: ProgrammingRung,
    marks: z.number().int().min(1).max(12),
    band: GradeBand,
    /** AQA 8525 section numbers: 3.1.1 to 3.1.4, 3.2.1 to 3.2.11. */
    specPoints: z.array(z.string().regex(/^3\.(1\.[1-4]|2\.([1-9]|1[01]))$/)).min(1),
    /** The Computer Science topics this practises, the main one first. */
    topics: z.array(Slug).min(1),
    /** Learn C# lessons that teach what it needs. */
    learn: z.array(z.string().refine((id) => id in LEARN_CSHARP_LESSONS, 'a Learn C# Module 1 lesson')).default([]),
    scenario: RichText,
    /** The bullet list of what the program must do, as the paper prints it. */
    requirements: z.array(RichText).min(1),
    /** Variables that already have values when the program starts. */
    values: z.array(z.object({ name: z.string().regex(/^[a-zA-Z]\w*$/), type: CsType, about: RichText })).default([]),
    /** Subroutines the program may call, described as the paper describes them in a table. */
    subroutines: z.array(z.object({ signature: z.string().min(3), purpose: RichText })).default([]),
    /** Working C# behind `subroutines`, for the CI check only: never shown. */
    support: z.string().optional(),
    /** A record structure the task gives: a C# `struct`, shown above the code, as AQA's C# guide declares one. */
    record: z.string().optional(),
    /**
     * The language the answer is written in. The paper asks records in AQA pseudo-code, so a
     * pseudo-code task is checked by the pack's own interpreter (pseudo.ts) in programming.test.ts,
     * not by .NET; its given code and answers are pseudo-code, and its rows give only input.
     */
    language: z.enum(['csharp', 'pseudo']).default('csharp'),
    /** Code printed in the task; the answer goes where it holds ANSWER_SLOT, or after it. */
    given: z.string().optional(),
    scheme: z.object({
      design: z.array(SchemePoint),
      logic: z.array(SchemePoint).min(1),
      /** AQA's "Maximum N marks if any errors in code". */
      cap: z.number().int().min(0).optional(),
    }),
    /** First the structure to use, then a skeleton with gaps. */
    hints: z.tuple([RichText, z.string().min(10)]),
    checks: z.array(Check).min(3),
    /** The model answer in C#. A line ending `// @C` or `// @C,D` earns those marks. */
    model: z.string().min(10),
    alternative: z.object({ code: z.string().min(10), note: RichText }).optional(),
    /** The answers the examiner reports see, each with the marks it loses. */
    wrong: z
      .array(
        z.object({
          code: z.string().min(10),
          loses: z.array(Letter).min(1),
          why: RichText,
          mistake: MistakeId,
          /** Not C# at all (OUTPUT, a void used as a value): the CI check expects it to fail to compile. */
          compiles: z.boolean().default(true),
        }),
      )
      .min(1),
    /** The mistakes most worth checking for in this task, offered as ticks when marking. */
    mistakes: z.array(MistakeId).min(1),
  })
  .superRefine((t, ctx) => {
    const letters = [...t.scheme.design, ...t.scheme.logic].map((p) => p.letter)
    if (letters.length !== t.marks) ctx.addIssue({ code: 'custom', message: `${t.id}: the scheme has ${letters.length} points for ${t.marks} marks` })
    const expected = letters.map((_, i) => String.fromCharCode(65 + i))
    if (letters.join() !== expected.join()) ctx.addIssue({ code: 'custom', message: `${t.id}: scheme letters ${letters.join('')} should run ${expected.join('')}` })
    if (t.scheme.cap !== undefined && t.scheme.cap >= t.marks) ctx.addIssue({ code: 'custom', message: `${t.id}: a cap of ${t.scheme.cap} does not cap ${t.marks} marks` })
    const shown = new Set(modelLines(t.model).flatMap((l) => l.letters))
    for (const p of t.scheme.logic) if (!shown.has(p.letter)) ctx.addIssue({ code: 'custom', message: `${t.id}: no model line is marked @${p.letter}` })
    for (const l of shown) if (!letters.includes(l)) ctx.addIssue({ code: 'custom', message: `${t.id}: the model marks @${l}, which the scheme does not have` })
    for (const w of t.wrong) for (const l of w.loses) if (!letters.includes(l)) ctx.addIssue({ code: 'custom', message: `${t.id}: a wrong answer loses ${l}, which the scheme does not have` })
    const named = new Set(t.values.map((v) => v.name))
    for (const c of t.checks) {
      for (const n of named) if (!c.values || !(n in c.values)) ctx.addIssue({ code: 'custom', message: `${t.id}: a check row does not set ${n}` })
      if ((c.call === undefined) !== (c.returns === undefined)) ctx.addIssue({ code: 'custom', message: `${t.id}: a row with a call needs what it returns, and only then` })
    }
    if (t.rung !== 'blocks' && !t.kind) ctx.addIssue({ code: 'custom', message: `${t.id}: an exam task needs its kind, A to G` })
    if (t.rung === 'final' && (t.marks < 8 || t.also.length === 0 || t.also.includes(t.kind!))) ctx.addIssue({ code: 'custom', message: `${t.id}: a final question is 8 marks or more and mixes its kind with others` })
    if (t.rung !== 'final' && t.also.length) ctx.addIssue({ code: 'custom', message: `${t.id}: only a final question mixes kinds` })
    // A block such as "print the area" has no limit, so no boundary to sit either side of.
    if (t.rung !== 'blocks' && !t.checks.some((c) => c.kind === 'boundary')) ctx.addIssue({ code: 'custom', message: `${t.id}: no boundary row` })
    if (t.given?.includes(ANSWER_SLOT) === false && t.given.includes('/*')) ctx.addIssue({ code: 'custom', message: `${t.id}: given code has a comment that is not the answer slot` })
    // The rows script `rGen`, so the code must make it as the paper does: `Random rGen = new Random();`, given.
    if (t.checks.some((c) => c.random) && !t.given?.includes('new Random()')) ctx.addIssue({ code: 'custom', message: `${t.id}: rows give random numbers, so the given code makes rGen with new Random()` })
    if (t.language === 'pseudo') {
      if (t.values.length || t.support || t.record || t.checks.some((c) => c.call || c.random || c.values)) ctx.addIssue({ code: 'custom', message: `${t.id}: a pseudo-code task gives its data in its given code, and its rows only input` })
      if (t.learn.length) ctx.addIssue({ code: 'custom', message: `${t.id}: Learn C# teaches C#, not pseudo-code` })
    }
  })
export type ProgrammingTask = z.infer<typeof ProgrammingTask>

export const ProgrammingFile = z.object({ tasks: z.array(ProgrammingTask).min(1) })
export type ProgrammingFile = z.infer<typeof ProgrammingFile>

/** Where the answer goes in a building block's code: a gap, as the paper prints one. */
export const GAP = '___'

/**
 * How CI runs a building block's code with real .NET (check-programming.mjs). `code` is what
 * the prompt prints, word for word, unless `shown` is false (a harness round the answer, such
 * as a thousand dice rolls). `setup` and `after` are run before and after it and never shown:
 * the prompt says in words what they set. Where `code` holds a gap, every right answer
 * (an accepted answer, the right options) is put in it and must give `output`, and every wrong
 * one (`wrongFills`, the other options) must not, or must fail to compile. Without a gap the
 * code is run as it is, and the question's answer must be what it prints (`answer: 'output'`)
 * or how many lines it prints (`'lines'`). A question about why code goes wrong is run to prove
 * what its prompt says the code prints (`'stated'`): the answer is the reason, not the output.
 * `compiles: false` says the code shown has an error
 * a compiler refuses, which is the point of the question.
 */
const BlockRun = z.object({
  setup: z.string().optional(),
  code: z.string().min(1),
  after: z.string().optional(),
  input: z.array(z.string()).default([]),
  output: z.array(z.string()).default([]),
  compiles: z.boolean().default(true),
  shown: z.boolean().default(true),
  answer: z.enum(['output', 'lines', 'stated']).default('output'),
})
export type BlockRun = z.infer<typeof BlockRun>

/**
 * A building block with one right answer (a gap, a value, the output, a line): asked and
 * marked as any question in the pack is, on its own screen. Its marks, grade and worked
 * solution are the question's own.
 */
export const ProgrammingQuestion = z
  .object({
    id: Slug,
    title: z.string().min(3),
    specPoints: z.array(z.string().regex(/^3\.(1\.[1-4]|2\.([1-9]|1[01]))$/)).min(1),
    topics: z.array(Slug).min(1),
    learn: z.array(z.string().refine((id) => id in LEARN_CSHARP_LESSONS, 'a Learn C# Module 1 lesson')).default([]),
    question: Question,
    run: BlockRun.optional(),
    /** The slip a wrong answer here shows: recorded as one of the student's mistakes when it is missed. */
    mistake: MistakeId.optional(),
    /** Answers that look right and are not: the marker must refuse each, and .NET must not give `output` with it. */
    wrongFills: z.array(z.string().min(1)).default([]),
  })
  .superRefine((b, ctx) => {
    const q = b.question
    if (q.type !== 'multiple-choice' && q.type !== 'numeric' && q.type !== 'short-text') ctx.addIssue({ code: 'custom', message: `${b.id}: a building block is multiple choice, a number or a short answer` })
    if (b.question.id !== b.id) ctx.addIssue({ code: 'custom', message: `${b.id}: the question's id should be the block's, ${b.id}` })
    const gap = b.run?.code.includes(GAP) ?? false
    if (b.wrongFills.length && !gap) ctx.addIssue({ code: 'custom', message: `${b.id}: wrong fills need a gap in the code` })
    if (b.run && !b.run.compiles && (gap || b.run.output.length)) ctx.addIssue({ code: 'custom', message: `${b.id}: code that does not compile has no gap and no output` })
    if (b.run?.answer === 'lines' && q.type !== 'numeric') ctx.addIssue({ code: 'custom', message: `${b.id}: counting lines needs a number answer` })
  })
export type ProgrammingQuestion = z.infer<typeof ProgrammingQuestion>

/** A building block or a task: what the Programming page lists and the task screen shows. */
export type ProgrammingItem = ProgrammingTask | ProgrammingQuestion

export const isBlockQuestion = (item: ProgrammingItem): item is ProgrammingQuestion => 'question' in item

/**
 * One group's building blocks, in the order the page lists them: questions and short tasks
 * together. A task here is a building block (rung `blocks`), and nothing else is.
 */
export const BlocksFile = z
  .object({ items: z.array(z.record(z.string(), z.unknown())).min(1) })
  .transform((f, ctx) =>
    f.items.map((raw, i) => {
      const parsed = 'question' in raw ? ProgrammingQuestion.safeParse(raw) : ProgrammingTask.safeParse(raw)
      if (!parsed.success) {
        for (const issue of parsed.error.issues) ctx.addIssue({ code: 'custom', message: `item ${i + 1} (${String(raw.id)}): ${issue.path.join('.')} ${issue.message}` })
        return raw as unknown as ProgrammingItem
      }
      const item = parsed.data as ProgrammingItem
      if (!isBlockQuestion(item) && item.rung !== 'blocks') ctx.addIssue({ code: 'custom', message: `${item.id}: a task in a building-blocks file is a block (rung "blocks")` })
      return item
    }),
  )

/** The code with the answer written in its gap. */
export function fillGap(code: string, fill: string): string {
  return code.split(GAP).join(fill)
}

/** A multiple-choice option that is one piece of code, `like this`, as the code it is; otherwise undefined. */
export function optionCode(option: string): string | undefined {
  const m = /^`([^`]+)`$/.exec(option.trim())
  return m ? m[1] : undefined
}

/**
 * The answers that should work in a block's gap, and the ones that should not, as the CI check
 * puts them in: an accepted answer or a right option works, a wrong fill or option does not.
 */
export function gapFills(b: ProgrammingQuestion): { right: string[]; wrong: string[] } {
  const q = b.question
  if (q.type === 'short-text') return { right: q.accepted, wrong: b.wrongFills }
  if (q.type === 'numeric') return { right: [String(q.answer)], wrong: b.wrongFills }
  if (q.type === 'multiple-choice') {
    const code = q.options.map(optionCode)
    return { right: q.correct.map((i) => code[i]!), wrong: code.filter((_, i) => !q.correct.includes(i)) as string[] }
  }
  return { right: [], wrong: [] }
}

/** A model answer line: the code as printed, and the mark letters it earns. */
export interface ModelLine {
  code: string
  letters: string[]
}

const MARKER = /\s*\/\/\s*@([A-L](?:\s*,\s*[A-L])*)\s*$/

/** The model answer split into lines, each with its `// @C` marker taken off and kept as letters. */
export function modelLines(code: string): ModelLine[] {
  return code.replace(/\s+$/, '').split('\n').map((line) => {
    const m = MARKER.exec(line)
    return m ? { code: line.slice(0, m.index), letters: m[1]!.split(',').map((s) => s.trim()) } : { code: line, letters: [] }
  })
}

/** The model answer as plain C#, without the markers. */
export function plainModel(code: string): string {
  return modelLines(code).map((l) => l.code).join('\n')
}

/**
 * The score for a set of ticked letters, as AQA gives it: a mark per point, capped when the
 * program did not give every row of the hand-check table, which is the "Maximum N marks if any
 * errors in code" rule.
 */
export function programmingScore(task: Pick<ProgrammingTask, 'marks' | 'scheme'>, ticked: Iterable<string>, worked: boolean): number {
  const letters = new Set([...task.scheme.design, ...task.scheme.logic].map((p) => p.letter))
  const raw = [...new Set(ticked)].filter((l) => letters.has(l)).length
  return !worked && task.scheme.cap !== undefined ? Math.min(raw, task.scheme.cap) : raw
}
