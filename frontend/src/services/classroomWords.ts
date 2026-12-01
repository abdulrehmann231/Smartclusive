import type { DetectResult, Fingerspelling } from '../api/types'

/** Objects a learner can choose when the detector is wrong. Translations are fixed here. */
export const CLASSROOM_WORDS: { english: string; indonesian: string; emoji: string }[] = [
  { english: 'pen', indonesian: 'pulpen', emoji: '🖊️' },
  { english: 'pencil', indonesian: 'pensil', emoji: '✏️' },
  { english: 'eraser', indonesian: 'penghapus', emoji: '' },
  { english: 'ruler', indonesian: 'penggaris', emoji: '📏' },
  { english: 'book', indonesian: 'buku', emoji: '📘' },
  { english: 'paper', indonesian: 'kertas', emoji: '📄' },
  { english: 'scissors', indonesian: 'gunting', emoji: '✂️' },
  { english: 'bag', indonesian: 'tas', emoji: '🎒' },
  { english: 'desk', indonesian: 'meja', emoji: '' },
  { english: 'chair', indonesian: 'kursi', emoji: '🪑' },
  { english: 'door', indonesian: 'pintu', emoji: '🚪' },
  { english: 'window', indonesian: 'jendela', emoji: '🪟' },
  { english: 'clock', indonesian: 'jam', emoji: '⏰' },
  { english: 'lamp', indonesian: 'lampu', emoji: '💡' },
  { english: 'bottle', indonesian: 'botol', emoji: '' },
  { english: 'cup', indonesian: 'cangkir', emoji: '☕' },
  { english: 'plate', indonesian: 'piring', emoji: '🍽️' },
  { english: 'spoon', indonesian: 'sendok', emoji: '🥄' },
  { english: 'phone', indonesian: 'ponsel', emoji: '📱' },
  { english: 'laptop', indonesian: 'laptop', emoji: '💻' },
  { english: 'hat', indonesian: 'topi', emoji: '🧢' },
  { english: 'shoe', indonesian: 'sepatu', emoji: '👟' },
  { english: 'key', indonesian: 'kunci', emoji: '🔑' },
  { english: 'ball', indonesian: 'bola', emoji: '⚽' },
  { english: 'flower', indonesian: 'bunga', emoji: '🌸' },
  { english: 'apple', indonesian: 'apel', emoji: '🍎' },
]

const spell = (english: string): Fingerspelling => {
  const word = english.toUpperCase().replace(/[^A-Z]/g, '')
  return { word, letters: [...word].map(letter => ({ letter, image: `/mock/asl/letters/${letter}.svg` })) }
}

export function chosenWord(english: string): DetectResult {
  const word = CLASSROOM_WORDS.find(w => w.english === english)!
  return { detected: true, english: word.english, indonesian: word.indonesian, source: 'dictionary', fingerspelling: spell(word.english) }
}

/** Matches the Indonesian or English word. */
export function searchWords(query: string) {
  const q = query.trim().toLowerCase()
  return CLASSROOM_WORDS.filter(w => w.indonesian.includes(q) || w.english.includes(q))
}

const known = (result: DetectResult) =>
  (result.guesses ?? []).filter(g => CLASSROOM_WORDS.some(w => w.english === g.english))

/** Hides "person" and tidies translations such as "(Orang)". */
export function tidyDetection(result: DetectResult): DetectResult {
  if (!result.detected || result.english?.toLowerCase() === 'person') return { detected: false, guesses: known(result) }
  const indonesian = (result.indonesian ?? '').replace(/[()[\]{}".;:!?]/g, ' ').replace(/\s+/g, ' ').trim()
  return { ...result, indonesian: indonesian || result.english }
}
