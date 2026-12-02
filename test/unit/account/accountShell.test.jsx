import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import AccountShell from '../../../src/pages/AccountShell'

const mocks = vi.hoisted(() => ({
  fetchProfile: vi.fn(), fetchAddresses: vi.fn(), clearUser: vi.fn(), clearTokens: vi.fn(),
  user: { profile: { name: 'Asha', phone: '9999999999' }, isLoadingProfile: false },
}))
vi.mock('../../../src/store/userStore', () => ({ default: () => ({
  ...mocks.user, fetchProfile: mocks.fetchProfile, fetchAddresses: mocks.fetchAddresses,
}) }))
vi.mock('../../../src/store/authStore', () => ({ default: (select) => select({ clearUser: mocks.clearUser }) }))
vi.mock('../../../src/utils/token.js', () => ({ clearTokens: mocks.clearTokens }))

const renderShell = () => render(<MemoryRouter initialEntries={['/account']}>
  <Routes>
    <Route path="/account" element={<AccountShell />}><Route index element={<div>Account overview</div>} /></Route>
    <Route path="/login" element={<div>Login page</div>} />
  </Routes>
</MemoryRouter>)

beforeEach(() => {
  mocks.fetchProfile.mockReset()
  mocks.fetchAddresses.mockReset()
  mocks.clearUser.mockReset()
  mocks.clearTokens.mockReset()
  mocks.user.profile = { name: 'Asha', phone: '9999999999' }
  mocks.user.isLoadingProfile = false
})

it('loads account data and shows the signed in profile', () => {
  renderShell()
  expect(mocks.fetchProfile).toHaveBeenCalledOnce()
  expect(mocks.fetchAddresses).toHaveBeenCalledOnce()
  expect(screen.getAllByText('Asha').length).toBeGreaterThan(0)
  expect(screen.getAllByText('Account overview')).toHaveLength(2)
})

it('clears credentials and returns to login on logout', () => {
  renderShell()
  fireEvent.click(screen.getByRole('button', { name: 'Logout' }))
  expect(mocks.clearTokens).toHaveBeenCalledOnce()
  expect(mocks.clearUser).toHaveBeenCalledOnce()
  expect(screen.getByText('Login page')).toBeInTheDocument()
})
