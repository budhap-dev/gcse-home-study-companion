import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { renderRichText } from '../components/RichText.tsx'
import { programmingProse } from './programmingProse.ts'

const ROOT = join(import.meta.dirname, '../../../../supabase/seed')

function jsonFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const full = join(dir, n)
    return statSync(full).isDirectory() ? jsonFiles(full) : n.endsWith('.json') ? [full] : []
  })
}

function* strings(node: unknown, path = ''): Generator<[string, string]> {
  if (typeof node === 'string') yield [path, node]
  else if (Array.isArray(node)) for (const [i, v] of node.entries()) yield* strings(v, `${path}[${i}]`)
  else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) yield* strings(v, `${path}.${k}`)
}

/** Diagram props and alt text are drawn as plain text and never parsed as markdown. */
const isMarkdown = (path: string) => !path.includes('.props.') && !path.endsWith('.alt')

/**
 * Bold that never closes renders as a literal `**` on the page. CommonMark will not close
 * a `**` run that is preceded by punctuation and followed immediately by a letter, which
 * is exactly what French elision produces: `**d'**acheter`, `**qu'**il`, `**n'**y`. That
 * shipped in 21 places across every French topic, and no per-string test could see it —
 * the source looks right, and only rendering shows the fault. Write those as
 * `<strong>d'</strong>acheter`, which RichText passes through as trusted repo HTML.
 */
describe('content markdown renders', () => {
  const all = jsonFiles(ROOT).flatMap((f) => {
    const name = f.split('supabase/seed/')[1]!
    const data = JSON.parse(readFileSync(f, 'utf8'))
    // C# in the programming tasks is code, never Markdown: only their prose is read.
    return [...strings(name.startsWith('programming/') ? programmingProse(data) : data)]
      .filter(([path]) => isMarkdown(path))
      .map(([path, src]) => ({ where: `${name}${path}`, src }))
  })

  it('found the content', () => {
    expect(all.length).toBeGreaterThan(10000)
  })

  it('leaves no unclosed bold anywhere', () => {
    const bad = all
      .filter(({ src }) => src.includes('**'))
      .filter(({ src }) => renderRichText(src).replace(/<code>[\s\S]*?<\/code>/g, '').includes('**'))
      .map(({ where, src }) => `${where}: ${src.slice(0, 80)}`)
    expect(bad).toEqual([])
  })

  /**
   * Keyboard maths outside a maths span — the accepted answers shown back as "the answer",
   * `x^2+8x+15`, `2Na + Cl2 -> 2NaCl` — printed its caret and its ASCII arrow until
   * RichText learned to read it (mathText.ts). Code is the one place either belongs.
   */
  it('prints no caret or ASCII arrow outside code', () => {
    const shown = all.filter(({ src }) => /\^|->/.test(src))
    expect(shown.length).toBeGreaterThan(50)
    const bad = shown
      .filter(({ src }) => {
        const text = renderRichText(src)
          .replace(/<code>[\s\S]*?<\/code>/g, '')
          .replace(/<span class="katex">[\s\S]*?<\/span><\/span><\/span>(?:<\/span>)*/g, '')
          .replace(/<[^>]+>/g, ' ')
        return /\^|(?<!-)-&gt;/.test(text)
      })
      .map(({ where, src }) => `${where}: ${src.slice(0, 80)}`)
    expect(bad).toEqual([])
  })

  /**
   * Italics fail the same way: `*J'ai joué, …*` and `je jou*e*` leave single asterisks on
   * the page, and so does an italic quote holding bold with a closing `)**.*` (a Music
   * essay model, December 2026). Only a render shows it. Use `<em>` round elisions and
   * inside words.
   */
  it('leaves no unclosed italics anywhere', () => {
    // An accepted answer is what a student may type, `n*n+2n` among them, not text to show.
    const shown = all.filter(({ where, src }) => !where.includes('.accepted[') && /(?<!\*)\*(?!\*)/.test(src))
    expect(shown.length).toBeGreaterThan(1000)
    const bad = shown
      .filter(({ src }) => {
        const text = renderRichText(src)
          .replace(/<pre[\s\S]*?<\/pre>/g, '')
          .replace(/<code>[\s\S]*?<\/code>/g, '')
          .replace(/<span class="katex">[\s\S]*?<\/span><\/span><\/span>(?:<\/span>)*/g, '')
          .replace(/<[^>]+>/g, ' ')
        return text.includes('*')
      })
      .map(({ where, src }) => `${where}: ${src.slice(0, 80)}`)
    expect(bad).toEqual([])
  })
  // A `$` in code is C#'s interpolated string, `$"{name}"`, not maths. RichText can still pair two
  // on one line, which programming.test.tsx guards for the C# tasks; here only prose is counted.
  it('leaves no unclosed maths span anywhere', () => {
    const bad = all
      .filter(({ src }) => (src.replace(/```[\s\S]*?```|`[^`\n]*`/g, '').match(/(?<!\\)\$/g) ?? []).length % 2 === 1)
      .map(({ where, src }) => `${where}: ${src.slice(0, 80)}`)
    expect(bad).toEqual([])
  })
})
