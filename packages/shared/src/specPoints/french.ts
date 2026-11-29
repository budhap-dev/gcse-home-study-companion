/**
 * Pearson Edexcel GCSE French 1FR1 (Issue 2, May 2025), for the specification checklist.
 * Extracted from the specification PDF on 29 November 2026: the six thematic contexts and
 * the subjects listed under them (pages 7 and 8), and the headings of Appendix 2, Grammar
 * (pages 154 to 170). The vocabulary of Appendix 1 is learnt across every topic and is not
 * listed here.
 *
 * The board numbers none of this, so every point is unnumbered and names the topics that
 * teach it: a theme by its unit, a subject or a grammar heading by the topics with a step on
 * it. A heading no step teaches says so in NO_TOPIC.
 */
import type { SpecSection } from './types.ts'

const point = (code: string, text: string, topics: string[]) => ({ code, unnumbered: true as const, text, topics })

export const FRENCH_POINTS: SpecSection[] = [
  { id: 'themes', name: 'Thematic contexts', points: [
    { code: 'theme-1', unnumbered: true, text: 'My personal world', units: ['my-personal-world'] },
    { code: 'theme-2', unnumbered: true, text: 'Lifestyle and wellbeing', units: ['lifestyle-and-wellbeing'] },
    { code: 'theme-3', unnumbered: true, text: 'My neighbourhood', units: ['my-neighbourhood'] },
    { code: 'theme-4', unnumbered: true, text: 'Media and technology', units: ['media-and-technology'] },
    { code: 'theme-5', unnumbered: true, text: 'Studying and my future', units: ['studying-and-my-future'] },
    { code: 'theme-6', unnumbered: true, text: 'Travel and tourism', units: ['travel-and-tourism'] },
  ] },
  // "Students could … listen to, read, speak and write about the following subjects. This list
  // of subjects is not exhaustive and is intended to support planning of teaching and learning."
  { id: 'subjects', name: 'Subjects within the themes (the board’s list, not exhaustive)', points: [
    point('family', 'Family', ['identity', 'describing-people']),
    point('friends', 'Friends', ['friends-and-friendship']),
    point('relationships', 'Relationships', ['friends-and-friendship', 'identity', 'positive-role-models']),
    point('equality', 'Equality', []),
    point('physical-wellbeing', 'Physical wellbeing', ['staying-active', 'illness-and-accidents', 'lifestyle-changes']),
    point('mental-wellbeing', 'Mental wellbeing', ['good-mental-health']),
    point('food-and-drink', 'Food and drink', ['meals-and-mealtimes']),
    point('sports', 'Sports', ['staying-active']),
    point('places-in-town', 'Places in town', ['your-town-or-village', 'visiting-a-town-or-city', 'asking-for-and-understanding-directions']),
    point('shopping', 'Shopping', ['shopping-for-clothes']),
    point('transport', 'Transport', ['holidays-and-accommodation', 'taking-action-for-the-environment']),
    point('natural-world', 'The natural world', ['geography-and-climate']),
    point('environmental-issues', 'Environmental issues', ['environmental-problems', 'taking-action-for-the-environment']),
    point('social-media', 'Social media and gaming', ['life-online', 'new-technologies']),
    point('future-opportunities', 'Future opportunities (e.g. work, travel)', ['learning-languages']),
    point('school', 'School', ['subjects-and-school-life', 'school-rules', 'school-life-in-francophone-countries', 'progress-at-school', 'what-school-used-to-be-like-with-the-imperfect']),
    point('music', 'Music', []),
    point('tv-and-film', 'TV and film', ['what-you-watch']),
    point('accommodation', 'Accommodation', ['holidays-and-accommodation', 'booking-and-reviewing-accommodation', 'your-ideal-home']),
    point('tourist-attractions', 'Tourist attractions', ['visiting-a-town-or-city', 'holiday-activities']),
  ] },
  { id: 'grammar-nouns', name: 'Grammar: nouns, pronouns and determiners', points: [
    point('nouns', 'Forming feminine nouns (add -e; no change; -eur ➜ -rice / -euse; -en ➜ -enne) and plural nouns (add -s; add -x to masculine nouns ending in -(e)au, -eu; no change for nouns ending in -s, -x).', []),
    point('infinitive-nouns', 'Infinitives used as nouns, as the equivalent of the -ing form (gerund) in English.', ['opinions-with-nouns-and-infinitives']),
    point('articles', 'Articles: definite, indefinite and partitive articles and their agreement; le/la ➜ l’; where their use or omission differs from English; de after a negative and after expressions of quantity.', ['meals-and-mealtimes', 'environmental-problems', 'your-town-or-village', 'staying-active']),
    point('determiners', 'Other determiners: demonstrative adjectives (ce, cet, cette, ces), possessive adjectives, interrogative adjectives (quel), indefinite adjectives (chaque, plusieurs, autre, tout); Higher: aucun(e).', ['shopping-for-clothes', 'identity', 'forming-and-answering-questions', 'negatives-beyond-ne-pas']),
    point('pronouns', 'Pronouns: subject, direct and indirect object, reflexive and emphatic pronouns, and relative qui; Higher: y and en, relative où and que, personne ne and rien ne.', ['direct-object-pronouns', 'weekend-routine-with-reflexive-verbs', 'your-ideal-home', 'holidays-and-accommodation', 'relative-pronouns-and-time-expressions', 'negatives-beyond-ne-pas']),
  ] },
  { id: 'grammar-verbs', name: 'Grammar: verbs', points: [
    point('negation', 'Negation: ne…pas, ne…jamais, ne…rien, ne…personne; Higher: ne…plus, ne…ni…ni, ne…pas encore, ne…que.', ['negatives-beyond-ne-pas']),
    point('questions', 'Interrogatives: intonation with subject–verb order, est-ce que, and a question word with verb–subject order (quand vient-il ?).', ['forming-and-answering-questions']),
    point('passive', 'Higher: the passive voice, in the present, using par.', ['the-passive-voice']),
    point('impersonal', 'Impersonal verbs: il y a, il y avait, il y aura; il fait; weather expressions; il faut + infinitive; il est for telling the time; Higher: il est + adjective + de, il manque, il vaut mieux, il vaut la peine de.', ['your-town-or-village', 'visiting-a-town-or-city', 'geography-and-climate', 'staying-active', 'taking-action-for-the-environment']),
    point('reflexive', 'Reflexive verbs, all persons, with reflexive and reciprocal meanings, in all the tenses of the tier.', ['weekend-routine-with-reflexive-verbs', 'good-mental-health', 'illness-and-accidents']),
    point('periphrastic', 'Higher: periphrastic time expressions, être en train de and venir de.', ['relative-pronouns-and-time-expressions']),
  ] },
  { id: 'grammar-tenses', name: 'Grammar: tenses', points: [
    point('present', 'Present, including the present with depuis.', ['the-present-tense-regular-and-irregular', 'visiting-a-town-or-city']),
    point('perfect', 'Perfect.', ['last-weekend-with-the-perfect-tense', 'holiday-activities', 'illness-and-accidents', 'combining-present-perfect-and-near-future']),
    point('imperfect', 'Imperfect.', ['what-school-used-to-be-like-with-the-imperfect', 'holidays-in-three-tenses', 'lifestyle-changes', 'combining-present-near-future-and-imperfect']),
    point('near-future', 'Periphrastic future: aller + infinitive.', ['plans-to-go-out-with-the-near-future', 'combining-present-perfect-and-near-future', 'combining-present-near-future-and-imperfect']),
    point('future', 'Inflectional future.', ['the-simple-future', 'holidays-in-three-tenses']),
    point('conditional', 'Conditional.', ['ideal-holiday']),
    point('imperative', 'Imperative.', ['asking-for-and-understanding-directions', 'understanding-adverts']),
    point('present-participle', 'Higher: the present participle after en.', ['learning-languages']),
  ] },
  { id: 'grammar-other', name: 'Grammar: adjectives, adverbs, prepositions and word building', points: [
    point('adjective-agreement', 'Adjectives: agreement in gender and number.', ['what-you-watch', 'shopping-for-clothes', 'identity']),
    point('adjective-position', 'Adjectives: position.', ['position-of-adjectives']),
    point('comparison', 'Regular comparative and superlative adjectival structures.', ['lifestyle-changes', 'festivals-and-traditions', 'describing-people', 'geography-and-climate']),
    point('adverbs', 'Adverbs: position of adverbs of time, manner, frequency and place; comparative and superlative adverbs (le mieux, le pire).', ['lifestyle-changes', 'staying-active']),
    point('prepositions', 'Prepositions: à / de after some verbs and adjectives; en / à with places; au, aux, du, des; de for possession; pour, sans and avant de + infinitive; après avoir + past participle.', ['lifestyle-changes', 'holidays-and-accommodation', 'staying-active', 'holiday-activities', 'relative-pronouns-and-time-expressions']),
    point('morphology', 'Derivational morphology, mainly for the Reading exam: the prefixes in- and im-; the suffixes -ième, -able, -ion and -ation; Higher: -eur and -ateur, and adverbs in -ment, -amment and -emment.', ['working-out-new-words']),
    point('sound-symbol', 'Sound-symbol correspondences: the key differences between French and English sounds and spellings, for the read aloud task in Speaking and the dictation in Listening.', ['exam-skills-listening-reading-writing-speaking-and-translation', 'exam-skills-practice']),
  ] },
]
