import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import Onboarding from '../../../src/pages/auth/Onboarding'
import { getAccessToken, getRefreshToken, getTempToken, saveTempToken } from '../../../src/utils/token'

const { completeProfile, success, error, setUser, fetchCart, initAddress } = vi.hoisted(() => ({
  completeProfile: vi.fn(), success: vi.fn(), error: vi.fn(), setUser: vi.fn(),
  fetchCart: vi.fn(), initAddress: vi.fn(),
}))
vi.mock('../../../src/api/auth.api', () => ({ completeProfile }))
vi.mock('react-hot-toast', () => ({ default: { success, error } }))
vi.mock('../../../src/store/authStore', () => ({ default: selector => selector({ setUser }) }))
vi.mock('../../../src/store/cartStore', () => ({ default: selector => selector({ fetchCart }) }))
vi.mock('../../../src/store/addressStrore', () => ({ default: { getState: () => ({ initAddress }) } }))

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  for (const mock of [completeProfile, success, error, setUser, fetchCart, initAddress]) mock.mockReset()
  fetchCart.mockResolvedValue()
  initAddress.mockResolvedValue()
})

function renderOnboarding({ withTempToken = true } = {}) {
  if (withTempToken) saveTempToken('temporary')
  render(<MemoryRouter initialEntries={['/onboarding']}><Routes>
    <Route path="/onboarding" element={<Onboarding />} />
    <Route path="/login" element={<div>Login page</div>} />
    <Route path="/" element={<div>Home page</div>} />
  </Routes></MemoryRouter>)
  if (!withTempToken) return {}
  return {
    name: screen.getByPlaceholderText('Full Name'),
    email: screen.getByPlaceholderText('E-mail'),
    submit: screen.getByRole('button', { name: 'Get Started' }),
  }
}

it('redirects to login without a verified temporary token', async () => {
  renderOnboarding({ withTempToken: false })
  await waitFor(() => expect(screen.getByText('Login page')).toBeInTheDocument())
  expect(completeProfile).not.toHaveBeenCalled()
})

it('requires a nonblank name without calling the API', () => {
  const { name, submit } = renderOnboarding()
  fireEvent.change(name, { target: { value: '   ' } })
  fireEvent.click(submit)
  expect(completeProfile).not.toHaveBeenCalled()
  expect(error).toHaveBeenCalledWith('Please enter your name', expect.any(Object))
})

it('trims fields, saves tokens, clears temporary token, and initializes session data', async () => {
  const user = { id: 'user-1' }
  saveTempToken('temporary')
  completeProfile.mockResolvedValue({ data: { data: {
    accessToken: 'access', refreshToken: 'refresh', user,
  } } })
  const { name, email, submit } = renderOnboarding()
  fireEvent.change(name, { target: { value: '  Alex  ' } })
  fireEvent.change(email, { target: { value: '  alex@example.com  ' } })
  fireEvent.click(submit)
  await waitFor(() => expect(screen.getByText('Home page')).toBeInTheDocument())
  expect(completeProfile).toHaveBeenCalledWith('Alex', 'alex@example.com')
  expect(getAccessToken()).toBe('access')
  expect(getRefreshToken()).toBe('refresh')
  expect(getTempToken()).toBeNull()
  expect(setUser).toHaveBeenCalledWith(user)
  expect(fetchCart).toHaveBeenCalledOnce()
  expect(initAddress).toHaveBeenCalledOnce()
})

it('allows optional email to be empty', async () => {
  completeProfile.mockResolvedValue({ data: { data: { accessToken: 'a', refreshToken: 'r' } } })
  const { name, submit } = renderOnboarding()
  fireEvent.change(name, { target: { value: 'Alex' } })
  fireEvent.click(submit)
  await waitFor(() => expect(completeProfile).toHaveBeenCalledWith('Alex', ''))
})

it('completes onboarding even if cart or address initialization fails', async () => {
  completeProfile.mockResolvedValue({ data: { data: {
    accessToken: 'access', refreshToken: 'refresh', user: { id: 'user-1' },
  } } })
  fetchCart.mockRejectedValue(new Error('cart unavailable'))
  initAddress.mockRejectedValue(new Error('address unavailable'))
  const { name, submit } = renderOnboarding()
  fireEvent.change(name, { target: { value: 'Alex' } })
  fireEvent.click(submit)
  await waitFor(() => expect(screen.getByText('Home page')).toBeInTheDocument())
  expect(getAccessToken()).toBe('access')
  expect(error).not.toHaveBeenCalled()
})

it('keeps the form available after an API error and preserves temporary token', async () => {
  saveTempToken('temporary')
  completeProfile.mockRejectedValue({ response: { data: { error: { message: 'Try again later' } } } })
  const { name, submit } = renderOnboarding()
  fireEvent.change(name, { target: { value: 'Alex' } })
  fireEvent.click(submit)
  await waitFor(() => expect(error).toHaveBeenCalledWith('Try again later', expect.any(Object)))
  expect(submit).not.toBeDisabled()
  expect(getTempToken()).toBe('temporary')
  expect(getAccessToken()).toBeNull()
})

it('uses a fallback message when an API error has no response', async () => {
  completeProfile.mockRejectedValue(new Error('offline'))
  const { name, submit } = renderOnboarding()
  fireEvent.change(name, { target: { value: 'Alex' } })
  fireEvent.click(submit)
  await waitFor(() => expect(error).toHaveBeenCalledWith('Something went wrong. Try again.', expect.any(Object)))
})
