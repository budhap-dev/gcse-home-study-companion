import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { BLOCK_INFO, BLOCK_GROUPS, isBlockQuestion, KIND_INFO, PROGRAMMING_KINDS } from '@study/shared'
import { renderRichText } from '../../components/RichText.tsx'
import { BLOCKS, PROGRAMMING_ITEMS, PROGRAMMING_TASKS } from '../../content/programming.ts'
import type { ProgrammingLog } from '../../progress/store.ts'
import { Programming, repeatedMistakes } from './Programming.tsx'
import { ProgrammingTask } from './ProgrammingTask.tsx'

const render = (path: string) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/subjects/:subjectId/programming" element={<Programming />} />
        <Route path="/subjects/:subjectId/programming/:taskId" element={<ProgrammingTask />} />
      </Routes>
    </MemoryRouter>,
  )
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')

describe('the C# programming page', () => {
  const html = render('/subjects/computer-science/programming')

  it('lists every block and task, every group of blocks and every kind, written or not', () => {
    for (const k of PROGRAMMING_KINDS) expect(html).toContain(KIND_INFO[k].label)
    for (const g of BLOCK_GROUPS) expect(text(html)).toContain(BLOCK_INFO[g].label)
    for (const t of PROGRAMMING_ITEMS) expect(html).toContain(`/subjects/computer-science/programming/${t.id}`)
    expect(html).toContain('Coming soon')
  })

  it('lists the building blocks before the exam programs', () => {
    expect(html.indexOf('Building blocks')).toBeLessThan(html.indexOf('Exam programs'))
    expect(BLOCKS.map((b) => b.group)).toEqual([...BLOCK_GROUPS])
  })

  it('is only for Computer Science', () => {
    expect(render('/subjects/maths/programming')).toContain('Programming practice is for Computer Science')
  })
})

describe('a programming task', () => {
  it('prints the whole task, and keeps the model answer and the table until an attempt', () => {
    for (const t of PROGRAMMING_TASKS) {
      const page = text(render(`/subjects/computer-science/programming/${t.id}`))
      expect(page, t.id).toContain(t.title)
      expect(page, t.id).toContain(`[${t.marks} marks]`)
      for (const v of t.values) expect(page, t.id).toContain(v.name)
      for (const s of t.subroutines) expect(page, t.id).toContain(s.signature)
      // Nothing to copy before writing: no model, no table, no scheme.
      expect(page, t.id).not.toContain('Model answer')
      expect(page, t.id).not.toContain('Should output')
      expect(page, t.id).not.toContain('Called as')
      expect(page, t.id).not.toContain('Tick each mark')
      expect(page, t.id).not.toMatch(/\/\/\s*@[A-L]/)
    }
  })

  it('asks a pseudo-code task in pseudo-code, and shows a C# task its record structure', () => {
    for (const t of PROGRAMMING_TASKS) {
      const page = text(render(`/subjects/computer-science/programming/${t.id}`))
      if (t.language === 'pseudo') {
        expect(page, t.id).toContain('Write an algorithm, using pseudo-code')
        expect(page, t.id).not.toContain('C# syntax')
      } else {
        expect(page, t.id).not.toContain('using pseudo-code')
      }
      if (t.record) expect(page, t.id).toContain(t.record.split('\n')[0]!)
    }
  })

  it('asks a building block as a question, its answer kept back until it is answered', () => {
    for (const b of PROGRAMMING_ITEMS.filter(isBlockQuestion)) {
      const page = text(render(`/subjects/computer-science/programming/${b.id}`))
      expect(page, b.id).toContain(b.title)
      expect(page, b.id).toContain('Building block')
      expect(page, b.id).not.toContain(b.question.solution.slice(0, 40).replace(/[`*]/g, ''))
      expect(page, b.id).not.toContain('Next:')
    }
  })

  it('says so for a task that is not in the app', () => {
    expect(render('/subjects/computer-science/programming/no-such-task')).toContain('not in the app')
  })
})

describe('repeated mistakes', () => {
  const log = (taskId: string, at: string, mistakes: string[], removed?: boolean): ProgrammingLog =>
    ({ id: `${taskId}-${at}`, taskId, topicId: 't', ticked: [], worked: true, score: 0, marks: 5, mistakes, at, ...(removed ? { removed } : {}) })

  it('counts each task once, by its latest marking, and leaves out taken-back markings', () => {
    const logs = [
      log('a', '2026-12-01', ['no-loop', 'boundary']),
      log('a', '2026-12-02', ['boundary']),
      log('b', '2026-12-03', ['boundary', 'no-loop']),
      log('c', '2026-12-04', ['boundary'], true),
    ]
    expect(repeatedMistakes(logs)).toEqual([
      { id: 'boundary', tasks: ['b', 'a'] },
      { id: 'no-loop', tasks: ['b'] },
    ])
  })
})

/**
 * RichText sets $…$ as maths, and C# writes $"…" for an interpolated string. Two on one line in
 * a prompt, an option or a note would be set as maths in place of the code; none may be.
 */
describe('programming text', () => {
  it('never sets C# as maths', () => {
    const texts = PROGRAMMING_ITEMS.flatMap((i) =>
      isBlockQuestion(i)
        ? [i.question.prompt, i.question.solution, ...(i.question.type === 'multiple-choice' ? i.question.options : []), ...i.question.markScheme.map((m) => m.description)]
        : [i.scenario, ...i.requirements, ...i.values.map((v) => v.about), i.hints[0], ...i.scheme.design.map((p) => p.text), ...i.scheme.logic.map((p) => p.text), i.alternative?.note ?? '', ...i.wrong.map((w) => w.why)],
    )
    expect(texts.length).toBeGreaterThan(400)
    for (const t of texts) expect(renderRichText(t), t).not.toContain('katex')
  })
})
