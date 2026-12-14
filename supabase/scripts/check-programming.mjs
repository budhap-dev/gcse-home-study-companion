#!/usr/bin/env node
/**
 * Runs the C# programming tasks (backlog section 17) through real .NET.
 *
 * Nothing runs C# in the app: the student traces their program by hand through the task's
 * table. So the tables and answers have to be right, and this is where that is known. For each
 * task in supabase/seed/programming/*.json:
 *
 * - the model answer, and the alternative if there is one, must give every row of the table
 *   exactly: the output lines, and for a subroutine the value the call returns;
 * - each common wrong answer must go wrong on at least one row (different output, a crash or
 *   an endless loop), so the table can tell it from a right answer; a wrong answer marked
 *   `compiles: false` (a void used as a value) must fail to compile.
 *
 * The building blocks (box 2, supabase/seed/programming/blocks/*.json) hold short tasks, checked
 * as above, and questions with one right answer. A question's code is run as its `run` says:
 * with a gap, every right answer put in it must print `output` and every wrong one must not
 * (or must fail to compile); without one, the code must print `output`, and a question about
 * code that will not compile must fail to compile. That the question's answer is what the code
 * prints is held by programming.test.ts, which has the app's own marker.
 *
 * Every program is put inside its own method of one console app, with the task's given
 * variables set from the row and its given subroutines (`support`) in front, built once and run
 * once per row with the row's input on stdin. Each method sits in a class of its own, holding
 * the task's record structure (`record`) when it has one. A row that gives random numbers makes
 * `new Random()` a ScriptedRandom, which hands out exactly those numbers: one its bounds could
 * not give (6 from `Next(1, 6)`), one too many asked for, or one left over is a crash, so a
 * wrong bound or a loop one too long goes wrong on that row. Pseudo-code tasks (records, as
 * the paper asks them) are run by the pack's interpreter in programming.test.ts instead. Programs that may not compile (wrong answers put
 * in a gap) are built with the rest: the methods the compiler names are taken out and the app
 * built again. Needs the .NET SDK on the PATH.
 *
 *   node supabase/scripts/check-programming.mjs
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ROOT = new URL('../seed/programming/', import.meta.url).pathname
const BLOCKS = join(ROOT, 'blocks')
const SLOT = '/* your code */'
const GAP = '___'
const RETURNS = '\u0001RETURNS '
const MARKER = /\s*\/\/\s*@[A-L](?:\s*,\s*[A-L])*\s*$/

const plain = (code) => code.split('\n').map((l) => l.replace(MARKER, '')).join('\n')
const indent = (code, by) => code.split('\n').map((l) => (l ? by + l : l)).join('\n')

const tasks = readdirSync(ROOT).filter((f) => f.endsWith('.json')).sort()
  .flatMap((f) => JSON.parse(readFileSync(join(ROOT, f), 'utf8')).tasks.map((t) => ({ ...t, file: f })))
  .filter((t) => (t.language ?? 'csharp') === 'csharp')
const blockItems = readdirSync(BLOCKS).filter((f) => f.endsWith('.json')).sort()
  .flatMap((f) => JSON.parse(readFileSync(join(BLOCKS, f), 'utf8')).items.map((t) => ({ ...t, file: `blocks/${f}` })))
tasks.push(...blockItems.filter((t) => !t.question))
const questions = blockItems.filter((t) => t.question && t.run)

/** A multiple-choice option that is one piece of code, as the code. */
const optionCode = (o) => /^`([^`]+)`$/.exec(o.trim())?.[1]

/** What should work in a question's gap, and what should not (programming.ts, gapFills). */
function fills(b) {
  const q = b.question
  if (q.type === 'short-text') return { right: q.accepted, wrong: b.wrongFills ?? [] }
  if (q.type === 'numeric') return { right: [String(q.answer)], wrong: b.wrongFills ?? [] }
  const code = q.options.map(optionCode)
  return { right: q.correct.map((i) => code[i]), wrong: code.filter((_, i) => !q.correct.includes(i)) }
}

/** One method body: the row's given values, the task's subroutines, the answer, then the call. */
function body(task, answer, row) {
  const parts = []
  for (const v of task.values ?? []) parts.push(`${v.type} ${v.name} = ${row.values[v.name]};`)
  if (task.support) parts.push(task.support)
  parts.push(task.given ? (task.given.includes(SLOT) ? task.given.replace(SLOT, answer) : `${task.given}\n${answer}`) : answer)
  if (row.call) parts.push(`Console.WriteLine("${RETURNS.replace('\u0001', '\\u0001')}" + (${row.call}));`)
  if (row.random) parts.push('ScriptedRandom.AllUsed();')
  const code = parts.join('\n')
  return row.random ? code.split('new Random()').join(`new ScriptedRandom(new int[] { ${row.random.join(', ')} })`) : code
}

/** The `Random` a row with random numbers gets: it gives the row's numbers, in order, and nothing else. */
const SCRIPTED = `
public class ScriptedRandom : Random
{
   static ScriptedRandom last;
   readonly int[] numbers;
   int used;
   public ScriptedRandom(int[] numbers) { this.numbers = numbers; last = this; }
   public override int Next(int minValue, int maxValue)
   {
      if (used == numbers.Length) throw new InvalidOperationException("asked for more random numbers than the row gives");
      int n = numbers[used++];
      if (n < minValue || n >= maxValue) throw new InvalidOperationException($"the row's random number {n} cannot come from Next({minValue}, {maxValue})");
      return n;
   }
   public override int Next(int maxValue) { return Next(0, maxValue); }
   public override int Next() { return Next(0, int.MaxValue); }
   public override double NextDouble() { throw new InvalidOperationException("the tasks use Next(a, b)"); }
   public static void AllUsed()
   {
      if (last != null && last.used < last.numbers.Length) throw new InvalidOperationException($"used {last.used} of the row's {last.numbers.Length} random numbers");
   }
}
`

/** The console app, and the lines each method takes up in it (from 1), so a compiler error can be traced to its method. */
function program(methods) {
  const out = [
    'using System;', '',
    '#pragma warning disable CS0162, CS0168, CS0219, CS8321, CS8600, CS8602, CS8604',
    'public static class Checks', '{',
    '   public static void Main(string[] args)', '   {', '      switch (args[0])', '      {',
    ...methods.map((m) => `         case "${m.name}": ${m.name}.Run(); break;`),
    '      }', '   }',
  ]
  const lines = {}
  for (const m of methods) {
    const from = out.length + 1
    out.push('', `   static class ${m.name}`, '   {')
    if (m.record) out.push(...indent(m.record, '      ').split('\n'), '')
    out.push('      public static void Run()', '      {', ...indent(m.body, '         ').split('\n'), '      }', '   }')
    lines[m.name] = [from, out.length]
  }
  out.push('}', ...SCRIPTED.split('\n'), '')
  return { source: out.join('\n'), lines }
}

let sdk
try {
  sdk = execFileSync('dotnet', ['--version'], { encoding: 'utf8' }).trim()
} catch {
  console.error('The .NET SDK is not installed: `dotnet --version` failed.')
  process.exit(1)
}
const tfm = `net${sdk.split('.')[0]}.0`

function build(dir, app) {
  const source = typeof app === 'string' ? app : app.source
  writeFileSync(join(dir, 'Checks.csproj'), `<Project Sdk="Microsoft.NET.Sdk">\n  <PropertyGroup>\n    <OutputType>Exe</OutputType>\n    <TargetFramework>${tfm}</TargetFramework>\n    <ImplicitUsings>disable</ImplicitUsings>\n    <Nullable>disable</Nullable>\n    <AssemblyName>checks</AssemblyName>\n  </PropertyGroup>\n</Project>\n`)
  writeFileSync(join(dir, 'Program.cs'), source)
  const r = spawnSync('dotnet', ['build', '-c', 'Release', '-o', 'out', '-nologo', '-v', 'q', '-clp:NoSummary'], { cwd: dir, encoding: 'utf8' })
  const errors = (r.stdout + r.stderr).split('\n').filter((l) => /error/.test(l))
  // Program.cs(41,7): error CS0029 … → the methods those lines are in.
  const failed = new Set()
  if (typeof app !== 'string') {
    for (const e of errors) {
      const at = /Program\.cs\((\d+),\d+\): error/.exec(e)
      if (!at) continue
      for (const [name, [from, to]] of Object.entries(app.lines)) if (+at[1] >= from && +at[1] <= to) failed.add(name)
    }
  }
  return { ok: r.status === 0, log: [...new Set(errors)].slice(0, 8).join('\n'), failed }
}

function run(dir, name, input) {
  const r = spawnSync('dotnet', [join(dir, 'out', 'checks.dll'), name], { input: input.map((l) => l + '\n').join(''), encoding: 'utf8', timeout: 5000 })
  if (r.error?.code === 'ETIMEDOUT') return { ok: false, why: 'did not finish in 5 seconds (an endless loop?)' }
  // An unhandled exception aborts the process (SIGABRT), so a signal is a crash, with its message on stderr.
  if (r.status !== 0) return { ok: false, why: `crashed: ${(r.stderr.split('\n').find((l) => /Exception/.test(l)) ?? r.stderr).trim().slice(0, 160)}` }
  const lines = r.stdout.replace(/\r/g, '').replace(/\n$/, '').split('\n').filter((l, i, a) => !(a.length === 1 && l === ''))
  const ret = lines.find((l) => l.startsWith(RETURNS))
  return { ok: true, output: lines.filter((l) => !l.startsWith(RETURNS)), returns: ret?.slice(RETURNS.length) }
}

const same = (row, got) => got.ok && JSON.stringify(got.output) === JSON.stringify(row.output) && (row.call ? got.returns === row.returns : true)
const shown = (got) => (got.ok ? `${JSON.stringify(got.output)}${got.returns !== undefined ? ` returns ${got.returns}` : ''}` : got.why)

// Every program that should compile goes in one app: models, alternatives and wrong answers.
const variants = []
for (const t of tasks) {
  variants.push({ task: t, role: 'model', code: plain(t.model) })
  if (t.alternative) variants.push({ task: t, role: 'alternative', code: t.alternative.code })
  t.wrong.forEach((w, i) => variants.push({ task: t, role: `wrong ${i + 1}`, code: w.code, wrong: true, compiles: w.compiles !== false }))
}
const methods = []
for (const [vi, v] of variants.entries()) {
  if (v.compiles === false) continue
  v.rows = v.task.checks.map((row, ri) => ({ row, name: `V${vi}R${ri}` }))
  for (const r of v.rows) methods.push({ name: r.name, body: body(v.task, v.code, r.row), record: v.task.record })
}

// The building-block questions: each answer in its gap, or the code as it is.
const asked = []
for (const b of questions) {
  const r = b.run
  const where = `${b.file} ${b.id}`
  const body = (code) => [r.setup, code, r.after].filter(Boolean).join('\n')
  if (r.compiles === false) {
    asked.push({ where, name: `Q${asked.length}`, body: body(r.code), input: r.input ?? [], expect: 'no-compile' })
  } else if (r.code.includes(GAP)) {
    const { right, wrong } = fills(b)
    if (b.question.type === 'multiple-choice' && [...right, ...wrong].some((f) => f === undefined)) {
      asked.push({ where, problem: 'a gap with options that are not all `code`' })
      continue
    }
    for (const f of right) asked.push({ where: `${where}, answer ${JSON.stringify(f)}`, name: `Q${asked.length}`, body: body(r.code.split(GAP).join(f)), input: r.input ?? [], output: r.output, expect: 'right' })
    for (const f of wrong) asked.push({ where: `${where}, wrong answer ${JSON.stringify(f)}`, name: `Q${asked.length}`, body: body(r.code.split(GAP).join(f)), input: r.input ?? [], output: r.output, expect: 'wrong' })
  } else {
    asked.push({ where, name: `Q${asked.length}`, body: body(r.code), input: r.input ?? [], output: r.output, expect: 'right' })
  }
}

const dir = mkdtempSync(join(tmpdir(), 'programming-'))
const problems = asked.filter((a) => a.problem).map((a) => `${a.where}: ${a.problem}`)
const refused = new Set()
try {
  const all = [...methods, ...asked.filter((a) => !a.problem)]
  // Only code that is meant to be wrong may fail to compile. The compiler does not always name
  // every error in one pass, so the methods it names are taken out and the app built again,
  // until it builds or names a method that should have compiled.
  let b = build(dir, program(all))
  for (let pass = 0; !b.ok && pass < 10; pass++) {
    const bad = all.filter((m) => b.failed.has(m.name) && !asked.some((a) => a.name === m.name && a.expect !== 'right'))
    if (bad.length || !b.failed.size) {
      console.error(`The tasks did not compile with .NET ${sdk}:\n${b.log}${bad.length ? `\nin ${bad.map((m) => asked.find((a) => a.name === m.name)?.where ?? m.name).join('; ')}` : ''}\n(source in ${join(dir, 'Program.cs')})`)
      process.exit(1)
    }
    for (const n of b.failed) refused.add(n)
    b = build(dir, program(all.filter((m) => !refused.has(m.name))))
  }
  if (!b.ok) {
    console.error(`The tasks did not compile with .NET ${sdk}:\n${b.log}`)
    process.exit(1)
  }
  for (const a of asked.filter((x) => !x.problem)) {
    if (a.expect === 'no-compile') {
      if (!refused.has(a.name)) problems.push(`${a.where}: the question says this code will not compile, but it does`)
      continue
    }
    if (refused.has(a.name)) continue // a wrong answer the compiler refuses: wrong, as it should be
    const got = run(dir, a.name, a.input)
    const right = got.ok && JSON.stringify(got.output) === JSON.stringify(a.output)
    if (a.expect === 'right' && !right) problems.push(`${a.where}: should print ${JSON.stringify(a.output)}, printed ${shown(got)}`)
    if (a.expect === 'wrong' && right) problems.push(`${a.where}: prints the right output, so it is a right answer the question would mark wrong`)
  }
  for (const v of variants) {
    const where = `${v.task.file} ${v.task.id}, ${v.role}`
    if (v.compiles === false) {
      const own = mkdtempSync(join(tmpdir(), 'programming-x-'))
      const row = v.task.checks.find((c) => c.call) ?? v.task.checks[0]
      const r = build(own, program([{ name: 'X', body: body(v.task, v.code, row), record: v.task.record }]))
      rmSync(own, { recursive: true, force: true })
      if (r.ok) problems.push(`${where}: marked as not compiling, but it compiles`)
      continue
    }
    const results = v.rows.map((r) => ({ row: r.row, got: run(dir, r.name, r.row.input) }))
    if (!v.wrong) {
      for (const { row, got } of results) {
        if (!same(row, got)) problems.push(`${where}: input ${JSON.stringify(row.input)}${row.values ? ` values ${JSON.stringify(row.values)}` : ''} should give ${JSON.stringify(row.output)}${row.call ? ` returns ${row.returns}` : ''}, gave ${shown(got)}`)
      }
    } else if (results.every(({ row, got }) => same(row, got))) {
      problems.push(`${where}: gives every row right, so the table cannot tell it from a right answer`)
    }
  }
} finally {
  if (!problems.length) rmSync(dir, { recursive: true, force: true })
}

const rows = variants.reduce((n, v) => n + (v.rows?.length ?? 0), 0)
if (problems.length) {
  console.error(`${problems.length} problem(s) in the programming tasks:\n- ${problems.join('\n- ')}`)
  process.exit(1)
}
console.log(`${tasks.length} tasks, ${variants.length} programs, ${rows} runs: every model gives its table, every wrong answer fails a row. ${questions.length} questions, ${asked.length} answers tried, ${refused.size} refused by the compiler (.NET ${sdk}).`)
