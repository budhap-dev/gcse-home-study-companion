import type { ReactNode } from 'react'
import { mathRuns, normaliseMath } from '../mathText.ts'

export { normaliseMath }

/** An index is set at this fraction of the line's size, and raised by RAISE of it. */
const INDEX = 0.7
const RAISE = 0.38

/**
 * One line of diagram text with its indices raised, for inside a <text> or <tspan>:
 * `kx^n → knx^(n-1)` draws as kxⁿ → knxⁿ⁻¹ for any index, including the ones Unicode has
 * no superscript for (q, ½, −2/3).
 *
 * The raise is a dy shift and the next run's dy puts it back, rather than baseline-shift,
 * which Firefox ignores in SVG. A line that ends on an index is left raised, so callers
 * give each line its own absolute y (its own <text>, or a <tspan> with y) rather than a
 * dy from the line before.
 */
export function svgMath(text: string, size: number): ReactNode {
  const runs = mathRuns(text)
  if (runs.length === 1 && !runs[0]!.sup) return runs[0]!.text
  const up = Math.round(size * RAISE * 10) / 10
  let raised = false
  return runs.map((r, k) => {
    if (r.sup) {
      raised = true
      return <tspan key={k} dy={-up} fontSize={Math.round(size * INDEX * 10) / 10}>{r.text}</tspan>
    }
    const dy = raised ? up : undefined
    raised = false
    return dy === undefined ? <tspan key={k}>{r.text}</tspan> : <tspan key={k} dy={dy}>{r.text}</tspan>
  })
}

/**
 * How many full-size characters the line takes once drawn: an index counts at its own
 * size and its caret and brackets not at all. Measuring the raw string wrapped
 * "(A × 10^p) × (B × 10^q)" a line early, splitting "(B ×" from its "10^q)".
 */
export function mathLength(text: string): number {
  return mathRuns(text).reduce((n, r) => n + [...r.text].length * (r.sup ? INDEX : 1), 0)
}
