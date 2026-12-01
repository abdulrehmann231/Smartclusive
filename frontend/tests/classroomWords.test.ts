import { expect, it } from 'vitest'
import { CLASSROOM_WORDS, chosenWord, searchWords, tidyDetection } from '../src/services/classroomWords'

it('hides people and cleans brackets', () => {
  expect(tidyDetection({ detected: true, english: 'person', indonesian: '(Orang)' })).toEqual({ detected: false })
  expect(tidyDetection({ detected: true, english: 'bottle', indonesian: '(Botol).' }).indonesian).toBe('Botol')
  expect(tidyDetection({ detected: true, english: 'cup', indonesian: '()' }).indonesian).toBe('cup')
})

it('spells every chosen word with unique A-Z entries', () => {
  expect(new Set(CLASSROOM_WORDS.map(w => w.english)).size).toBe(CLASSROOM_WORDS.length)
  for (const w of CLASSROOM_WORDS) expect(chosenWord(w.english).fingerspelling?.word).toMatch(/^[A-Z]+$/)
})

it('searches both languages', () => {
  expect(searchWords(' PUL').map(w => w.english)).toEqual(['pen'])
  expect(searchWords('ruler').map(w => w.indonesian)).toEqual(['penggaris'])
  expect(searchWords('')).toHaveLength(CLASSROOM_WORDS.length)
  expect(searchWords('xyz')).toEqual([])
})
