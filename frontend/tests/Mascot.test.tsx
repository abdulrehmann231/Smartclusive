// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { Mascot } from '../src/components/Mascot'

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
const SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15'

function browser({ ua = CHROME, vp9 = true, reduced = false } = {}) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua)
  vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue(vp9 ? 'probably' : '')
  window.matchMedia = vi.fn().mockReturnValue({ matches: reduced, addEventListener: vi.fn(), removeEventListener: vi.fn() })
}

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers() })

describe('Mascot', () => {
  it('plays the transparent WebM with the matching poster', () => {
    browser()
    const { container } = render(<Mascot animation="celebrate" size={200} />)
    const video = container.querySelector('video')!
    expect(video.getAttribute('src')).toBe('/maskot/signy-lompat-transparan.webm')
    expect(video.getAttribute('poster')).toBe('/maskot/signy-lompat.png')
    expect(video.muted).toBe(true)
    expect(container.firstElementChild!.getAttribute('aria-hidden')).toBe('true')
    expect((container.firstElementChild as HTMLElement).style.height).toBe('200px')
  })

  it('shows the still picture on Safari', () => {
    browser({ ua: SAFARI })
    const { container } = render(<Mascot animation="wave" />)
    expect(container.querySelector('video')).toBeNull()
    const img = container.querySelector('img')!
    expect(img.getAttribute('src')).toBe('/maskot/signy-melambai.png')
    expect(img.getAttribute('alt')).toBe('')
  })

  it('shows the still picture without VP9 support', () => {
    browser({ vp9: false })
    const { container } = render(<Mascot animation="sign" />)
    expect(container.querySelector('img')!.getAttribute('src')).toBe('/maskot/signy-isyarat.png')
  })

  it('respects prefers-reduced-motion', () => {
    browser({ reduced: true })
    const { container } = render(<Mascot animation="wave" />)
    expect(container.querySelector('video')).toBeNull()
  })

  it('falls back to the plain mascot when an expression picture is missing', () => {
    browser()
    const { container } = render(<Mascot still="bingung" />)
    const img = container.querySelector('img')!
    expect(img.getAttribute('src')).toBe('/maskot/ekspresi/5-bingung.png')
    fireEvent.error(img)
    expect(container.querySelector('img')!.getAttribute('src')).toBe('/maskot/signy.png')
  })

  it('still reports the end of a one-time animation shown as a picture', () => {
    vi.useFakeTimers()
    browser({ reduced: true })
    const ended = vi.fn()
    render(<Mascot animation="celebrate" loop={false} onEnded={ended} />)
    act(() => { vi.advanceTimersByTime(2000) })
    expect(ended).toHaveBeenCalledTimes(1)
  })
})
