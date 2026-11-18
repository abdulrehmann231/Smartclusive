// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Cards } from '../src/pages/Cards'
import { Dashboard } from '../src/pages/Dashboard'
import { Landing } from '../src/pages/Landing'
import { Capture } from '../src/pages/Capture'
import { Deck } from '../src/pages/Deck'
import { Quiz } from '../src/pages/Quiz'
import { Videos } from '../src/pages/Videos'

vi.mock('../src/store/i18n', () => ({
  useI18n: () => ({ lang: 'id', setLang: () => {}, t: (key: string) => key }),
}))
vi.mock('../src/store/auth', () => ({
  useAuth: () => ({ student: { id: '1', name: 'Ayu', email: 'a@b.c' }, loading: false, logout: vi.fn() }),
  RequireAuth: ({ children }: any) => children,
  AuthProvider: ({ children }: any) => children,
}))
vi.mock('../src/services/signService', () => ({
  signService: {
    start: vi.fn(async () => ({
      state: () => ({ matched: [], expected: 'D', complete: false, target: 'dog' }),
      sendFrame: vi.fn(async () => ({ matched: ['D'], expected: 'O', complete: false, target: 'dog' })),
      stop: vi.fn(),
    })),
  },
}))

const card = {
  cardId: 'c1',
  indonesian: 'anjing',
  options: [
    { id: 'o1', english: 'dog', image: 'img/dog.png' },
    { id: 'o2', english: 'cat', image: 'img/cat.png' },
    { id: 'o3', english: 'bird', image: 'img/bird.png' },
    { id: 'o4', english: 'fish', image: 'img/fish.png' },
  ],
}
const fs = { word: 'dog', letters: [
  { letter: 'D', image: 'img/d.svg' },
  { letter: 'O', image: 'img/o.svg' },
  { letter: 'G', image: 'img/g.svg' },
] }

vi.mock('../src/api/client', () => ({
  api: {
    nextCard: vi.fn(async () => card),
    guess: vi.fn(async () => ({ correct: true, revealedImage: 'img/dog.png', fingerspelling: fs })),
    addToDeck: vi.fn(async () => ({ duplicate: false })),
    getDeck: vi.fn(async () => ({ words: [{ id: 'w1', indonesian: 'anjing', english: 'dog', image: 'img/dog.png', mastery: 5, learnedAt: '' }] })),
    detect: vi.fn(async () => ({ detected: true, box: { x: .1, y: .1, w: .5, h: .5 }, english: 'dog', indonesian: 'anjing', source: 'dictionary', fingerspelling: fs })),
    quizStart: vi.fn(async () => ({ quizId: 'q1', items: [{ id: 'i1', kind: 'word', prompt: 'dog' }] })),
    getVideos: vi.fn(async () => ({ videos: [{ id: 'v1', title: 'Huruf A-Z', type: 'letters', url: 'v.mp4', captionsUrl: 'c.vtt', completed: true }] })),
  },
}))

afterEach(() => { cleanup(); vi.clearAllMocks() })
const wrap = (el: React.ReactNode) => render(<MemoryRouter>{el}</MemoryRouter>)

it('cards workspace renders split panels, stepper and options', async () => {
  wrap(<Cards />)
  await act(async () => { await Promise.resolve() })
  expect(document.querySelector('.split--fit')).toBeTruthy()
  expect(document.querySelectorAll('.stepper__item').length).toBe(3)
  expect(screen.getByText('cards.stageTitle')).toBeTruthy()
  expect(screen.getByText('anjing')).toBeTruthy()
  fireEvent.click(screen.getByText('dog'))
  await act(async () => { await new Promise((r) => setTimeout(r, 1000)) })
  expect(screen.getByText('cards.correct')).toBeTruthy()
  expect(document.querySelector('.fs-ref')).toBeTruthy()
  expect(document.querySelectorAll('.fs-letter--active').length).toBe(1)
  expect(screen.getByText('sp.startBtn')).toBeTruthy()
})

it('dashboard renders sticky sidebar widgets and path module cards', async () => {
  wrap(<Dashboard />)
  await act(async () => { await Promise.resolve() })
  expect(document.querySelector('.dash-side')).toBeTruthy()
  expect(document.querySelector('.xpbar__fill')).toBeTruthy()
  expect(document.querySelectorAll('.node').length).toBe(5)
  expect(screen.getAllByText('common.start').length).toBeGreaterThan(0)
  expect(screen.getByText(/dash\.done/)).toBeTruthy()
})

it('landing, capture, quiz, videos and deck render tactile split layouts', async () => {
  wrap(<Landing />)
  expect(document.querySelector('.landing__stage .mascot--pop')).toBeTruthy()
  cleanup()
  wrap(<Capture />)
  expect(document.querySelector('.split__side')).toBeTruthy()
  expect(document.querySelector('.split__main')).toBeTruthy()
  cleanup()
  wrap(<Quiz />)
  await act(async () => { await Promise.resolve() })
  expect(screen.getByText('quiz.mode.word.title')).toBeTruthy()
  cleanup()
  wrap(<Videos />)
  await act(async () => { await Promise.resolve() })
  expect(document.querySelector('.split__side')).toBeTruthy()
  expect(screen.getByText(/vid\.watchedCount/)).toBeTruthy()
  cleanup()
  wrap(<Deck />)
  await act(async () => { await Promise.resolve() })
  expect(screen.getByText('deck.masteryLegend')).toBeTruthy()
  expect(screen.getByText('anjing')).toBeTruthy()
})
