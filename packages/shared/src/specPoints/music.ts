/**
 * Pearson Edexcel GCSE Music 1MU0 (Issue 4, December 2021), Component 3: Appraising, for the
 * specification checklist. Extracted from the specification PDF on 29 November 2026 (pages
 * 43 to 49). Components 1 and 2, performing and composing, are coursework the school marks,
 * and the app does not teach them.
 *
 * The board numbers only its four areas of study. The content it lists inside Component 3,
 * the knowledge and understanding and the musical elements, contexts and language, and the
 * eight set works carry no numbers, so those points are unnumbered and name their topics.
 */
import type { SpecSection } from './types.ts'

export const MUSIC_POINTS: SpecSection[] = [
  { id: 'content', name: 'Content', points: [
    { code: 'knowledge', unnumbered: true, text: 'Knowledge and understanding: form and structure of the music; appropriate musical vocabulary for each work; stylistic features of the music; conventions used in different times and places; how music relates to the context in which it was created; how to express and justify their opinions and preferences. In relation to music they have studied and to unfamiliar music.', topics: ['analysing-a-set-work', 'analysing-unfamiliar-music', 'short-analysis-essays'] },
    { code: 'elements', unnumbered: true, text: 'Musical elements: organisation of pitch, including simple chord progressions and basic melodic devices; tonality; structure; sonority; texture; tempo, metre and rhythm; dynamics.', topics: ['analysing-a-set-work', 'analysing-unfamiliar-music'] },
    { code: 'contexts', unnumbered: true, text: 'Musical contexts: the effect of purpose and intention, and of audience, time and place, on how music is created, developed and performed in different historical, social and cultural contexts.', topics: ['analysing-a-set-work', 'classical-history', 'history-of-instrumental-music'] },
    { code: 'language', unnumbered: true, text: 'Musical language: reading and writing staff notation, treble and bass clef, rhythm in simple time, key signatures to four sharps and four flats; major and minor chords and chord symbols; musical vocabulary and terminology for the areas of study and for scores. Examination questions every year will feature musical dictation.', topics: ['musical-dictation', 'analysing-unfamiliar-music'] },
  ] },
  { id: 'aos1', name: 'Area of Study 1: Instrumental Music 1700–1820', points: [
    { code: 'AoS1', text: 'The pieces selected as set works provide a good representation of instrumental music from the period 1700–1820.', units: ['instrumental-music-1700-1820'] },
    { code: 'bach', unnumbered: true, text: 'Set work: J S Bach, 3rd Movement from Brandenburg Concerto no. 5 in D major.', topics: ['bach-brandenburg-5'] },
    { code: 'beethoven', unnumbered: true, text: 'Set work: L van Beethoven, 1st Movement from Piano Sonata no. 8 in C minor ‘Pathétique’.', topics: ['beethoven-pathetique'] },
  ] },
  { id: 'aos2', name: 'Area of Study 2: Vocal Music', points: [
    { code: 'AoS2', text: 'Settings of words for solo voice with an accompaniment, from the Baroque to the twentieth century.', units: ['vocal-music'] },
    { code: 'purcell', unnumbered: true, text: 'Set work: H Purcell, Music for a While.', topics: ['purcell-music-for-a-while'] },
    { code: 'queen', unnumbered: true, text: 'Set work: Queen, Killer Queen (from the album ‘Sheer Heart Attack’).', topics: ['killer-queen'] },
  ] },
  { id: 'aos3', name: 'Area of Study 3: Music for Stage and Screen', points: [
    { code: 'AoS3', text: 'Representative works from the musical and film music genres.', units: ['music-for-stage-and-screen'] },
    { code: 'schwartz', unnumbered: true, text: 'Set work: S Schwartz, Defying Gravity (from the album of the cast recording of Wicked).', topics: ['defying-gravity'] },
    { code: 'williams', unnumbered: true, text: 'Set work: J Williams, Main title/rebel blockade runner (from the soundtrack to Star Wars Episode IV: A New Hope).', topics: ['star-wars'] },
  ] },
  { id: 'aos4', name: 'Area of Study 4: Fusions', points: [
    { code: 'AoS4', text: 'How two or more musical cultures are combined to create a fusion.', units: ['fusions'] },
    { code: 'afro-celt', unnumbered: true, text: 'Set work: Afro Celt Sound System, Release (from the album ‘Volume 2: Release’).', topics: ['afro-celt-release'] },
    { code: 'spalding', unnumbered: true, text: 'Set work: Esperanza Spalding, Samba Em Preludio (from the album ‘Esperanza’).', topics: ['samba-em-preludio'] },
  ] },
]
