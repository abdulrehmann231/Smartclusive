// Shared contract types — mirror the API contract in frontend.md.
// Single source of truth so mock + real implementations stay in sync.

export interface Student {
  id: string
  name: string
  email: string
}

export interface AuthResult {
  token: string
  student: Student
}

export interface Letter {
  letter: string
  image: string
}

export interface Fingerspelling {
  word: string
  letters: Letter[]
}

export interface DeckWord {
  id: string
  indonesian: string
  english: string
  image: string
  mastery: number // 0..5 (0 = unmastered)
  learnedAt: string
  signs?: { lang: 'bisindo' | 'asl'; mastery: number; learnedAt: string | null }[]
}

export interface CardOption {
  id: string
  english: string
  image: string
  emoji?: string // picture shown on the option before guessing
}

export interface Card {
  cardId: string
  wordId?: string // identifies the word: several words can share an Indonesian meaning
  category?: string
  indonesian: string
  options: CardOption[] // exactly 4
}

export interface CardRequest {
  category?: string // a category id, or 'all'
  word?: string // learn this English word
}

export interface GuessResult {
  correct: boolean
  revealedImage: string
  correctOptionId?: string
  fingerspelling?: Fingerspelling
}

export interface DetectResult {
  detected: boolean
  box?: { x: number; y: number; w: number; h: number } | null
  guesses?: { english: string; indonesian: string; score: number }[] // classroom words, best first
  english?: string
  indonesian?: string
  source?: 'dictionary' | 'translated'
  fingerspelling?: Fingerspelling
  alreadyInDeck?: boolean // contract addition (flagged gap): duplicate signal
}

export type QuizMode = 'sign_word' | 'sign_letter' | 'sign_number'
export type SignKind = 'word' | 'letter' | 'number'

export interface QuizItem {
  id: string
  kind: SignKind
  prompt: string
}

export interface QuizStart {
  quizId: string
  items: QuizItem[]
}

export interface QuizResult {
  correct: number
  incorrect: number
  total: number
}

export interface Video {
  id: string
  title: string
  type: 'letters' | 'numbers' | 'words'
  /** Sign language the lesson teaches. Older backends leave it out. */
  lang?: 'bisindo' | 'asl'
  url: string
  captionsUrl: string
  completed: boolean
}

export interface ApiError {
  error: string
  needed?: number
}
