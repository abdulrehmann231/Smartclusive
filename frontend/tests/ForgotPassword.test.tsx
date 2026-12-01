// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const requestPasswordReset = vi.fn()
const resetPassword = vi.fn()
const navigate = vi.fn()

vi.mock('../src/store/auth', () => ({ useAuth: () => ({ requestPasswordReset, resetPassword }) }))
vi.mock('../src/store/i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }))
vi.mock('react-router-dom', async (orig) => ({ ...(await orig<any>()), useNavigate: () => navigate }))

import { ForgotPassword } from '../src/pages/Auth'

afterEach(() => { cleanup(); vi.clearAllMocks() })

async function flush() {
  await act(async () => { await new Promise((r) => setTimeout(r, 0)) })
}

function show() {
  render(<MemoryRouter><ForgotPassword /></MemoryRouter>)
}

it('asks for an emailed code before setting a new password', async () => {
  requestPasswordReset.mockResolvedValue(undefined)
  resetPassword.mockResolvedValue(undefined)
  show()
  expect(screen.queryByLabelText('auth.newPassword')).toBeNull()

  fireEvent.change(screen.getByLabelText('auth.email'), { target: { value: 'kid@example.com' } })
  fireEvent.click(screen.getByText('auth.forgot.sendBtn'))
  await flush()
  expect(requestPasswordReset).toHaveBeenCalledWith('kid@example.com')
  expect(screen.getByText('auth.forgot.sent')).toBeTruthy()

  fireEvent.change(screen.getByLabelText('auth.forgot.code'), { target: { value: '12a3456' } })
  fireEvent.change(screen.getByLabelText('auth.newPassword'), { target: { value: 'newpass' } })
  fireEvent.change(screen.getByLabelText('auth.confirmPassword'), { target: { value: 'newpass' } })
  fireEvent.click(screen.getByText('auth.forgot.btn'))
  await flush()
  expect(resetPassword).toHaveBeenCalledWith('kid@example.com', '123456', 'newpass')
  expect(navigate).toHaveBeenCalledWith('/', { replace: true })
})

it('explains a wrong code and a missing email setup', async () => {
  requestPasswordReset.mockRejectedValueOnce({ status: 503, error: 'email_unavailable' })
  show()
  fireEvent.change(screen.getByLabelText('auth.email'), { target: { value: 'kid@example.com' } })
  fireEvent.click(screen.getByText('auth.forgot.sendBtn'))
  await flush()
  expect(screen.getByText('auth.errEmailUnavailable')).toBeTruthy()

  requestPasswordReset.mockResolvedValue(undefined)
  resetPassword.mockRejectedValue({ status: 400, error: 'invalid_code' })
  fireEvent.click(screen.getByText('auth.forgot.sendBtn'))
  await flush()
  fireEvent.change(screen.getByLabelText('auth.forgot.code'), { target: { value: '000000' } })
  fireEvent.change(screen.getByLabelText('auth.newPassword'), { target: { value: 'newpass' } })
  fireEvent.change(screen.getByLabelText('auth.confirmPassword'), { target: { value: 'newpass' } })
  fireEvent.click(screen.getByText('auth.forgot.btn'))
  await flush()
  expect(screen.getByText('auth.errCodeInvalid')).toBeTruthy()
  expect(navigate).not.toHaveBeenCalled()
})
