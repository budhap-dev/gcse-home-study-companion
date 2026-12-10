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
 * Every program is put inside its own method of one console app, with the task's given
 * variables set from the row and its given subroutines (`support`) in front, built once and run
 * once per row with the row's input on stdin. Needs the .NET SDK on the PATH.
 *
 *   node supabase/scripts/check-programming.mjs
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ROOT = new URL('../seed/programming/', import.meta.url).pathname
const SLOT = '/* your code */'
const RETURNS = '\u0001RETURNS '
const MARKER = /\s*\/\/\s*@[A-L](?:\s*,\s*[A-L])*\s*$/

const plain = (code) => code.split('\n').map((l) => l.replace(MARKER, '')).join('\n')
const indent = (code, by) => code.split('\n').map((l) => (l ? by + l : l)).join('\n')

const tasks = readdirSync(ROOT).filter((f) => f.endsWith('.json')).sort()
  .flatMap((f) => JSON.parse(readFileSync(join(ROOT, f), 'utf8')).tasks.map((t) => ({ ...t, file: f })))

/** One method body: the row's given values, the task's subroutines, the answer, then the call. */
function body(task, answer, row) {
  const parts = []
  for (const v of task.values ?? []) parts.push(`${v.type} ${v.name} = ${row.values[v.name]};`)
  if (task.support) parts.push(task.support)
  parts.push(task.given ? (task.given.includes(SLOT) ? task.given.replace(SLOT, answer) : `${task.given}\n${answer}`) : answer)
  if (row.call) parts.push(`Console.WriteLine("${RETURNS.replace('\u0001', '\\u0001')}" + (${row.call}));`)
  return parts.join('\n')
}

function program(methods) {
  const cases = methods.map((m) => `         case "${m.name}": ${m.name}(); break;`).join('\n')
  const defs = methods.map((m) => `   static void ${m.name}()\n   {\n${indent(m.body, '      ')}\n   }`).join('\n\n')
  return `using System;\n\n#pragma warning disable CS0168, CS0219, CS8321, CS8600, CS8602, CS8604\npublic static class Checks\n{\n   public static void Main(string[] args)\n   {\n      switch (args[0])\n      {\n${cases}\n      }\n   }\n\n${defs}\n}\n`
}

let sdk
try {
  sdk = execFileSync('dotnet', ['--version'], { encoding: 'utf8' }).trim()
} catch {
  console.error('The .NET SDK is not installed: `dotnet --version` failed.')
  process.exit(1)
}
const tfm = `net${sdk.split('.')[0]}.0`

function build(dir, source) {
  writeFileSync(join(dir, 'Checks.csproj'), `<Project Sdk="Microsoft.NET.Sdk">\n  <PropertyGroup>\n    <OutputType>Exe</OutputType>\n    <TargetFramework>${tfm}</TargetFramework>\n    <ImplicitUsings>disable</ImplicitUsings>\n    <Nullable>disable</Nullable>\n    <AssemblyName>checks</AssemblyName>\n  </PropertyGroup>\n</Project>\n`)
  writeFileSync(join(dir, 'Program.cs'), source)
  const r = spawnSync('dotnet', ['build', '-c', 'Release', '-o', 'out', '-nologo', '-v', 'q', '-clp:NoSummary'], { cwd: dir, encoding: 'utf8' })
  return { ok: r.status === 0, log: (r.stdout + r.stderr).split('\n').filter((l) => /error/.test(l)).slice(0, 8).join('\n') }
}

function run(dir, name, input) {
  const r = spawnSync('dotnet', [join(dir, 'out', 'checks.dll'), name], { input: input.map((l) => l + '\n').join(''), encoding: 'utf8', timeout: 5000 })
  if (r.error?.code === 'ETIMEDOUT' || r.signal) return { ok: false, why: 'did not finish in 5 seconds (an endless loop?)' }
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
  for (const r of v.rows) methods.push({ name: r.name, body: body(v.task, v.code, r.row) })
}

const dir = mkdtempSync(join(tmpdir(), 'programming-'))
const problems = []
try {
  const b = build(dir, program(methods))
  if (!b.ok) {
    console.error(`The tasks did not compile with .NET ${sdk}:\n${b.log}\n(source in ${join(dir, 'Program.cs')})`)
    process.exit(1)
  }
  for (const v of variants) {
    const where = `${v.task.file} ${v.task.id}, ${v.role}`
    if (v.compiles === false) {
      const own = mkdtempSync(join(tmpdir(), 'programming-x-'))
      const row = v.task.checks.find((c) => c.call) ?? v.task.checks[0]
      const r = build(own, program([{ name: 'X', body: body(v.task, v.code, row) }]))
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
console.log(`${tasks.length} tasks, ${variants.length} programs, ${rows} runs: every model gives its table, every wrong answer fails a row (.NET ${sdk}).`)
