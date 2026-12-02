import { beforeEach, describe, expect, it, vi } from 'vitest'
import useAddressStore from '../../../src/store/addressStrore'

const mocks = vi.hoisted(() => ({
  getAddresses: vi.fn(), getAccessToken: vi.fn(), fetchProducts: vi.fn(), fetchCart: vi.fn(),
  auth: { isAuthenticated: false }, api: { defaults: { headers: { common: {} } } },
}))
vi.mock('../../../src/api/user.api.js', () => ({ getAddresses: mocks.getAddresses }))
vi.mock('../../../src/store/authStore', () => ({ default: { getState: () => mocks.auth } }))
vi.mock('../../../src/utils/token.js', () => ({ getAccessToken: mocks.getAccessToken }))
vi.mock('../../../src/store/productStore.js', () => ({ useProductStore: { getState: () => ({ fetchProducts: mocks.fetchProducts }) } }))
vi.mock('../../../src/store/cartStore.js', () => ({ default: { getState: () => ({ fetchCart: mocks.fetchCart }) } }))
vi.mock('../../../src/api/axios.js', () => ({ default: mocks.api }))

const home = { id: 'home', isDefault: true, label: 'Home' }
const work = { id: 'work', isDefault: false, label: 'Work' }

beforeEach(() => {
  for (const key of ['getAddresses', 'getAccessToken', 'fetchProducts', 'fetchCart']) mocks[key].mockReset()
  mocks.auth.isAuthenticated = false
  mocks.api.defaults.headers.common = {}
  localStorage.clear()
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined })
  useAddressStore.setState({ selectedAddress: null, addresses: [], loadingAddress: true })
})

describe('selected delivery address', () => {
  it('uses current location for a guest and clears stale saved selection', async () => {
    localStorage.setItem('selectedAddressId', 'old')
    await useAddressStore.getState().initAddress()
    expect(useAddressStore.getState()).toMatchObject({
      selectedAddress: { type: 'current_location', coords: null }, addresses: [], loadingAddress: false,
    })
    expect(localStorage.getItem('selectedAddressId')).toBeNull()
    expect(mocks.getAddresses).not.toHaveBeenCalled()
  })

  it('uses current location when authenticated state has no token', async () => {
    mocks.auth.isAuthenticated = true
    await useAddressStore.getState().initAddress()
    expect(useAddressStore.getState().selectedAddress.type).toBe('current_location')
    expect(mocks.getAddresses).not.toHaveBeenCalled()
  })

  it('selects the default saved address for a signed in user', async () => {
    mocks.auth.isAuthenticated = true
    mocks.getAccessToken.mockReturnValue('token')
    mocks.getAddresses.mockResolvedValue({ data: { allAddresses: [work, home] } })
    await useAddressStore.getState().initAddress()
    expect(useAddressStore.getState()).toMatchObject({
      selectedAddress: { ...home, type: 'saved' }, addresses: [work, home], loadingAddress: false,
    })
    expect(localStorage.getItem('selectedAddressId')).toBe('home')
    expect(mocks.api.defaults.headers.common['X-Address-Id']).toBe('home')
  })

  it('restores a previously selected saved address over the default', async () => {
    mocks.auth.isAuthenticated = true
    mocks.getAccessToken.mockReturnValue('token')
    localStorage.setItem('selectedAddressId', 'work')
    mocks.getAddresses.mockResolvedValue({ data: { allAddresses: [home, work] } })
    await useAddressStore.getState().initAddress()
    expect(useAddressStore.getState().selectedAddress.id).toBe('work')
  })

  it.each([
    ['no saved addresses', { data: { allAddresses: [] } }, null],
    ['address request failure', null, new Error('offline')],
  ])('falls back to current location on %s', async (_case, response, failure) => {
    mocks.auth.isAuthenticated = true
    mocks.getAccessToken.mockReturnValue('token')
    if (failure) mocks.getAddresses.mockRejectedValue(failure)
    else mocks.getAddresses.mockResolvedValue(response)
    await useAddressStore.getState().initAddress()
    expect(useAddressStore.getState()).toMatchObject({ selectedAddress: { type: 'current_location' }, addresses: [], loadingAddress: false })
  })

  it('keeps actual geolocation coordinates for current location', async () => {
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
      getCurrentPosition: (success) => success({ coords: { latitude: 12.5, longitude: 77.5 } }),
    } })
    await useAddressStore.getState().initAddress()
    expect(useAddressStore.getState().selectedAddress.coords).toEqual({ lat: 12.5, lng: 77.5 })
  })

  it('switches from a saved address to current location and clears its request header', () => {
    useAddressStore.getState().setSelectedAddress({ type: 'saved', ...home })
    expect(localStorage.getItem('selectedAddressId')).toBe('home')
    useAddressStore.getState().setSelectedAddress({ type: 'current_location', coords: null })
    expect(localStorage.getItem('selectedAddressId')).toBeNull()
    expect(mocks.api.defaults.headers.common['X-Address-Id']).toBeUndefined()
    expect(mocks.fetchProducts).toHaveBeenCalledTimes(2)
    expect(mocks.fetchCart).toHaveBeenCalledTimes(2)
  })

  it('resets the selected address after logout', async () => {
    useAddressStore.getState().setSelectedAddress({ type: 'saved', ...home })
    await useAddressStore.getState().resetAddress()
    expect(useAddressStore.getState()).toMatchObject({ selectedAddress: { type: 'current_location' }, addresses: [], loadingAddress: false })
    expect(localStorage.getItem('selectedAddressId')).toBeNull()
    expect(mocks.api.defaults.headers.common['X-Address-Id']).toBeUndefined()
  })
})
