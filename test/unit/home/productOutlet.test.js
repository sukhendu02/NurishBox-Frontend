import { beforeEach, expect, it, vi } from 'vitest'
import { useProductStore } from '../../../src/store/productStore'

const mocks = vi.hoisted(() => ({
  getallItems: vi.fn(),
  address: { selectedAddress: null },
  toastError: vi.fn(),
}))
vi.mock('../../../src/api/menu.api', () => ({ getallItems: mocks.getallItems }))
vi.mock('../../../src/store/addressStrore.js', () => ({ default: { getState: () => mocks.address } }))
vi.mock('react-hot-toast', () => ({ default: { error: mocks.toastError } }))

const response = (kitchen, products) => ({ data: {
  data: products, pagination: { total: products.length, page: 1, hasNextPage: false },
  kitchen, status: 'open', canOrder: true, message: '',
} })

beforeEach(() => {
  mocks.getallItems.mockReset()
  mocks.toastError.mockReset()
  mocks.address.selectedAddress = null
  useProductStore.setState({
    products: [], total: 0, page: 1, hasNext: false, isLoading: false,
    isFetchingMore: false, filters: { category: 'All Items', type: '', sortBy: '', discounted: '' },
    status: null, canOrder: false, message: null, kitchen: null,
  })
})

it('sends current location coordinates and displays the matching outlet and items', async () => {
  mocks.address.selectedAddress = { type: 'current_location', coords: { lat: 12.5, lng: 77.5 } }
  mocks.getallItems.mockResolvedValue(response({ id: 'outlet-1', name: 'South Kitchen' }, [{ id: 'meal-1' }]))
  await useProductStore.getState().fetchProducts()
  expect(mocks.getallItems).toHaveBeenCalledWith({ page: 1, limit: 12, currentLocation: 'true', lat: 12.5, lng: 77.5 })
  expect(useProductStore.getState()).toMatchObject({
    kitchen: { id: 'outlet-1' }, products: [{ id: 'meal-1' }], total: 1, canOrder: true,
  })
})

it('replaces the outlet and items after the selected saved address changes', async () => {
  mocks.address.selectedAddress = { type: 'saved', id: 'home', kitchenId: 'outlet-1' }
  mocks.getallItems.mockResolvedValueOnce(response({ id: 'outlet-1' }, [{ id: 'meal-1' }]))
    .mockResolvedValueOnce(response({ id: 'outlet-2' }, [{ id: 'meal-2' }]))
  await useProductStore.getState().fetchProducts()
  mocks.address.selectedAddress = { type: 'saved', id: 'work', kitchenId: 'outlet-2' }
  await useProductStore.getState().fetchProducts()
  expect(mocks.getallItems).toHaveBeenNthCalledWith(2, { page: 1, limit: 12 })
  expect(useProductStore.getState()).toMatchObject({ kitchen: { id: 'outlet-2' }, products: [{ id: 'meal-2' }] })
})

it('marks current location explicitly when coordinates are unavailable', async () => {
  mocks.address.selectedAddress = { type: 'current_location', coords: null }
  mocks.getallItems.mockResolvedValue(response(null, []))
  await useProductStore.getState().fetchProducts()
  expect(mocks.getallItems).toHaveBeenCalledWith({ page: 1, limit: 12, currentLocation: 'true' })
})

it('keeps the latest address menu when an older request finishes last', async () => {
  let resolveOld
  mocks.getallItems.mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve }))
    .mockResolvedValueOnce(response({ id: 'outlet-2' }, [{ id: 'meal-2' }]))
  const oldRequest = useProductStore.getState().fetchProducts()
  await useProductStore.getState().fetchProducts()
  resolveOld(response({ id: 'outlet-1' }, [{ id: 'meal-1' }]))
  await oldRequest
  expect(useProductStore.getState()).toMatchObject({ kitchen: { id: 'outlet-2' }, products: [{ id: 'meal-2' }] })
})
