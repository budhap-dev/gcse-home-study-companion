/**
 * One content point of a board's specification, in the board's words.
 *
 * A numbered point ("4.1.1.1", "N3", "1.4.2") is matched to topics by the numbers they cite.
 * Boards that do not number their content down to points (AQA English, Edexcel French and
 * Music) name it instead, and their topics carry descriptions, not numbers, so such a point
 * says which topics teach it: whole units, single topics, or the assessment objective a
 * topic cites ("AO2"). Any one of them is enough.
 */
export interface SpecPoint {
  /** The board's number ("3.1.1", "AO2"), or an id of our own when `unnumbered`. */
  code: string
  text: string
  /** The board gives this point no number: `code` is only an id, and is not shown. */
  unnumbered?: true
  /** Every topic in these units teaches the point. */
  units?: string[]
  /** These topics teach the point. */
  topics?: string[]
  /** Topics whose spec description cites this code as a whole word ("AO2", not "AO20") teach it. */
  cites?: string
}

/** A run of points under one heading of the specification ("Number", "4.1 Atomic structure"). */
export interface SpecSection {
  id: string
  name: string
  points: SpecPoint[]
}
