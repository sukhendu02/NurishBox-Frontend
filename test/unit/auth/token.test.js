import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearTempToken, clearTokens, getAccessToken, getRefreshToken, getTempToken,
  saveTempToken, saveTokens,
} from '../../../src/utils/token'

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
})

describe('auth token storage', () => {
  it('starts empty and stores access and refresh tokens separately', () => {
    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
    saveTokens('access-one', 'refresh-one')
    expect(getAccessToken()).toBe('access-one')
    expect(getRefreshToken()).toBe('refresh-one')
    saveTokens('access-two', 'refresh-two')
    expect(getAccessToken()).toBe('access-two')
    expect(getRefreshToken()).toBe('refresh-two')
  })

  it('clears permanent tokens without clearing the onboarding token', () => {
    saveTokens('access', 'refresh')
    saveTempToken('temporary')
    clearTokens()
    expect(getAccessToken()).toBeNull()
    expect(getRefreshToken()).toBeNull()
    expect(getTempToken()).toBe('temporary')
    clearTempToken()
    expect(getTempToken()).toBeNull()
  })

  it('stores the temporary token in session storage only', () => {
    saveTempToken('temporary')
    expect(getTempToken()).toBe('temporary')
    expect(localStorage.getItem('nb_temp_token')).toBeNull()
  })
})
