import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import VerifyOTP from '../../../src/pages/auth/verifyOTP'
import { getAccessToken, getRefreshToken, getTempToken } from '../../../src/utils/token'

const { sendOTP, verifyOTP, success, error, setUser, fetchCart, initAddress } = vi.hoisted(() => ({
  sendOTP: vi.fn(), verifyOTP: vi.fn(), success: vi.fn(), error: vi.fn(), setUser: vi.fn(),
  fetchCart: vi.fn(), initAddress: vi.fn(),
}))
vi.mock('../../../src/api/auth.api', () => ({ sendOTP, verifyOTP }))
vi.mock('react-hot-toast', () => ({ default: { success, error } }))
vi.mock('../../../src/store/authStore', () => ({ default: selector => selector({ setUser }) }))
vi.mock('../../../src/store/cartStore', () => ({ default: selector => selector({ fetchCart }) }))
vi.mock('../../../src/store/addressStrore', () => ({ default: { getState: () => ({ initAddress }) } }))

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  for (const mock of [sendOTP, verifyOTP, success, error, setUser, fetchCart, initAddress]) mock.mockReset()
  fetchCart.mockResolvedValue()
  initAddress.mockResolvedValue()
})
afterEach(() => vi.useRealTimers())

function renderOtp(phone = '9876543210') {
  const entries = phone ? [{ pathname: '/verify-otp', state: { phone } }] : ['/verify-otp']
  const result = render(<MemoryRouter initialEntries={entries}><Routes>
    <Route path="/verify-otp" element={<VerifyOTP />} />
    <Route path="/login" element={<div>Login page</div>} />
    <Route path="/onboarding" element={<div>Onboarding page</div>} />
    <Route path="/" element={<div>Home page</div>} />
  </Routes></MemoryRouter>)
  return result.container.querySelectorAll('input')
}

function enterOtp(inputs, value = '123456') {
  value.split('').forEach((digit, index) => fireEvent.change(inputs[index], { target: { value: digit } }))
}

it('redirects to login when the phone navigation state is absent', async () => {
  renderOtp('')
  await waitFor(() => expect(screen.getByText('Login page')).toBeInTheDocument())
  expect(verifyOTP).not.toHaveBeenCalled()
})

it('does not submit a partial OTP and ignores non-digit input', () => {
  const inputs = renderOtp()
  fireEvent.change(inputs[0], { target: { value: 'a' } })
  expect(inputs[0]).toHaveValue('')
  enterOtp(inputs, '12345')
  expect(screen.getByRole('button', { name: 'Verify OTP' })).toBeDisabled()
  expect(verifyOTP).not.toHaveBeenCalled()
})

it('routes a new user to onboarding and stores only the temporary token', async () => {
  verifyOTP.mockResolvedValue({ data: { data: { isNewUser: true, tempToken: 'temporary' } } })
  const inputs = renderOtp()
  enterOtp(inputs)
  fireEvent.click(screen.getByRole('button', { name: 'Verify OTP' }))
  await waitFor(() => expect(screen.getByText('Onboarding page')).toBeInTheDocument())
  expect(verifyOTP).toHaveBeenCalledWith('9876543210', '123456')
  expect(getTempToken()).toBe('temporary')
  expect(getAccessToken()).toBeNull()
  expect(fetchCart).not.toHaveBeenCalled()
})

it('logs in an existing user, loads cart and address, then navigates home', async () => {
  const user = { id: 'user-1' }
  verifyOTP.mockResolvedValue({ data: { data: {
    isNewUser: false, accessToken: 'access', refreshToken: 'refresh', user,
  } } })
  const inputs = renderOtp()
  enterOtp(inputs)
  fireEvent.click(screen.getByRole('button', { name: 'Verify OTP' }))
  await waitFor(() => expect(screen.getByText('Home page')).toBeInTheDocument())
  expect(getAccessToken()).toBe('access')
  expect(getRefreshToken()).toBe('refresh')
  expect(setUser).toHaveBeenCalledWith(user)
  expect(fetchCart).toHaveBeenCalledOnce()
  await waitFor(() => expect(initAddress).toHaveBeenCalledOnce())
})

it('keeps a verified login successful when cart or address initialization fails', async () => {
  verifyOTP.mockResolvedValue({ data: { data: {
    isNewUser: false, accessToken: 'access', refreshToken: 'refresh', user: { id: 'user-1' },
  } } })
  fetchCart.mockRejectedValue(new Error('cart unavailable'))
  initAddress.mockRejectedValue(new Error('address unavailable'))
  enterOtp(renderOtp())
  fireEvent.click(screen.getByRole('button', { name: 'Verify OTP' }))
  await waitFor(() => expect(screen.getByText('Home page')).toBeInTheDocument())
  expect(getAccessToken()).toBe('access')
  expect(error).not.toHaveBeenCalled()
  expect(success).toHaveBeenCalledWith('Login successful!', expect.any(Object))
})

it('shows a verification error, clears digits, and permits retry', async () => {
  verifyOTP.mockRejectedValueOnce({ response: { data: { error: { message: 'Expired code' } } } })
  const inputs = renderOtp()
  enterOtp(inputs)
  fireEvent.click(screen.getByRole('button', { name: 'Verify OTP' }))
  await waitFor(() => expect(error).toHaveBeenCalledWith('Expired code', expect.any(Object)))
  inputs.forEach(input => expect(input).toHaveValue(''))
  expect(screen.getByRole('button', { name: 'Verify OTP' })).toBeDisabled()
})

it('sanitizes a pasted OTP and submits the complete code', async () => {
  verifyOTP.mockResolvedValue({ data: { data: { isNewUser: true, tempToken: 'temporary' } } })
  const inputs = renderOtp()
  fireEvent.paste(inputs[0], { clipboardData: { getData: () => '12a3456' } })
  await waitFor(() => expect(verifyOTP).toHaveBeenCalledWith('9876543210', '123456'))
})

it('requests a new OTP only after the resend timer expires', async () => {
  vi.useFakeTimers()
  sendOTP.mockResolvedValue({ data: {} })
  renderOtp()
  expect(screen.queryByRole('button', { name: 'Resend OTP' })).not.toBeInTheDocument()
  for (let second = 0; second < 60; second++) {
    await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
  }
  fireEvent.click(screen.getByRole('button', { name: 'Resend OTP' }))
  await act(async () => { await Promise.resolve() })
  expect(sendOTP).toHaveBeenCalledOnce()
  expect(sendOTP).toHaveBeenCalledWith('9876543210')
  expect(screen.queryByRole('button', { name: 'Resend OTP' })).not.toBeInTheDocument()
  expect(success).toHaveBeenCalledWith('OTP resent!', expect.any(Object))
})

it('reports resend failure without claiming that a new OTP was sent', async () => {
  vi.useFakeTimers()
  sendOTP.mockRejectedValue({ response: { data: { error: { message: 'Too many requests' } } } })
  renderOtp()
  for (let second = 0; second < 60; second++) {
    await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
  }
  fireEvent.click(screen.getByRole('button', { name: 'Resend OTP' }))
  await act(async () => { await Promise.resolve() })
  expect(error).toHaveBeenCalledWith('Too many requests', expect.any(Object))
  expect(success).not.toHaveBeenCalled()
  expect(screen.getByRole('button', { name: 'Resend OTP' })).toBeInTheDocument()
})

it('prevents repeated resend requests while one is pending', async () => {
  vi.useFakeTimers()
  let finishResend
  sendOTP.mockImplementation(() => new Promise(resolve => { finishResend = resolve }))
  renderOtp()
  for (let second = 0; second < 60; second++) {
    await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
  }
  const resend = screen.getByRole('button', { name: 'Resend OTP' })
  fireEvent.click(resend)
  expect(resend).toBeDisabled()
  fireEvent.click(resend)
  expect(sendOTP).toHaveBeenCalledOnce()
  await act(async () => { finishResend({ data: {} }) })
  expect(resend).not.toBeInTheDocument()
})
