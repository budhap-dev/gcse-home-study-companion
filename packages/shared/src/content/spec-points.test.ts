import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { Topic } from './topic.ts'
import { covers, NO_TOPIC, SPEC_POINTS, subsection, teaches } from '../specPoints/index.ts'
import { parseSpecPoint, specPlace } from './spec-number.ts'

const ROOT = join(import.meta.dirname, '../../../../supabase/seed/content')
function jsonFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? jsonFiles(full) : name.endsWith('.json') ? [full] : []
  })
}
const topics = jsonFiles(ROOT).map((f) => Topic.parse(JSON.parse(readFileSync(f, 'utf8'))))

/**
 * The specification checklist is read as the board's own list, so it is held to the topics
 * both ways: a topic may only name a point the board has, and a point no topic names must
 * say why.
 */
describe.each(Object.keys(SPEC_POINTS))('specification points: %s', (subjectId) => {
  const codes = SPEC_POINTS[subjectId]!.flatMap((s) => s.points.map((p) => p.code))
  const mine = topics.filter((t) => t.subjectId === subjectId)

  it('lists each point once, with its words', () => {
    expect(new Set(codes).size).toBe(codes.length)
    for (const s of SPEC_POINTS[subjectId]!) for (const p of s.points) expect(p.text.trim().length, p.code).toBeGreaterThan(3)
  })

  // A bridging topic's points describe Year 9 work in words; only numbered points are checked.
  it('knows every point a topic names, or the heading above some', () => {
    const unknown = mine.flatMap((t) => t.specPoints.filter((p) => parseSpecPoint(p) && !codes.some((c) => covers([p], c))).map((p) => `${t.id}: ${p}`))
    expect(unknown).toEqual([])
  })

  it('has a topic for every point, or says why not', () => {
    const points = SPEC_POINTS[subjectId]!.flatMap((s) => s.points)
    const taught = (c: string) => mine.some((t) => teaches(points.find((p) => p.code === c)!, t))
    const missing = codes.filter((c) => !taught(c) && !NO_TOPIC[subjectId]?.[c])
    expect(missing).toEqual([])
    const stale = Object.keys(NO_TOPIC[subjectId] ?? {}).filter((c) => !codes.includes(c) || taught(c))
    expect(stale, 'reasons for points that now have a topic, or are not points').toEqual([])
  })

  // A board that does not number its content names the topics that teach each point, so the
  // names are held to the content, and every topic must be somewhere on the board's list.
  const named = SPEC_POINTS[subjectId]!.flatMap((s) => s.points).filter((p) => p.units || p.topics || p.cites)
  it.runIf(named.length > 0)('names only units and topics that exist, and places every topic', () => {
    const units = new Set(mine.map((t) => t.unitId))
    const ids = new Set(mine.map((t) => t.id))
    expect(named.flatMap((p) => (p.units ?? []).filter((u) => !units.has(u)).map((u) => `${p.code}: unit ${u}`))).toEqual([])
    expect(named.flatMap((p) => (p.topics ?? []).filter((t) => !ids.has(t)).map((t) => `${p.code}: topic ${t}`))).toEqual([])
    expect(named.filter((p) => p.cites && !mine.some((t) => teaches({ code: p.code, text: '', cites: p.cites }, t))).map((p) => p.code), 'an objective no topic cites').toEqual([])
    const content = named.filter((p) => !p.cites)
    expect(mine.filter((t) => !content.some((p) => teaches(p, t))).map((t) => t.id), 'topics on no content point').toEqual([])
  })
})

describe('matching a point to its topics', () => {
  const topic = { id: 't', unitId: 'u', specPoints: ['Paper 1: AO2, 8 marks', 'AO10 overall'] }
  it('reads a cited objective as a whole word', () => {
    expect(teaches({ code: 'AO2', text: '', cites: 'AO2' }, topic)).toBe(true)
    expect(teaches({ code: 'AO1', text: '', cites: 'AO1' }, topic)).toBe(false)
  })
  it('takes a named unit or topic, and falls back to numbers otherwise', () => {
    expect(teaches({ code: 'x', text: '', units: ['u'] }, topic)).toBe(true)
    expect(teaches({ code: 'x', text: '', topics: ['t'] }, topic)).toBe(true)
    expect(teaches({ code: 'x', text: '', topics: [] }, topic)).toBe(false)
    expect(teaches({ code: '4.1', text: '' }, { ...topic, specPoints: ['4.1.2'] })).toBe(false)
    expect(teaches({ code: '4.1.2', text: '' }, { ...topic, specPoints: ['4.1'] })).toBe(true)
  })
})

describe('sub-sections', () => {
  it('puts every numbered topic of Physics, Chemistry and Business under a sub-section', () => {
    const lost: string[] = []
    for (const t of topics.filter((t) => ['physics', 'chemistry', 'business'].includes(t.subjectId))) {
      const home = specPlace(t)?.home
      if (home && !subsection(t.subjectId, home)) lost.push(`${t.id}: ${home}`)
    }
    expect(lost).toEqual([])
  })

  it('names a sub-section only for a real point’s parent, and none for subjects numbered straight to points', () => {
    for (const id of ['physics', 'chemistry']) for (const s of SPEC_POINTS[id]!) for (const p of s.points) {
      expect(subsection(id, p.code), `${id} ${p.code}`).toBeDefined()
    }
    expect(subsection('maths', 'N1')).toBeUndefined()
    expect(subsection('biology', '1.1')).toBeUndefined()
  })
})
