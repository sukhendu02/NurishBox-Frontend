import { beforeEach, describe, expect, it, vi } from 'vitest'
import useAuthStore from '../../../src/store/authStore'

const { resetAddress } = vi.hoisted(() => ({ resetAddress: vi.fn() }))
vi.mock('../../../src/store/addressStrore', () => ({
  default: { getState: () => ({ resetAddress }) },
}))

beforeEach(() => {
  localStorage.clear()
  resetAddress.mockReset()
  useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: true })
})

describe('auth store', () => {
  it.each([null, '', 'access-token'])('initializes from access token %s', (token) => {
    if (token !== null) localStorage.setItem('nb_access_token', token)
    useAuthStore.getState().initializeAuth()
    expect(useAuthStore.getState().isAuthenticated).toBe(Boolean(token))
    expect(useAuthStore.getState().isLoading).toBe(false)
  })

  it('sets the user and clears it along with selected address on logout', () => {
    const user = { id: 'user-1' }
    useAuthStore.getState().setUser(user)
    expect(useAuthStore.getState()).toMatchObject({ user, isAuthenticated: true })
    useAuthStore.getState().clearUser()
    expect(useAuthStore.getState()).toMatchObject({ user: null, isAuthenticated: false })
    expect(resetAddress).toHaveBeenCalledOnce()
  })
})
