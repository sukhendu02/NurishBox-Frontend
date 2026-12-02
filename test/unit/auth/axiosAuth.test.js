import axios from 'axios'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import api from '../../../src/api/axios'
import { getAccessToken, getRefreshToken, saveTokens } from '../../../src/utils/token'

beforeEach(() => localStorage.clear())
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function ok(config) {
  return { data: { ok: true }, status: 200, statusText: 'OK', headers: {}, config }
}

function unauthorized(config) {
  return Promise.reject({ response: { status: 401 }, config, message: 'Unauthorized' })
}

it('attaches an access token to requests and omits it for guests', async () => {
  const adapter = vi.fn(async config => ok(config))
  await api.get('/guest', { adapter })
  expect(adapter.mock.calls[0][0].headers.Authorization).toBeUndefined()
  saveTokens('access', 'refresh')
  await api.get('/private', { adapter })
  expect(adapter.mock.calls[1][0].headers.Authorization).toBe('Bearer access')
})

it('refreshes once on 401, saves replacement tokens, and retries the original request', async () => {
  saveTokens('expired', 'refresh-old')
  const refresh = vi.spyOn(axios, 'post').mockResolvedValue({ data: { data: {
    accessToken: 'new-access', refreshToken: 'new-refresh',
  } } })
  const adapter = vi.fn(config => config.headers.Authorization === 'Bearer expired'
    ? unauthorized(config) : Promise.resolve(ok(config)))
  await expect(api.get('/private', { adapter })).resolves.toMatchObject({ data: { ok: true } })
  expect(refresh).toHaveBeenCalledWith(expect.stringContaining('/auth/refresh-token'),
    { refreshToken: 'refresh-old' }, { withCredentials: true })
  expect(adapter).toHaveBeenCalledTimes(2)
  expect(adapter.mock.calls[1][0].headers.Authorization).toBe('Bearer new-access')
  expect(getAccessToken()).toBe('new-access')
  expect(getRefreshToken()).toBe('new-refresh')
})

it('queues simultaneous 401 requests behind one refresh', async () => {
  saveTokens('expired', 'refresh-old')
  let finishRefresh
  const refresh = vi.spyOn(axios, 'post').mockImplementation(() => new Promise(resolve => {
    finishRefresh = resolve
  }))
  const adapter = vi.fn(config => config.headers.Authorization === 'Bearer expired'
    ? unauthorized(config) : Promise.resolve(ok(config)))
  const first = api.get('/one', { adapter })
  const second = api.get('/two', { adapter })
  await vi.waitFor(() => expect(refresh).toHaveBeenCalledOnce())
  finishRefresh({ data: { data: { accessToken: 'new', refreshToken: 'new-refresh' } } })
  await expect(Promise.all([first, second])).resolves.toHaveLength(2)
  expect(refresh).toHaveBeenCalledOnce()
  expect(adapter).toHaveBeenCalledTimes(4)
})

it('clears tokens and rejects when a refresh request fails', async () => {
  saveTokens('expired', 'refresh-old')
  vi.stubGlobal('window', { location: { href: '/' } })
  const refreshError = new Error('refresh failed')
  vi.spyOn(axios, 'post').mockRejectedValue(refreshError)
  await expect(api.get('/private', { adapter: unauthorized })).rejects.toBe(refreshError)
  expect(getAccessToken()).toBeNull()
  expect(getRefreshToken()).toBeNull()
  expect(window.location.href).toBe('/login')
})

it('clears stale access token without attempting refresh when refresh token is absent', async () => {
  localStorage.setItem('nb_access_token', 'expired')
  vi.stubGlobal('window', { location: { href: '/' } })
  const refresh = vi.spyOn(axios, 'post')
  await expect(api.get('/private', { adapter: unauthorized })).rejects.toMatchObject({ message: 'Unauthorized' })
  expect(refresh).not.toHaveBeenCalled()
  expect(getAccessToken()).toBeNull()
  expect(window.location.href).toBe('/login')
})

it('normalizes a non-auth server error message', async () => {
  const adapter = config => Promise.reject({
    response: { status: 400, data: { error: { message: 'Invalid request' } } },
    config,
    message: 'Request failed',
  })
  await expect(api.get('/bad', { adapter })).rejects.toMatchObject({ message: 'Invalid request' })
})

it('does not start another refresh for an already retried 401 request', async () => {
  saveTokens('access', 'refresh')
  const refresh = vi.spyOn(axios, 'post')
  const adapter = config => unauthorized({ ...config, _retry: true })
  await expect(api.get('/private', { adapter })).rejects.toMatchObject({ message: 'Unauthorized' })
  expect(refresh).not.toHaveBeenCalled()
})
