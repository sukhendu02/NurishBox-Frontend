import { beforeEach, describe, expect, it, vi } from 'vitest'
import useUserStore from '../../../src/store/userStore'

const mocks = vi.hoisted(() => ({
  getProfile: vi.fn(), updateProfile: vi.fn(), getAddresses: vi.fn(),
  createAddress: vi.fn(), updateAddress: vi.fn(), setDefaultAddress: vi.fn(), deleteAddress: vi.fn(),
  getMyOrders: vi.fn(), toastSuccess: vi.fn(), toastError: vi.fn(), initAddress: vi.fn(),
}))
vi.mock('../../../src/api/user.api', () => ({
  getProfile: mocks.getProfile, updateProfile: mocks.updateProfile,
  getAddresses: mocks.getAddresses, createAddress: mocks.createAddress,
  updateAddress: mocks.updateAddress, setDefaultAddress: mocks.setDefaultAddress,
  deleteAddress: mocks.deleteAddress, getMyOrders: mocks.getMyOrders,
}))
vi.mock('../../../src/store/addressStrore', () => ({ default: { getState: () => ({ initAddress: mocks.initAddress }) } }))
vi.mock('react-hot-toast', () => ({ default: { success: mocks.toastSuccess, error: mocks.toastError } }))

const home = { id: 'home', isDefault: true, line1: 'Home Street' }
const work = { id: 'work', isDefault: false, line1: 'Work Street' }

beforeEach(() => {
  for (const value of Object.values(mocks)) value.mockReset()
  mocks.initAddress.mockResolvedValue()
  useUserStore.setState({
    profile: null, addresses: [], isLoadingProfile: false, isLoadingAddresses: false,
    isSaving: false,
  })
})

describe('account profile store', () => {
  it('loads a profile and clears loading', async () => {
    mocks.getProfile.mockResolvedValue({ success: true, data: { name: 'Asha', phone: '9999999999' } })
    await useUserStore.getState().fetchProfile()
    expect(useUserStore.getState()).toMatchObject({ profile: { name: 'Asha' }, isLoadingProfile: false })
  })

  it.each([
    ['server rejection', { success: false, error: { message: 'Not found' } }, null, 'Not found'],
    ['network error', null, new Error('offline'), 'offline'],
  ])('keeps the existing profile on %s', async (_case, response, failure, message) => {
    useUserStore.setState({ profile: { name: 'Existing' } })
    if (failure) mocks.getProfile.mockRejectedValue(failure)
    else mocks.getProfile.mockResolvedValue(response)
    await useUserStore.getState().fetchProfile()
    expect(useUserStore.getState()).toMatchObject({ profile: { name: 'Existing' }, isLoadingProfile: false })
    expect(mocks.toastError).toHaveBeenCalledWith(message, expect.any(Object))
  })

  it('updates the profile optimistically and reconciles normalized server data', async () => {
    useUserStore.setState({ profile: { name: 'Old' } })
    let finish
    mocks.updateProfile.mockReturnValue(new Promise((resolve) => { finish = resolve }))
    const pending = useUserStore.getState().updateProfile({ name: 'new name' })
    expect(useUserStore.getState()).toMatchObject({ profile: { name: 'new name' }, isSaving: true })
    finish({ success: true, data: { name: 'New Name' } })
    expect(await pending).toEqual({ ok: true })
    expect(useUserStore.getState()).toMatchObject({ profile: { name: 'New Name' }, isSaving: false })
  })

  it.each([
    ['server rejection', { success: false, error: { message: 'Invalid name' } }, null, 'Invalid name'],
    ['network error', null, new Error('offline'), 'offline'],
  ])('rolls back a profile edit on %s', async (_case, response, failure, message) => {
    useUserStore.setState({ profile: { name: 'Original' } })
    if (failure) mocks.updateProfile.mockRejectedValue(failure)
    else mocks.updateProfile.mockResolvedValue(response)
    expect(await useUserStore.getState().updateProfile({ name: 'New' })).toEqual({ ok: false, error: message })
    expect(useUserStore.getState()).toMatchObject({ profile: { name: 'Original' }, isSaving: false })
  })
})

describe('saved address store', () => {
  it('loads addresses and uses an empty list when none are returned', async () => {
    mocks.getAddresses.mockResolvedValue({ success: true, data: { allAddresses: [home] } })
    await useUserStore.getState().fetchAddresses()
    expect(useUserStore.getState()).toMatchObject({ addresses: [home], isLoadingAddresses: false })
    mocks.getAddresses.mockResolvedValue({ success: true, data: {} })
    await useUserStore.getState().fetchAddresses()
    expect(useUserStore.getState().addresses).toEqual([])
  })

  it.each([
    ['server rejection', { success: false, error: { message: 'Forbidden' } }, null, 'Forbidden'],
    ['network error', null, new Error('offline'), 'offline'],
  ])('preserves addresses on %s', async (_case, response, failure, message) => {
    useUserStore.setState({ addresses: [home] })
    if (failure) mocks.getAddresses.mockRejectedValue(failure)
    else mocks.getAddresses.mockResolvedValue(response)
    await useUserStore.getState().fetchAddresses()
    expect(useUserStore.getState()).toMatchObject({ addresses: [home], isLoadingAddresses: false })
    expect(mocks.toastError).toHaveBeenCalledWith(message, expect.any(Object))
  })

  it('adds a default address and clears the previous default', async () => {
    useUserStore.setState({ addresses: [home] })
    mocks.createAddress.mockResolvedValue({ success: true, data: { ...work, isDefault: true } })
    expect(await useUserStore.getState().addAddress(work)).toEqual({ ok: true })
    expect(useUserStore.getState().addresses).toEqual([{ ...work, isDefault: true }, { ...home, isDefault: false }])
    expect(mocks.initAddress).toHaveBeenCalledOnce()
    expect(useUserStore.getState().isSaving).toBe(false)
  })

  it('keeps the address form open for a server rejection', async () => {
    mocks.createAddress.mockResolvedValue({ success: false, error: { message: 'Address limit reached' } })
    expect(await useUserStore.getState().addAddress(work)).toEqual({ ok: false, error: 'Address limit reached' })
    expect(useUserStore.getState().addresses).toEqual([])
    expect(mocks.initAddress).not.toHaveBeenCalled()
  })

  it('returns validation errors inline and leaves existing addresses intact', async () => {
    useUserStore.setState({ addresses: [home] })
    mocks.createAddress.mockRejectedValue({ response: { status: 422, data: { error: { message: 'Invalid pincode' } } } })
    expect(await useUserStore.getState().addAddress(work)).toEqual({ ok: false, error: 'Invalid pincode' })
    expect(useUserStore.getState()).toMatchObject({ addresses: [home], isSaving: false })
  })

  it('reports network errors while adding an address', async () => {
    mocks.createAddress.mockRejectedValue(new Error('offline'))
    expect(await useUserStore.getState().addAddress(work)).toEqual({ ok: false, error: null })
    expect(mocks.toastError).toHaveBeenCalledWith('offline', expect.any(Object))
  })

  it('updates an address and refreshes the selected address', async () => {
    useUserStore.setState({ addresses: [home, work] })
    const updated = { ...work, line1: 'New Work Street' }
    mocks.updateAddress.mockResolvedValue({ success: true, data: updated })
    expect(await useUserStore.getState().updateAddress('work', updated)).toEqual({ ok: true })
    expect(useUserStore.getState().addresses).toEqual([home, updated])
    expect(mocks.initAddress).toHaveBeenCalledOnce()
  })

  it('marks exactly one address as default', async () => {
    useUserStore.setState({ addresses: [home, work] })
    mocks.setDefaultAddress.mockResolvedValue({ success: true })
    expect(await useUserStore.getState().setDefaultAddress('work')).toBe(true)
    expect(useUserStore.getState().addresses).toEqual([{ ...home, isDefault: false }, { ...work, isDefault: true }])
    expect(mocks.initAddress).toHaveBeenCalledOnce()
  })

  it('deletes the default address without mutating the remaining address object', async () => {
    useUserStore.setState({ addresses: [home, work] })
    mocks.deleteAddress.mockResolvedValue({ success: true })
    expect(await useUserStore.getState().deleteAddress('home')).toBe(true)
    expect(useUserStore.getState().addresses).toEqual([{ ...work, isDefault: true }])
    expect(work.isDefault).toBe(false)
    expect(mocks.initAddress).toHaveBeenCalledOnce()
  })

  it('deletes the last address and leaves an empty list', async () => {
    useUserStore.setState({ addresses: [home] })
    mocks.deleteAddress.mockResolvedValue({ success: true })
    expect(await useUserStore.getState().deleteAddress('home')).toBe(true)
    expect(useUserStore.getState().addresses).toEqual([])
  })

  it.each([
    ['update', 'updateAddress', 'updateAddress', 'work', work],
    ['default', 'setDefaultAddress', 'setDefaultAddress', 'work', undefined],
    ['delete', 'deleteAddress', 'deleteAddress', 'work', undefined],
  ])('preserves addresses when %s fails', async (_case, action, api, id, payload) => {
    useUserStore.setState({ addresses: [home, work] })
    mocks[api].mockRejectedValue(new Error('offline'))
    const result = await useUserStore.getState()[action](id, payload)
    expect(result).toBe(false)
    expect(useUserStore.getState()).toMatchObject({ addresses: [home, work], isSaving: false })
    expect(mocks.initAddress).not.toHaveBeenCalled()
  })
})
