// @vitest-environment jsdom
import { beforeEach, expect, it } from 'vitest'
import { langsOf, learnedLangs, masteryIn, recordLearned, wordLangs, wordsIn } from '../src/services/learnedLang'

beforeEach(() => localStorage.clear())
const word = (english: string) => ({ id: english, english, indonesian: english, image: '', mastery: 0, learnedAt: '' })

it('keeps the two sign languages and students apart', () => {
  expect(recordLearned('s1', 'Cat', 'bisindo')).toBe(true)
  expect(recordLearned('s1', 'cat', 'bisindo')).toBe(false)
  expect(recordLearned('s1', 'cat', 'asl')).toBe(true)
  recordLearned('s1', 'dog', 'asl')
  const learned = learnedLangs('s1')
  const words = [word('cat'), word('dog'), word('book')]
  expect(wordsIn(words, learned, 'bisindo').map(w => w.english)).toEqual(['cat'])
  expect(wordsIn(words, learned, 'asl').map(w => w.english)).toEqual(['cat', 'dog'])
  expect(wordsIn(words, learned, 'all')).toHaveLength(3)
  expect(langsOf(learnedLangs('s2'), 'cat')).toEqual([])
})

it('survives damaged storage', () => {
  localStorage.setItem('sc.learned.s1', '{oops')
  expect(learnedLangs('s1')).toEqual({})
  localStorage.setItem('sc.learned.s1', '{"cat":5}')
  expect(langsOf(learnedLangs('s1'), 'cat')).toEqual([])
  expect(recordLearned('s1', 'cat', 'asl')).toBe(true)
})

it('merges server languages with this device and prefers per-language mastery', () => {
  const cat = { ...word('cat'), mastery: 4, signs: [{ lang: 'asl' as const, mastery: 2, learnedAt: null }] }
  recordLearned('s1', 'cat', 'bisindo')
  expect(wordLangs(cat, learnedLangs('s1'))).toEqual(['bisindo', 'asl'])
  expect(masteryIn(cat, 'asl')).toBe(2)
  expect(masteryIn(cat, 'bisindo')).toBe(4)
})
