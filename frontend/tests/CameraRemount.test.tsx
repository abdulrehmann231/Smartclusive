// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { CameraView } from '../src/components/CameraView'

vi.mock('../src/store/i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }))
afterEach(cleanup)

it('does not act on a capture requested before it was mounted', () => {
  const onCapture = vi.fn()
  const onCaptureError = vi.fn()
  const { rerender } = render(<CameraView signing active={false} captureSignal={3} onCapture={onCapture} onCaptureError={onCaptureError} />)
  expect(onCapture).not.toHaveBeenCalled()
  expect(onCaptureError).not.toHaveBeenCalled()
  rerender(<CameraView signing active={false} captureSignal={4} onCapture={onCapture} onCaptureError={onCaptureError} />)
  expect(onCaptureError).toHaveBeenCalledTimes(1)
})
