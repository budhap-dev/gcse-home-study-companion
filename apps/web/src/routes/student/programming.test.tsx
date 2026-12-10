import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router'
import { describe, expect, it } from 'vitest'
import { KIND_INFO, PROGRAMMING_KINDS } from '@study/shared'
import { PROGRAMMING_TASKS } from '../../content/programming.ts'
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

  it('lists every task under its kind, and every kind, written or not', () => {
    for (const k of PROGRAMMING_KINDS) expect(html).toContain(KIND_INFO[k].label)
    for (const t of PROGRAMMING_TASKS) expect(html).toContain(`/subjects/computer-science/programming/${t.id}`)
    expect(html).toContain('Coming soon')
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
