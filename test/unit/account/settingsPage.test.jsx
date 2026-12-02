import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SettingsPage from '../../../src/pages/account/SettingsPage'

const mocks = vi.hoisted(() => ({
  state: { profile: null, isLoadingProfile: false, isSaving: false },
  fetchProfile: vi.fn(), updateProfile: vi.fn(),
}))
vi.mock('../../../src/store/userStore', () => ({ default: (select) => select({
  ...mocks.state, fetchProfile: mocks.fetchProfile, updateProfile: mocks.updateProfile,
}) }))

const profile = {
  name: 'Asha', phone: '9999999999', email: 'asha@example.com', isEmailVerified: true,
  dob: '1995-06-15T00:00:00.000Z', dietary_pref: 'veg', fitness_goal: 'maintenance',
}
const renderPage = (props = {}) => render(<MemoryRouter><SettingsPage {...props} /></MemoryRouter>)

beforeEach(() => {
  mocks.state.profile = { ...profile }
  mocks.state.isLoadingProfile = false
  mocks.state.isSaving = false
  mocks.fetchProfile.mockReset()
  mocks.updateProfile.mockReset()
  mocks.updateProfile.mockResolvedValue({ ok: true })
})

describe('account settings', () => {
  it('loads a missing profile on a direct visit', () => {
    mocks.state.profile = null
    renderPage()
    expect(mocks.fetchProfile).toHaveBeenCalledOnce()
    expect(screen.getByText('Settings')).toBeInTheDocument()
  })

  it('does not show unsaved changes for an unchanged profile', () => {
    renderPage()
    expect(screen.getByPlaceholderText('Your name')).toHaveValue('Asha')
    expect(screen.queryByRole('button', { name: 'Save Changes' })).not.toBeInTheDocument()
  })

  it('discards edits without calling the API', () => {
    renderPage()
    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'New Name' } })
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))
    expect(screen.getByPlaceholderText('Your name')).toHaveValue('Asha')
    expect(mocks.updateProfile).not.toHaveBeenCalled()
  })

  it('validates name and date before saving', () => {
    const { container } = renderPage()
    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: '' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(screen.getByText("Name can't be empty")).toBeInTheDocument()
    expect(mocks.updateProfile).not.toHaveBeenCalled()
    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'Asha' } })
    fireEvent.change(container.querySelector('input[type="date"]'), { target: { value: '2999-01-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(screen.getByText("Date of birth can't be in the future")).toBeInTheDocument()
    expect(mocks.updateProfile).not.toHaveBeenCalled()
  })

  it('sends the profile patch with the API field names', async () => {
    renderPage()
    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'Asha Rao' } })
    fireEvent.click(screen.getByRole('button', { name: 'Vegan' }))
    fireEvent.click(screen.getByRole('button', { name: 'Muscle Gain' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    await waitFor(() => expect(mocks.updateProfile).toHaveBeenCalledWith({
      name: 'Asha Rao', dob: '1995-06-15', dietary_pref: 'vegan', fitness_goal: 'muscle_gain',
    }))
  })

  it('shows the API error and keeps the edited value on failure', async () => {
    mocks.updateProfile.mockResolvedValue({ ok: false, error: 'Profile update rejected' })
    renderPage()
    fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'Asha Rao' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    expect(await screen.findByText('Profile update rejected')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Your name')).toHaveValue('Asha Rao')
  })

  it('requires DELETE before invoking account deletion', async () => {
    const onDeleteAccount = vi.fn().mockResolvedValue({ ok: false, error: 'Deletion unavailable' })
    renderPage({ onDeleteAccount })
    fireEvent.click(screen.getByRole('button', { name: 'Delete', exact: true }))
    const confirm = screen.getByRole('button', { name: 'Delete account' })
    expect(confirm).toBeDisabled()
    fireEvent.change(screen.getByPlaceholderText('DELETE'), { target: { value: 'DELETE' } })
    fireEvent.click(confirm)
    await waitFor(() => expect(onDeleteAccount).toHaveBeenCalledOnce())
    expect(await screen.findByText('Deletion unavailable')).toBeInTheDocument()
  })

  it('shows a clear error when contact changes are not connected', async () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Change Mobile' }))
    fireEvent.change(screen.getByPlaceholderText('10-digit number'), { target: { value: '9876543210' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send code' }))
    expect(await screen.findByText('Contact changes are currently unavailable.')).toBeInTheDocument()
  })

  it('shows a clear error when account deletion is not connected', async () => {
    renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Delete', exact: true }))
    fireEvent.change(screen.getByPlaceholderText('DELETE'), { target: { value: 'DELETE' } })
    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }))
    expect(await screen.findByText('Account deletion is currently unavailable.')).toBeInTheDocument()
  })

  it('links account support and feedback to their own routes', () => {
    renderPage()
    expect(screen.getByText('Share feedback').closest('a')).toHaveAttribute('href', '/account/feedback')
  })
})
