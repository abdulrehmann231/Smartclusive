// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import BisindoTest from '../src/pages/BisindoTest'

const classify = vi.hoisted(() => vi.fn())
vi.mock('../src/services/bisindo', () => ({
  letters: ['D', 'T'],
  loadBisindoModel: async () => ({}),
  bisindoFrameContext: () => ({}),
  classifyBisindo: classify,
}))

const stopTrack = vi.fn()
const camera = vi.fn(async () => ({ getTracks: () => [{ stop: stopTrack }] }))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout'] })
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: camera } })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {})
  vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(2)
  vi.spyOn(HTMLMediaElement.prototype, 'currentTime', 'get').mockImplementation(() => performance.now() / 1000)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('commits a stable wrong letter and releases the camera on stop', async () => {
  classify.mockResolvedValue({ letter: 'D', score: 0.95 })
  render(<BisindoTest />)
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Start camera' })) })
  expect(screen.getByText(/Camera ready/)).toBeTruthy()
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Start attempt' })) })
  await act(() => vi.advanceTimersByTimeAsync(200))
  expect(screen.queryByText(/That looks like D/)).toBeNull()
  await act(() => vi.advanceTimersByTimeAsync(200))
  expect(screen.getByText('That looks like D. Try T again.')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Stop', exact: true }))
  expect(stopTrack).toHaveBeenCalledOnce()
})

it('asks for a retry after low-confidence frames and releases the camera on navigation', async () => {
  classify.mockResolvedValue({ letter: null, score: 0.28 })
  const page = render(<BisindoTest />)
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Start camera' })) })
  expect(screen.getByText(/Camera ready/)).toBeTruthy()
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Start attempt' })) })
  await act(() => vi.advanceTimersByTimeAsync(5100))
  expect(screen.getByText(/Try again. Keep your hands/)).toBeTruthy()
  page.unmount()
  expect(stopTrack).toHaveBeenCalledOnce()
})
