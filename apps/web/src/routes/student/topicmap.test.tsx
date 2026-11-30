import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { SUBJECTS, SYLLABUS } from '@study/shared'
import { describe, expect, it } from 'vitest'
import { topicsForSubject } from '../../content/index.ts'
import { setProfile } from '../../progress/store.ts'
import { TopicMap } from './TopicMap.tsx'

// The store writes through localStorage and drops the write without it, so a profile set
// by a test would never reach the page.
const stored = new Map<string, string>()
globalThis.localStorage = { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => void stored.set(k, v), removeItem: (k: string) => void stored.delete(k) } as unknown as Storage

const render = (subjectId: string, query = '') =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/subjects/${subjectId}${query}`]}>
      <Routes>
        <Route path="/subjects/:subjectId" element={<TopicMap />} />
      </Routes>
    </MemoryRouter>,
  )

const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll("'", '&#x27;')

describe('the subject map', () => {
  /** The map's promise is every topic: each one a square that names itself, in every subject. */
  it.each(SUBJECTS.map((s) => [s.id]))('draws every written topic as a named button: %s', (subjectId) => {
    const html = render(subjectId)
    for (const t of topicsForSubject(subjectId)) expect(html, t.id).toContain(`aria-label="${escape(t.title)}, Year ${t.year}, Not started"`)
    expect(html.match(/aria-pressed="true" aria-label=/g)).toHaveLength(1)
  })

  it('opens a topic in the panel, with the ladder and what comes next', () => {
    const html = render('maths')
    expect(html).toContain('aria-label="Topic"')
    expect(html).toContain('Mastery: not started')
    expect(html).toContain('Start the lesson.')
  })

  it('names every square, for the screens with room to show it', () => {
    const html = render('maths')
    for (const t of topicsForSubject('maths')) expect(html, t.id).toContain(`md:line-clamp-3">${escape(t.title)}</span>`)
  })

  /** UXI-10: the year being studied is what the map is for; the whole subject is a click away. */
  it("opens on the student's own year, and picks a topic from it", () => {
    setProfile({ year: 10 })
    try {
      const html = render('maths')
      expect(html).toMatch(/aria-pressed="true"[^>]*>Year 10(<!-- -->)?<span[^>]*> · yours<\/span><\/button>/)
      // The note under the tabs speaks of the year shown, not a fixed "You are in" line.
      expect(html).toContain('Year 10 is your year: this year’s work.')
      expect(html).not.toContain('You are in Year 10<')
      const nine = topicsForSubject('maths').find((t) => t.year === 9)!
      expect(html).not.toContain(`aria-label="${escape(nine.title)}, Year 9`)
      expect(html).toMatch(/aria-pressed="true" aria-label="[^"]*, Year 10, Not started"/)
      expect(html).toContain('Year 10</span>')
    } finally {
      setProfile({})
    }
  })

  it('opens on all years for a student who has not said theirs, or whose year the subject does not teach', () => {
    expect(render('maths')).toMatch(/aria-pressed="true"[^>]*>All years<\/button>/)
    setProfile({ year: 9 })
    try {
      expect(render('further-maths')).toMatch(/aria-pressed="true"[^>]*>All years<\/button>/)
    } finally {
      setProfile({})
    }
  })
})

describe('the list view', () => {
  /** The school's whole plan, every row, as before the map: scope stays visible (see show-the-whole-plan). */
  it('still lists every row of the school plan by year', () => {
    const html = render('maths', '?view=list')
    const rows = (SYLLABUS.maths ?? []).flatMap((b) => b.topics)
    expect(rows.length).toBeGreaterThan(0)
    for (const year of new Set((SYLLABUS.maths ?? []).map((b) => b.year))) expect(html).toContain(`Year ${year}</span>`)
    expect(html).toContain('Coming soon')
    expect(html).not.toContain('aria-label="Topic"')
  })
})

/**
 * The specification order (Settings): a teacher's view. Topics by the board's numbers, no
 * school years and no list of the school's plan.
 */
describe('the subject map in specification order', () => {
  it('sets out Chemical changes in the board’s order, numbered, without school years', () => {
    stored.set('study-companion.order', 'spec')
    try {
      const html = render('chemistry')
      const order = ['4.4.1.1–4.4.1.3', '4.4.1.4', '4.4.2.1, 4.4.2.2, 4.4.2.4', '4.4.2.3', '4.4.2.6', '4.4.3.1–4.4.3.3, 4.4.3.5', '4.4.3.4, 4.4.3.5']
      const at = order.map((n) => html.indexOf(`aria-label="${n} `))
      expect(at.every((i) => i > 0), String(at)).toBe(true)
      expect([...at].sort((a, b) => a - b)).toEqual(at)
      expect(html).not.toContain('aria-label="School year"')
      expect(html).not.toContain('List by year')
      expect(html).not.toMatch(/, Year \d+, /)
      expect(html).toContain('Following the AQA 8462 specification')
    } finally {
      stored.delete('study-companion.order')
    }
  })

  /** A topic with no number, a bridging topic or an unnumbered specification, must not fall back to its year. */
  it.each(SUBJECTS.map((s) => [s.id]))('names no school year on any tile: %s', (subjectId) => {
    stored.set('study-companion.order', 'spec')
    try {
      const html = render(subjectId)
      expect(html).not.toMatch(/, Year \d+, /)
      expect(html, 'the header').not.toMatch(/Years? \d/)
      for (const t of topicsForSubject(subjectId)) expect(html, t.id).toMatch(new RegExp(`aria-label="[^"]*${escape(t.title).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}, Not started[,"]`))
    } finally {
      stored.delete('study-companion.order')
    }
  })

  it('offers the board’s exam papers in place of the years, where units sit on different papers', () => {
    stored.set('study-companion.order', 'spec')
    try {
      const chemistry = render('chemistry')
      expect(chemistry).toContain('aria-label="Exam paper"')
      expect(chemistry).toMatch(/aria-pressed="true"[^>]*>All papers<\/button>/)
      for (const p of ['Paper 1', 'Paper 2']) expect(chemistry).toContain(`>${p}</button>`)
      const maths = render('maths')
      expect(maths).not.toContain('aria-label="Exam paper"')
      expect(maths).toContain('Every paper can ask about any topic.')
    } finally {
      stored.delete('study-companion.order')
    }
  })

  it('heads each run of a unit with the board’s sub-section, in order, where the board numbers one', () => {
    stored.set('study-companion.order', 'spec')
    try {
      const html = render('chemistry')
      const heads = ['4.4.1</span> Reactivity of metals', '4.4.2</span> Reactions of acids', '4.4.3</span> Electrolysis'].map((h) => html.indexOf(h))
      expect(heads.every((i) => i > 0), String(heads)).toBe(true)
      expect([...heads].sort((a, b) => a - b)).toEqual(heads)
      // Every topic sits under exactly one heading: no sub-section is cut into two runs.
      for (const id of ['chemistry', 'physics', 'business']) {
        const h = render(id)
        const codes = [...h.matchAll(/<h4[^>]*><span[^>]*>([\d.]+)<\/span>/g)].map((m) => m[1])
        expect(new Set(codes).size, id).toBe(codes.length)
        expect(codes.length, id).toBeGreaterThan(5)
      }
      expect(render('business')).toContain('1.4</span> Making the business effective')
      expect(render('maths')).not.toContain('<h4')
    } finally {
      stored.delete('study-companion.order')
    }
    expect(render('chemistry')).not.toContain('<h4')
  })

  it('opens on the tree: units, the board’s sub-sections, then a row per topic beside the topic panel', () => {
    stored.set('study-companion.order', 'spec')
    try {
      const html = render('chemistry')
      expect(html).toMatch(/aria-pressed="true"[^>]*>Tree<\/button>/)
      expect(html).toContain('>Map</button>')
      // Every topic a row that picks it, with its parts in its name; one picked, open in the panel beside.
      for (const t of topicsForSubject('chemistry')) expect(html, t.id).toMatch(new RegExp(`aria-pressed="(true|false)" aria-label="[^"]*${escape(t.title).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}, Not started, Nothing done yet"`))
      expect(html.match(/aria-pressed="true" aria-label="[^"]*Nothing done yet"/g)).toHaveLength(1)
      expect(html).toContain('aria-label="Topic"')
      expect(html).toContain('Open topic')
      // One button folds every unit.
      expect(html).toContain('aria-label="Collapse all units"')
      // Each unit folds, open to begin with.
      expect(html.match(/<details open=""/g)?.length).toBeGreaterThan(3)
      // A sub-section's rows hang from the branch rule under its heading.
      expect(html).toMatch(/4\.4\.1<\/span> Reactivity of metals<\/h4><ul class="flex flex-col ml-3 border-l-2/)
    } finally {
      stored.delete('study-companion.order')
    }
  })

  it('keeps the map one press away in the board’s order, with its panel', () => {
    stored.set('study-companion.order', 'spec')
    try {
      const html = render('chemistry', '?view=map')
      expect(html).toMatch(/aria-pressed="true"[^>]*>Map<\/button>/)
      expect(html).toContain('aria-label="Topic"')
      expect(html).toContain('aria-label="Exam paper"')
    } finally {
      stored.delete('study-companion.order')
    }
  })

  it('keeps the school’s plan as the default', () => {
    const html = render('chemistry')
    expect(html).toContain('List by year')
    expect(html).not.toContain('Following the AQA 8462 specification')
    expect(html).not.toContain('aria-label="Exam paper"')
  })
})
