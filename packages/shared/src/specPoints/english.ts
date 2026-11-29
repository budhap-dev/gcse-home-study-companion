/**
 * AQA GCSE English Language 8700 (version 1.5, October 2021) and English Literature 8702
 * (version 1.3, September 2022), for the specification checklist. Extracted from the PDFs on
 * 29 November 2026.
 *
 * AQA numbers English only to the level of a content heading (8700 3.1.1 to 3.1.3, 8702 3.1.1
 * to 3.3), and sets out what is marked as assessment objectives, so each list is those
 * headings and then the objectives, in the board's words. The topics describe themselves in
 * words ("Paper 1 Section A: Shakespeare, Macbeth", "AO2: structure as a method"), so each
 * point names the units that teach it, or the objective topics cite.
 */
import type { SpecSection } from './types.ts'

export const ENGLISH_LANGUAGE_POINTS: SpecSection[] = [
  { id: '3.1', name: '3.1 Scope of study', points: [
    { code: '3.1.1', text: 'Critical reading and comprehension: critical reading and comprehension; summary and synthesis; evaluation of a writer’s choice of vocabulary, form, grammatical and structural features; comparing texts.', units: ['reading-fiction', 'reading-non-fiction'] },
    { code: '3.1.2', text: 'Writing: producing clear and coherent text; writing for impact.', units: ['creative-writing', 'writing-viewpoints'] },
    { code: '3.1.3', text: 'Spoken language: presenting information and ideas; responding to spoken language; spoken Standard English.', units: ['spoken-language'] },
  ] },
  { id: 'aos', name: 'Assessment objectives', points: [
    { code: 'AO1', text: 'Identify and interpret explicit and implicit information and ideas; select and synthesise evidence from different texts.', cites: 'AO1' },
    { code: 'AO2', text: 'Explain, comment on and analyse how writers use language and structure to achieve effects and influence readers, using relevant subject terminology to support their views.', cites: 'AO2' },
    { code: 'AO3', text: 'Compare writers’ ideas and perspectives, as well as how these are conveyed, across two or more texts.', cites: 'AO3' },
    { code: 'AO4', text: 'Evaluate texts critically and support this with appropriate textual references.', cites: 'AO4' },
    { code: 'AO5', text: 'Communicate clearly, effectively and imaginatively, selecting and adapting tone, style and register for different forms, purposes and audiences. Organise information and ideas, using structural and grammatical features to support coherence and cohesion of texts.', cites: 'AO5' },
    { code: 'AO6', text: 'Candidates must use a range of vocabulary and sentence structures for clarity, purpose and effect, with accurate spelling and punctuation. (This requirement must constitute 20% of the marks for each specification as a whole.)', cites: 'AO6' },
    // The endorsement topic cites "AO7 to AO9", a range a whole-word match cannot read.
    { code: 'AO7', text: 'Demonstrate presentation skills in a formal setting.', topics: ['spoken-language-endorsement'] },
    { code: 'AO8', text: 'Listen and respond appropriately to spoken language, including to questions and feedback on presentations.', topics: ['spoken-language-endorsement'] },
    { code: 'AO9', text: 'Use spoken Standard English effectively in speeches and presentations.', topics: ['spoken-language-endorsement'] },
  ] },
]

export const ENGLISH_LITERATURE_POINTS: SpecSection[] = [
  { id: '3.1', name: '3.1 Shakespeare and the 19th-century novel', points: [
    { code: '3.1.1', text: 'Shakespeare: students will study one play from the list of six set texts, and should study the whole text: Macbeth, Romeo and Juliet, The Tempest, The Merchant of Venice, Much Ado About Nothing or Julius Caesar.', units: ['macbeth'] },
    // The extract-question method sits in the Macbeth unit, and is the same for the novel's question.
    { code: '3.1.2', text: 'The 19th-century novel: students will study one novel from the list of seven set texts, and should study the whole text: The Strange Case of Dr Jekyll and Mr Hyde, A Christmas Carol, Great Expectations, Jane Eyre, Frankenstein, Pride and Prejudice or The Sign of Four.', units: ['jekyll-and-hyde'], topics: ['answering-an-extract-question'] },
  ] },
  { id: '3.2', name: '3.2 Modern texts and poetry', points: [
    { code: '3.2.1', text: 'Modern texts: students will study one from a choice of 12 set texts, which include post-1914 prose fiction and drama, and should study the whole text.', units: ['an-inspector-calls'] },
    { code: '3.2.2', text: 'Poetry: students will study one cluster of poems from the AQA poetry anthology, Poems Past and Present (Love and Relationships, Power and Conflict, or Worlds and Lives), all 15 poems in it, and be prepared to write about any of them in the examination.', units: ['power-and-conflict'] },
    { code: '3.2.3', text: 'Unseen poetry: students should experience a wide range of poetry in order to develop their ability to closely analyse unseen poems, and be able to analyse and compare key features such as their content, theme, structure and use of language.', units: ['unseen-poetry'] },
  ] },
  { id: '3.3', name: '3.3 Skills', points: [
    { code: '3.3', text: 'Reading comprehension and reading critically: literal and inferential comprehension; critical reading; evaluation of a writer’s choice of vocabulary, grammatical and structural features; comparing texts. Writing: producing clear and coherent text; accurate Standard English.', topics: [] },
  ] },
  { id: 'aos', name: 'Assessment objectives', points: [
    { code: 'AO1', text: 'Read, understand and respond to texts: maintain a critical style and develop an informed personal response; use textual references, including quotations, to support and illustrate interpretations.', cites: 'AO1' },
    { code: 'AO2', text: 'Analyse the language, form and structure used by a writer to create meanings and effects, using relevant subject terminology where appropriate.', cites: 'AO2' },
    { code: 'AO3', text: 'Show understanding of the relationships between texts and the contexts in which they were written.', cites: 'AO3' },
    { code: 'AO4', text: 'Use a range of vocabulary and sentence structures for clarity, purpose and effect, with accurate spelling and punctuation.', cites: 'AO4' },
  ] },
]
