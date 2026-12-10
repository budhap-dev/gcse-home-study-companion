import { z } from 'zod'
import { GradeBand, RichText, Slug } from './content/common.ts'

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

/** The seven kinds of program on every Paper 1, A to G in the plan's order. */
export const PROGRAMMING_KINDS = ['tiers', 'repeat', 'strings', 'arrays', 'subroutines', 'grids', 'random'] as const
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
 * The mistakes AQA's examiner reports name, June 2022 to June 2025. While marking, the student
 * ticks the ones they made; the Programming page counts them across tasks.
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
} as const
export type MistakeId = keyof typeof MISTAKES
const MistakeId = z.enum(Object.keys(MISTAKES) as [MistakeId, ...MistakeId[]])

const Letter = z.string().regex(/^[A-L]$/)
const SchemePoint = z.object({ letter: Letter, text: RichText })

/** A C# type a given variable can have. */
const CsType = z.enum(['int', 'double', 'string', 'char', 'bool', 'int[]', 'double[]', 'string[]', 'char[]', 'bool[]'])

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
    kind: ProgrammingKind,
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
    values: z.array(z.object({ name: z.string().regex(/^[a-zA-Z]\w*$/), type: CsType, about: z.string().min(3) })).default([]),
    /** Subroutines the program may call, described as the paper describes them in a table. */
    subroutines: z.array(z.object({ signature: z.string().min(3), purpose: RichText })).default([]),
    /** Working C# behind `subroutines`, for the CI check only: never shown. */
    support: z.string().optional(),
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
    if (!t.checks.some((c) => c.kind === 'boundary')) ctx.addIssue({ code: 'custom', message: `${t.id}: no boundary row` })
    if (t.given?.includes(ANSWER_SLOT) === false && t.given.includes('/*')) ctx.addIssue({ code: 'custom', message: `${t.id}: given code has a comment that is not the answer slot` })
  })
export type ProgrammingTask = z.infer<typeof ProgrammingTask>

export const ProgrammingFile = z.object({ tasks: z.array(ProgrammingTask).min(1) })
export type ProgrammingFile = z.infer<typeof ProgrammingFile>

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
