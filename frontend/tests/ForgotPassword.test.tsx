// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const requestPasswordReset = vi.fn()
const verifyResetCode = vi.fn()
const resetPassword = vi.fn()
const navigate = vi.fn()

vi.mock('../src/store/auth', () => ({
  useAuth: () => ({ requestPasswordReset, verifyResetCode, resetPassword }),
}))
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

async function sendCodeTo(email: string) {
  fireEvent.change(screen.getByLabelText('auth.email'), { target: { value: email } })
  fireEvent.click(screen.getByText('auth.forgot.sendBtn'))
  await flush()
}

async function enterCode(code: string) {
  fireEvent.change(screen.getByLabelText('auth.forgot.code'), { target: { value: code } })
  fireEvent.click(screen.getByText('auth.forgot.checkBtn'))
  await flush()
}

async function choosePassword(password: string) {
  fireEvent.change(screen.getByLabelText('auth.newPassword'), { target: { value: password } })
  fireEvent.change(screen.getByLabelText('auth.confirmPassword'), { target: { value: password } })
  fireEvent.click(screen.getByText('auth.forgot.btn'))
  await flush()
}

it('asks for the new password only after the code is accepted', async () => {
  requestPasswordReset.mockResolvedValue(undefined)
  verifyResetCode.mockResolvedValue(undefined)
  resetPassword.mockResolvedValue(undefined)
  show()

  await sendCodeTo('kid@example.com')
  expect(requestPasswordReset).toHaveBeenCalledWith('kid@example.com')
  expect(screen.getByText('auth.forgot.sent')).toBeTruthy()
  expect(screen.queryByLabelText('auth.newPassword')).toBeNull()

  await enterCode('12a3456')
  expect(verifyResetCode).toHaveBeenCalledWith('kid@example.com', '123456')
  expect(screen.queryByLabelText('auth.forgot.code')).toBeNull()
  expect(screen.getByText('auth.forgot.codeOk')).toBeTruthy()

  await choosePassword('newpass')
  expect(resetPassword).toHaveBeenCalledWith('kid@example.com', '123456', 'newpass')
  expect(navigate).toHaveBeenCalledWith('/', { replace: true })
})

it('stays on the code step when the code is wrong', async () => {
  requestPasswordReset.mockResolvedValue(undefined)
  verifyResetCode.mockRejectedValue({ status: 400, error: 'invalid_code' })
  show()
  await sendCodeTo('kid@example.com')
  await enterCode('000000')
  expect(screen.getByText('auth.errCodeInvalid')).toBeTruthy()
  expect(screen.queryByLabelText('auth.newPassword')).toBeNull()
  expect(resetPassword).not.toHaveBeenCalled()
})

it('goes back to the code step if the code expires while typing the password', async () => {
  requestPasswordReset.mockResolvedValue(undefined)
  verifyResetCode.mockResolvedValue(undefined)
  resetPassword.mockRejectedValue({ status: 400, error: 'invalid_code' })
  show()
  await sendCodeTo('kid@example.com')
  await enterCode('123456')
  await choosePassword('newpass')
  expect(screen.getByLabelText('auth.forgot.code')).toBeTruthy()
  expect(screen.getByText('auth.errCodeInvalid')).toBeTruthy()
  expect(navigate).not.toHaveBeenCalled()
})

it('explains when email sending is not set up', async () => {
  requestPasswordReset.mockRejectedValue({ status: 503, error: 'email_unavailable' })
  show()
  await sendCodeTo('kid@example.com')
  expect(screen.getByText('auth.errEmailUnavailable')).toBeTruthy()
  expect(screen.queryByLabelText('auth.forgot.code')).toBeNull()
})
