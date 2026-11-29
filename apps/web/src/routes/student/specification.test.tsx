import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { SPEC_POINTS, SUBJECTS } from '@study/shared'
import { describe, expect, it } from 'vitest'
import { Specification } from './Specification.tsx'

const render = (subjectId: string) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/subjects/${subjectId}/specification`]}>
      <Routes>
        <Route path="/subjects/:subjectId/specification" element={<Specification />} />
      </Routes>
    </MemoryRouter>,
  )

describe('the specification checklist', () => {
  it.each(Object.keys(SPEC_POINTS).map((id) => [id]))('lists every point of the board’s specification: %s', (subjectId) => {
    const html = render(subjectId)
    const codes = SPEC_POINTS[subjectId]!.flatMap((s) => s.points.map((p) => p.code))
    for (const c of codes) expect(html, c).toContain(`id="point-${c}"`)
    expect(html.match(/<li id="point-/g)).toHaveLength(codes.length)
  })

  it('names the Maths gaps: A8 has no topic, R7 is listed but not yet taught', () => {
    const html = render('maths')
    expect(html).toContain('96 of 97 points have a topic')
    const a8 = html.slice(html.indexOf('id="point-A8"'), html.indexOf('id="point-A9"'))
    expect(a8).toContain('No topic.')
    expect(a8).toContain('used throughout the pack')
    const r7 = html.slice(html.indexOf('id="point-R7"'), html.indexOf('id="point-R8"'))
    expect(r7).toContain('listed, not yet taught')
  })

  it('gives every Physics point a topic, and counts a section a topic cites', () => {
    const html = render('physics')
    expect(html).toContain('91 of 91 points have a topic')
    const transfers = html.slice(html.indexOf('id="point-4.2.4.2"'), html.indexOf('id="point-4.2.4.3"'))
    expect(transfers).toContain('Mains electricity')
    // Electromagnetic devices cites 4.7.2, the motor effect, which holds 4.7.2.1 to 4.7.2.4.
    const motor = html.slice(html.indexOf('id="point-4.7.2.3"'), html.indexOf('id="point-4.7.2.4"'))
    expect(motor).toContain('Electromagnetic devices')
  })

  it('lists English under AQA’s headings and objectives, with the units that teach each', () => {
    const lit = render('english-literature')
    expect(lit).toContain('The content of the AQA 8702 specification under the board’s own headings, condensed')
    expect(lit).toContain('9 of 10 points have a topic')
    const shakespeare = lit.slice(lit.indexOf('id="point-3.1.1"'), lit.indexOf('id="point-3.1.2"'))
    for (const t of ['Macbeth: Macbeth and Lady Macbeth', 'Macbeth: ambition, power, guilt and the supernatural']) expect(shakespeare).toContain(t)
    expect(shakespeare).not.toContain('Jekyll')
    const skills = lit.slice(lit.indexOf('id="point-3.3"'), lit.indexOf('id="point-AO1"'))
    expect(skills).toContain('No topic.')
    const lang = render('english-language')
    expect(lang).toContain('12 of 12 points have a topic')
    // AO1 is cited by the Paper 1 and Paper 2 opening questions, and not by AO10 or the like.
    const ao1 = lang.slice(lang.indexOf('id="point-AO1"'), lang.indexOf('id="point-AO2"'))
    expect(ao1).toContain('Paper 2 Questions 1 and 2')
    expect(lang.slice(lang.indexOf('id="point-AO8"'), lang.indexOf('id="point-AO9"'))).toContain('Speaking and Listening')
  })

  it('lists Music’s content and set works, numbering only the areas of study the board numbers', () => {
    const html = render('music')
    expect(html).toContain('16 of 16 points have a topic')
    expect(html).toContain('>AoS1</span>')
    // A set work has no number of its own, so none is printed, and its own topic teaches it.
    const bach = html.slice(html.indexOf('id="point-bach"'), html.indexOf('id="point-beethoven"'))
    expect(bach).not.toContain('>bach</span>')
    expect(bach).toContain('/topics/bach-brandenburg-5')
  })

  it('lists French themes, subjects and grammar, and names the gaps', () => {
    const html = render('french')
    expect(html).toContain('49 of 52 points have a topic')
    for (const gap of ['equality', 'music', 'nouns']) {
      const at = html.indexOf(`id="point-${gap}"`)
      expect(html.slice(at, html.indexOf('</li>', at)), gap).toContain('No topic.')
    }
    const conditional = html.slice(html.indexOf('id="point-conditional"'), html.indexOf('id="point-imperative"'))
    expect(conditional).toContain('/topics/ideal-holiday')
  })

  it('has a checklist for every subject', () => {
    for (const s of SUBJECTS) expect(SPEC_POINTS[s.id]?.length, s.id).toBeGreaterThan(0)
  })
})
