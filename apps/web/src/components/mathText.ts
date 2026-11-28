import { chemText } from './diagrams/chemText.ts'

/** A stretch of text, either on the line or raised as an index. */
export interface MathRun { text: string; sup: boolean }

/**
 * Keyboard maths made fit to read. Content and the marker's accepted answers are written
 * the way a keyboard gives them — `kx^n -> knx^(n-1)`, `6.02 x 10^23`, `Mg + 2HCl -> MgCl2 + H2`
 * — and every place that showed them as written printed the caret and the ASCII arrow:
 * a Further Maths card read "kx^n -> knx^(n-1)" in 20px bold, and 95 shown answers read
 * "x^2+8x+15". This is the one reading of that notation, used by the SVG diagrams, the
 * cheat sheet and RichText (outside its maths and code), so a new string is right
 * wherever it appears.
 *
 * - `->` becomes →, and a line written with one is a reaction, so its formulae get their
 *   counts set low (chemText): MgCl₂, not MgCl2. Only that line: a paragraph is not a
 *   reaction because one of its lines is. A `-->` is left alone.
 * - A digit, " x ", a digit is a multiplication: 6.02 × 10.
 * - Spaces inside an index group are closed up, `2^(2x + 2)` → `2^(2x+2)`, so a line
 *   wrapped at its spaces never splits an index.
 */
export function normaliseMath(text: string): string {
  if (!/\^|->|\d x \d/.test(text)) return text
  let out = text
  if (/(?<!-)->/.test(out)) out = out.split('\n').map((line) => (/(?<!-)->/.test(line) ? chemText(line.replace(/(?<!-)->/g, '→')) : line)).join('\n')
  return out
    .replace(/(\d) x (?=\d)/g, '$1 × ')
    .replace(/\^([({])([^(){}]*)([)}])/g, (_, open: string, inner: string, close: string) => `^${open}${inner.replace(/\s+/g, '')}${close}`)
}

/** The closing bracket that matches the one at `start`, or -1. */
function closing(text: string, start: number): number {
  const open = text[start]!
  const close = open === '(' ? ')' : '}'
  let depth = 0
  for (let i = start; i < text.length; i++) {
    if (text[i] === open) depth++
    else if (text[i] === close && --depth === 0) return i
  }
  return -1
}

/**
 * The text split into runs on the line and runs raised as indices. An index is what
 * follows a caret: a bracketed group, whose brackets are dropped (`x^(n-1)` raises `n−1`,
 * as ASCIIMath reads it), or a signed number, or one letter, or a bare sign (an ion's
 * charge, `Na^+`) — so `x^2y` raises the 2 and leaves the y on the line, and `10^-10`
 * raises `−10`. A caret with nothing after it is
 * kept as written.
 */
export function mathRuns(text: string): MathRun[] {
  const s = normaliseMath(text)
  const runs: MathRun[] = []
  const push = (t: string, sup: boolean) => {
    if (!t) return
    const last = runs[runs.length - 1]
    if (last && last.sup === sup) last.text += t
    else runs.push({ text: t, sup })
  }
  let i = 0
  while (i < s.length) {
    const caret = s.indexOf('^', i)
    if (caret < 0) { push(s.slice(i), false); break }
    push(s.slice(i, caret), false)
    const next = s[caret + 1]
    let index = ''
    let end = caret + 1
    if (next === '(' || next === '{') {
      const close = closing(s, caret + 1)
      if (close > 0) { index = s.slice(caret + 2, close); end = close + 1 }
    } else {
      const m = /^(?:[-−+]?(?:\d+(?:\.\d+)?|[A-Za-zα-ωπ])|[-−+])/.exec(s.slice(caret + 1))
      if (m) { index = m[0]; end = caret + 1 + m[0].length }
    }
    if (index) push(index.replace(/-/g, '−'), true)
    else push('^', false)
    i = end
  }
  return runs
}

/** The text as HTML, indices in <sup>. The text itself is passed through as written. */
export function mathHtml(text: string): string {
  if (!/\^|->|\d x \d/.test(text)) return text
  return mathRuns(text).map((r) => (r.sup ? `<sup>${r.text}</sup>` : r.text)).join('')
}
