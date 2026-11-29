import { BIOLOGY_POINTS } from './biology.ts'
import { BUSINESS_POINTS } from './business.ts'
import { CHEMISTRY_POINTS } from './chemistry.ts'
import { COMPUTER_SCIENCE_POINTS } from './computer-science.ts'
import { ENGLISH_LANGUAGE_POINTS, ENGLISH_LITERATURE_POINTS } from './english.ts'
import { FRENCH_POINTS } from './french.ts'
import { FURTHER_MATHS_POINTS } from './further-maths.ts'
import { MATHS_POINTS } from './maths.ts'
import { MUSIC_POINTS } from './music.ts'
import { PHYSICS_POINTS } from './physics.ts'
import { SUBSECTION_NAMES } from './subsections.ts'
import type { SpecPoint, SpecSection } from './types.ts'

export type { SpecPoint, SpecSection } from './types.ts'

/**
 * Every numbered point of each board's specification, for the specification checklist
 * (specification order, step 3): each point, the topics that teach it, and the points that
 * nothing teaches, named. Subjects are added one at a time, each from its board's PDF.
 */
export const SPEC_POINTS: Record<string, SpecSection[]> = {
  maths: MATHS_POINTS,
  'further-maths': FURTHER_MATHS_POINTS,
  'computer-science': COMPUTER_SCIENCE_POINTS,
  business: BUSINESS_POINTS,
  physics: PHYSICS_POINTS,
  chemistry: CHEMISTRY_POINTS,
  biology: BIOLOGY_POINTS,
  'english-language': ENGLISH_LANGUAGE_POINTS,
  'english-literature': ENGLISH_LITERATURE_POINTS,
  french: FRENCH_POINTS,
  music: MUSIC_POINTS,
}

/**
 * Points no topic lists, and why, said on the checklist so the gap is a decision and not an
 * oversight. A test fails when one of them gains a topic.
 */
export const NO_TOPIC: Record<string, Record<string, string>> = {
  maths: {
    A8: 'Coordinates in all four quadrants are used throughout the pack, in every graph topic, and have no topic of their own.',
  },
  'english-literature': {
    '3.3': 'Skills, not content: reading critically, comparing and writing about texts are practised in every topic, and have no topic of their own.',
  },
  french: {
    equality: 'No topic yet. Equality is on the board’s list of subjects, which it says is not exhaustive, and no topic is about it.',
    music: 'No topic yet. Music comes up in passing (la fête de la musique in Festivals and traditions, concerts in Events in the francophone world), but no topic is about it.',
    nouns: 'No step teaches these rules. Feminine and plural nouns are met in the vocabulary of many topics (une actrice, les réseaux sociaux), and adjective agreement is taught, but the noun patterns are never set out.',
  },
  'further-maths': {
    '1.1': 'The specification says this GCSE number work is expected, not taught: it is used throughout and has no topic of its own.',
  },
}

/**
 * Whether a topic's list of points covers a checklist point: by naming it, or by naming a
 * heading above it. AQA numbers some content a level deeper than a topic chooses to cite, so
 * a topic on the motor effect lists 4.7.2, which holds 4.7.2.1 to 4.7.2.4.
 */
export function covers(topicPoints: readonly string[], code: string): boolean {
  return topicPoints.some((p) => p === code || code.startsWith(`${p}.`))
}

/**
 * Whether a topic teaches a checklist point. A point that names its units, topics or cited
 * objective is matched by those (a board that does not number its content); any other by the
 * numbers the topic cites.
 */
export function teaches(point: SpecPoint, topic: { id: string; unitId: string; specPoints: readonly string[] }): boolean {
  if (point.units || point.topics || point.cites) {
    const cited = point.cites ? new RegExp(`\\b${point.cites}\\b`) : undefined
    return Boolean(point.units?.includes(topic.unitId) || point.topics?.includes(topic.id) || (cited && topic.specPoints.some((p) => cited.test(p))))
  }
  return covers(topic.specPoints, point.code)
}

export function specPoints(subjectId: string): SpecSection[] {
  return SPEC_POINTS[subjectId] ?? []
}

/**
 * The numbered sub-section a point sits in, for the headings inside a unit's card in the
 * specification's order: Physics and Chemistry's three-part numbers ("4.4.1 Reactivity of
 * metals"), and Business's topics ("1.4 Making the business effective") inside its themes.
 * Other subjects number straight from unit to point, so they have none.
 */
export function subsection(subjectId: string, code: string): { code: string; name: string } | undefined {
  const names = SUBSECTION_NAMES[subjectId]
    ?? (subjectId === 'business' ? Object.fromEntries(BUSINESS_POINTS.map((s) => [s.id, s.name.replace(/^\S+ /, '')])) : undefined)
  if (!names) return undefined
  const hit = Object.keys(names).filter((k) => covers([k], code)).sort((a, b) => b.length - a.length)[0]
  return hit ? { code: hit, name: names[hit]! } : undefined
}
