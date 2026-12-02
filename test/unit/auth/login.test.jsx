import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import Login from '../../../src/pages/auth/Login'

const { sendOTP, success, error } = vi.hoisted(() => ({
  sendOTP: vi.fn(), success: vi.fn(), error: vi.fn(),
}))
vi.mock('../../../src/api/auth.api', () => ({ sendOTP }))
vi.mock('react-hot-toast', () => ({ default: { success, error } }))

beforeEach(() => {
  sendOTP.mockReset()
  success.mockReset()
  error.mockReset()
})

function renderLogin() {
  render(<MemoryRouter initialEntries={['/login']}><Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/verify-otp" element={<div>OTP page</div>} />
  </Routes></MemoryRouter>)
  return screen.getByPlaceholderText('98765 43210')
}

it.each(['', '1234567890', '987654321', '987654321a'])('rejects invalid phone %s', (value) => {
  const input = renderLogin()
  fireEvent.change(input, { target: { value } })
  fireEvent.click(screen.getByRole('button', { name: /login with phone number/i }))
  expect(sendOTP).not.toHaveBeenCalled()
  expect(error).toHaveBeenCalledWith('Enter a valid mobile number', expect.any(Object))
})

it('sanitizes pasted phone input and navigates only after OTP request succeeds', async () => {
  sendOTP.mockResolvedValue({ data: {} })
  const input = renderLogin()
  fireEvent.paste(input, { clipboardData: { getData: () => '+91 98765 43210' } })
  expect(input).toHaveValue('9876543210')
  fireEvent.click(screen.getByRole('button', { name: /login with phone number/i }))
  await waitFor(() => expect(screen.getByText('OTP page')).toBeInTheDocument())
  expect(sendOTP).toHaveBeenCalledOnce()
  expect(sendOTP).toHaveBeenCalledWith('9876543210')
  expect(success).toHaveBeenCalled()
})

it('keeps the login form visible and shows the API error on request failure', async () => {
  sendOTP.mockRejectedValue({ response: { data: { error: { message: 'Rate limited' } } } })
  const input = renderLogin()
  fireEvent.change(input, { target: { value: '9876543210' } })
  fireEvent.click(screen.getByRole('button', { name: /login with phone number/i }))
  await waitFor(() => expect(error).toHaveBeenCalledWith('Rate limited', expect.any(Object)))
  expect(screen.getByRole('button', { name: /login with phone number/i })).toBeInTheDocument()
})

it('uses a fallback error when the request has no server message', async () => {
  sendOTP.mockRejectedValue(new Error('offline'))
  fireEvent.change(renderLogin(), { target: { value: '9876543210' } })
  fireEvent.click(screen.getByRole('button', { name: /login with phone number/i }))
  await waitFor(() => expect(error).toHaveBeenCalledWith('Failed to send OTP. Try again.', expect.any(Object)))
})

it('does not send duplicate OTP requests while the first request is pending', async () => {
  let finishRequest
  sendOTP.mockImplementation(() => new Promise(resolve => { finishRequest = resolve }))
  fireEvent.change(renderLogin(), { target: { value: '9876543210' } })
  const submit = screen.getByRole('button', { name: /login with phone number/i })
  fireEvent.click(submit)
  expect(submit).toBeDisabled()
  fireEvent.click(submit)
  expect(sendOTP).toHaveBeenCalledOnce()
  finishRequest({ data: {} })
  await waitFor(() => expect(screen.getByText('OTP page')).toBeInTheDocument())
})
