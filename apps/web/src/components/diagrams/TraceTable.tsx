import { useLayoutEffect, useRef } from 'react'
import { REFIT, useAvailableWidth } from '../fitSvgText.ts'
import { DISPLAY, FONT, INK, INK_2, RULE } from './index.tsx'
import { normaliseMath, svgMath } from './svgMath.tsx'
import { CHAR_WIDTH, LINE_HEIGHT, charBudget, columnWidths, fitColumns, forceColumns, forcedCharBudget, rowHeight, wrapCellForced } from './tableLayout.ts'

/**
 * A table: one column per variable (plus an optional output column), one row per step.
 * Began as a trace table and now carries comparison tables across every subject too.
 * Props: { columns: string[], rows: string[][], title?: string, highlight?: number }.
 * Empty strings leave a cell blank, which is how a trace table shows an unchanged value.
 * Long cells wrap and their row grows, so text never overlaps a neighbour or is clipped.
 *
 * The table measures the box it is drawn in and lays its columns out to that width (see
 * fitColumns), so on a phone the prose columns wrap onto more lines instead of the whole
 * table scrolling sideways with its last column out of sight.
 */
export function TraceTable({ props, alt }: { props: Record<string, unknown>; alt: string }) {
  // Read as keyboard maths before anything is measured (svgMath.tsx): the arrow and
  // closed-up indices are what is drawn, and a wrap never splits an index.
  const columns = ((props.columns as string[] | undefined) ?? []).map(normaliseMath)
  const rows = ((props.rows as string[][] | undefined) ?? []).map((r) => r.map((c) => normaliseMath(c ?? '')))
  const highlight = typeof props.highlight === 'number' ? props.highlight : -1

  const svg = useRef<SVGSVGElement>(null)
  const available = useAvailableWidth(svg)
  // fitColumns' own target already sits 2 below whatever it is given, but that lands the
  // viewBox flush with the box's measured width — no margin against a font that measures
  // a hair wider than CHAR_WIDTH assumes. Asking for 2 less than the real box keeps a
  // phone card's table inside 296 on the 298-wide box the brief measures, not just
  // exactly filling it.
  const budget = available === undefined ? Infinity : available - 2
  let widths = fitColumns(columns, rows, budget)
  // fitColumns documents that a table with enough long, unbreakable words in enough
  // columns can still be wider than this even at its tightest: five columns of prose
  // (Hormones and the endocrine system), nine columns of numbers (a value table for a
  // reciprocal graph), or ten columns nine of which are a single letter (DNA base
  // pairing) all did, and scrolled. forceColumns takes the extra step, closing every
  // column past its word floor and leaving wrapCellForced to hyphenate whichever prose
  // word no longer fits — never a number, which forceColumns never shrinks past.
  let forced = false
  if (widths.reduce((a, b) => a + b, 0) + 2 > budget) {
    widths = forceColumns(columns, rows, columnWidths(columns, rows), budget)
    forced = true
  }
  // forceColumns closes a column up to FORCE_PADDING rather than fitColumns' own
  // CELL_PADDING, so charBudget's assumption would under-count how much text actually
  // fits and hyphenate more of it than the column needs.
  const budgets = widths.map(forced ? forcedCharBudget : charBudget)
  const xs = widths.reduce<number[]>((acc, w) => [...acc, (acc[acc.length - 1] ?? 1) + w], [1]).slice(0, -1)
  const W = widths.reduce((a, b) => a + b, 0) + 2

  const header = columns.map((c, i) => wrapCellForced(c, budgets[i]!))
  const body = rows.map((r) => columns.map((_, i) => wrapCellForced(r[i] ?? '', budgets[i]!)))
  const headH = rowHeight(Math.max(1, ...header.map((l) => l.length)))
  const bodyH = body.map((cells) => rowHeight(Math.max(1, ...cells.map((l) => l.length))))

  // The title wraps to the table's width too: an unwrapped title wider than the table
  // made the fitter widen the drawing and put it back into a sideways scroll.
  const title = props.title ? wrapCellForced(normaliseMath(String(props.title)), Math.max(1, Math.floor((W - 2) / TITLE_CHAR))) : []
  const top = title.length ? title.length * LINE_HEIGHT + 7 : 0
  const bodyTop = top + 1 + headH
  // Each row starts where the one above it ends.
  const rowTops: number[] = []
  bodyH.reduce((y, h) => { rowTops.push(y); return y + h }, bodyTop)
  const H = bodyTop + bodyH.reduce((a, b) => a + b, 0) + 1
  // The figure fitted this drawing at its first size; a new size needs a new fit.
  useLayoutEffect(() => {
    svg.current?.dispatchEvent(new Event(REFIT, { bubbles: true }))
  }, [W, H])

  // Lines are centred as a block inside their row; 12 is the baseline offset for 12px text.
  // Each line has its own y, not a dy from the one above: a line ending on a raised index
  // (svgMath) would otherwise lift every line after it.
  const cell = (lines: string[], cx: number, rowTop: number, h: number, key: string, font: string, weight: number, fill: string) => {
    const y = rowTop + (h - lines.length * LINE_HEIGHT) / 2 + 12
    return (
      <text key={key} x={cx} y={y} textAnchor="middle" fontFamily={font} fontSize="12" fontWeight={weight} fill={fill}>
        {lines.map((l, k) => (
          <tspan key={k} x={cx} y={y + k * LINE_HEIGHT}>{svgMath(l, 12)}</tspan>
        ))}
      </text>
    )
  }

  return (
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: W * 1.1 }} role="img" aria-label={alt}>
      {title.length ? (
        <text x={1} y={14} fontFamily={DISPLAY} fontSize="12" fontWeight="700" fill={INK}>
          {title.map((l, k) => <tspan key={k} x={1} y={14 + k * LINE_HEIGHT}>{svgMath(l, 12)}</tspan>)}
        </text>
      ) : null}
      <rect x={1} y={top + 1} width={W - 2} height={headH} fill="var(--subject-soft)" stroke={RULE} />
      {header.map((lines, i) => cell(lines, xs[i]! + widths[i]! / 2, top + 1, headH, `h${i}`, DISPLAY, 700, INK))}
      {body.map((cells, j) => (
        <g key={`r${j}`}>
          <rect x={1} y={rowTops[j]} width={W - 2} height={bodyH[j]} fill={j === highlight ? '#fff3c4' : j % 2 ? '#fafafa' : '#fff'} stroke={RULE} />
          {cells.map((lines, i) => cell(lines, xs[i]! + widths[i]! / 2, rowTops[j]!, bodyH[j]!, `c${j}${i}`, FONT, 400, rows[j]![i] ? INK : INK_2))}
        </g>
      ))}
      {columns.map((_, i) => i > 0 && <line key={`v${i}`} x1={xs[i]} y1={top + 1} x2={xs[i]} y2={H - 1} stroke={RULE} />)}
    </svg>
  )
}

/** The bold display face runs wider than the body text CHAR_WIDTH was measured on. */
const TITLE_CHAR = CHAR_WIDTH + 0.6
