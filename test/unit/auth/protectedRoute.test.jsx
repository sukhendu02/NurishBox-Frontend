import { beforeEach, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import ProtectedRoute from '../../../src/routes/ProtectedRoutes'
import useAuthStore from '../../../src/store/authStore'

const { resetAddress } = vi.hoisted(() => ({ resetAddress: vi.fn() }))
vi.mock('../../../src/store/addressStrore', () => ({
  default: { getState: () => ({ resetAddress }) },
}))

beforeEach(() => {
  useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: true })
})

function renderProtected() {
  return render(<MemoryRouter initialEntries={['/account']}><Routes>
    <Route path="/account" element={<ProtectedRoute><div>Account content</div></ProtectedRoute>} />
    <Route path="/login" element={<div>Login page</div>} />
  </Routes></MemoryRouter>)
}

it('shows loading state while authentication is unresolved', () => {
  renderProtected()
  expect(screen.queryByText('Account content')).not.toBeInTheDocument()
  expect(screen.queryByText('Login page')).not.toBeInTheDocument()
})

it('redirects an unauthenticated visitor to login', () => {
  useAuthStore.setState({ isLoading: false })
  renderProtected()
  expect(screen.getByText('Login page')).toBeInTheDocument()
})

it('renders protected content for an authenticated visitor', () => {
  useAuthStore.setState({ isLoading: false, isAuthenticated: true })
  renderProtected()
  expect(screen.getByText('Account content')).toBeInTheDocument()
})
