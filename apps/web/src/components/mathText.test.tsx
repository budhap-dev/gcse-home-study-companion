import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { EquationCard } from './diagrams/EquationCard.tsx'
import { FourBox } from './diagrams/FourBox.tsx'
import { TraceTable } from './diagrams/TraceTable.tsx'
import { mathHtml, mathRuns } from './mathText.ts'

const sup = (text: string) => mathRuns(text).map((r) => (r.sup ? `[${r.text}]` : r.text)).join('')

describe('keyboard maths', () => {
  it('raises a single index, a signed one and a bracketed group', () => {
    expect(sup('x^2+8x+15')).toBe('x[2]+8x+15')
    expect(sup('8.1 x 10^-4')).toBe('8.1 × 10[−4]')
    expect(sup('kx^n -> knx^(n-1)')).toBe('kx[n] → knx[n−1]')
    expect(sup('2x^{3}-3x^{2}')).toBe('2x[3]−3x[2]'.replace('−', '-'))
  })

  /** A letter after a digit index stays on the line: x^2y is x²y, not x to the 2y. */
  it('raises one letter or one number, never the term after it', () => {
    expect(sup('x^3 - 3x^2y + 3xy^2 - y^3')).toBe('x[3] - 3x[2]y + 3xy[2] - y[3]')
    expect(sup('2a^2b^8')).toBe('2a[2]b[8]')
    expect(sup('N = 5 x 2^t')).toBe('N = 5 × 2[t]')
    expect(sup('Na→Na^++e^-')).toBe('Na→Na[+]+e[−]')
  })

  it('closes up a spaced index so a wrap cannot split it, and keeps nested brackets', () => {
    expect(sup('2^(2x + 2)')).toBe('2[2x+2]')
    expect(sup('(x^(2/3))^(3/2)')).toBe('(x[2/3])[3/2]')
    expect(sup('3^(2x − 1) = 27')).toBe('3[2x−1] = 27')
  })

  it('sets a reaction written with -> as one, counts low, coefficients on the line', () => {
    expect(sup('2Na + Cl2 -> 2NaCl')).toBe('2Na + Cl₂ → 2NaCl')
    expect(sup('Fe2O3 + 3CO -> 2Fe + 3CO2')).toBe('Fe₂O₃ + 3CO → 2Fe + 3CO₂')
    // Only the arrow's own line is a reaction.
    expect(sup('Step 2: A2\nMg -> Mg2+')).toBe('Step 2: A2\nMg → Mg2+')
  })

  it('leaves text with nothing to read untouched, and a bare caret as written', () => {
    for (const t of ['Year 10 and 11', 'a <-- b', 'HTML <!-- note -->', '3 x y', 'x^']) {
      expect(mathRuns(t).map((r) => r.text).join('')).toBe(t)
    }
  })

  it('writes HTML superscripts', () => {
    expect(mathHtml('6.02 x 10^23')).toBe('6.02 × 10<sup>23</sup>')
  })
})

/* ---------- Across the whole pack ---------- */

const ROOT = join(import.meta.dirname, '../../../../supabase/seed')
function jsonFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const full = join(dir, n)
    return statSync(full).isDirectory() ? jsonFiles(full) : n.endsWith('.json') ? [full] : []
  })
}
const files = jsonFiles(ROOT).map((f) => ({ name: f.split('supabase/seed/')[1]!, data: JSON.parse(readFileSync(f, 'utf8')) as unknown }))

/** Every diagram in the pack, wherever it sits (lesson visuals, resources, examples). */
function* diagrams(node: unknown, where: string): Generator<{ where: string; component: string; props: Record<string, unknown> }> {
  if (Array.isArray(node)) { for (const [i, v] of node.entries()) yield* diagrams(v, `${where}[${i}]`); return }
  if (!node || typeof node !== 'object') return
  const o = node as Record<string, unknown>
  if (typeof o.component === 'string' && o.props && typeof o.props === 'object') yield { where, component: o.component, props: o.props as Record<string, unknown> }
  for (const [k, v] of Object.entries(o)) yield* diagrams(v, `${where}.${k}`)
}
function* strings(node: unknown): Generator<string> {
  if (typeof node === 'string') yield node
  else if (Array.isArray(node)) for (const v of node) yield* strings(v)
  else if (node && typeof node === 'object') for (const v of Object.values(node)) yield* strings(v)
}
const KEYBOARD = /\^|(?<!-)->/

/** The components that read their text through svgMath. Any other draws a caret as a caret. */
const READERS: Record<string, (p: { props: Record<string, unknown>; alt: string }) => React.ReactElement | null> = {
  'equation-card': EquationCard,
  'trace-table': TraceTable,
  'four-box': FourBox,
}

describe('keyboard maths in the pack', () => {
  const all = files.flatMap((f) => [...diagrams(f.data, f.name)])

  it('found the diagrams', () => {
    expect(all.length).toBeGreaterThan(1000)
    // A floor, so a scan that stops matching cannot pass by finding nothing.
    expect(all.filter((d) => [...strings(d.props)].some((s) => KEYBOARD.test(s))).length).toBeGreaterThan(20)
  })

  /**
   * "kx^n -> knx^(n-1)" was drawn as typed, in 20px bold, on the Further Maths card for the
   * one rule of differentiation. A string with a caret or an ASCII arrow is fine only in a
   * component that reads it.
   */
  it('puts a caret or an ASCII arrow only where the diagram reads it', () => {
    const bad = all
      .filter((d) => !(d.component in READERS))
      .flatMap((d) => [...strings(d.props)].filter((s) => KEYBOARD.test(s)).map((s) => `${d.where} (${d.component}): ${s}`))
    expect(bad).toEqual([])
  })

  it('draws no caret or ASCII arrow in any card, table or four-box', () => {
    const bad = all
      .filter((d) => d.component in READERS)
      .flatMap((d) => {
        const Reader = READERS[d.component]!
        const markup = renderToStaticMarkup(<Reader props={d.props} alt="" />)
        const text = markup.replace(/<[^>]+>/g, ' ')
        return /\^|-&gt;/.test(text) ? [`${d.where}: ${text.replace(/\s+/g, ' ').slice(0, 100)}`] : []
      })
    expect(bad).toEqual([])
  })
})

/**
 * Units and formulae have a printed form in Unicode, so the content holds that form
 * rather than relying on a renderer: cm³ and mol/dm³, CO₂ and C₂H₅OH. The marker's
 * accepted lists are left alone (a student types the plain digits), and so is alt text.
 */
describe('printed units and formulae', () => {
  const display = files.flatMap((f) => {
    const out: { where: string; s: string; chem: boolean }[] = []
    const chem = /^(content\/(chemistry|biology)\/|resources\/chemistry)/.test(f.name)
    const walk = (node: unknown, path: string) => {
      if (typeof node === 'string') {
        if (!/\.(alt|id|code|accepted\[\d+\])$/.test(path) && !path.includes('.accepted[')) out.push({ where: `${f.name}${path}`, s: node.replace(/\$[^$]*\$|`[^`]*`/g, ''), chem })
      } else if (Array.isArray(node)) node.forEach((v, i) => walk(v, `${path}[${i}]`))
      else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) walk(v, `${path}.${k}`)
    }
    walk(f.data, '')
    return out
  })

  it('writes cm³, dm³ and m², not cm3, dm3 and m2', () => {
    const bad = display.filter(({ s }) => /\b(mm|cm|dm|km)[23]\b|\d ?m[23]\b|\/[ms][23]\b/.test(s)).map(({ where, s }) => `${where}: ${s.slice(0, 80)}`)
    expect(bad).toEqual([])
  })

  it('sets the counts in a Chemistry or Biology formula low', () => {
    const formula = /(?<![A-Za-z])(?:[A-Z][a-z]?\d*|\(|\)\d*)*[A-Z][a-z]?\d+(?:[A-Z][a-z]?\d*)*(?![A-Za-z0-9+−-])/g
    const diatomic = /^(O2|H2|N2|Cl2|F2|Br2|I2|O3)$/
    const bad = display
      .filter((d) => d.chem)
      .flatMap(({ where, s }) => (s.match(formula) ?? [])
        .map((t) => t.replace(/^\d+/, '').replace(/^\(|\)$/g, ''))
        .filter((t) => !/^(AO|PM)\d+$/.test(t) && ((t.match(/[A-Z]/g) ?? []).length >= 2 || diatomic.test(t)))
        .map((t) => `${where}: ${t}`))
    expect(bad).toEqual([])
  })
})
