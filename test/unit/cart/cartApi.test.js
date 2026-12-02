import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getCart, addToCart, updateItem, removeItem, clearCart,
  checkAvailability, applyCoupon, removeCoupon, getAvailableCoupons,
} from '../../../src/api/cart.api'

const mocks = vi.hoisted(() => ({
  get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn(),
  address: { selectedAddress: null }, product: { kitchen: null },
}))
vi.mock('../../../src/api/axios', () => ({ default: {
  get: mocks.get, post: mocks.post, patch: mocks.patch, delete: mocks.delete,
} }))
vi.mock('../../../src/store/addressStrore', () => ({ default: { getState: () => mocks.address } }))
vi.mock('../../../src/store/productStore', () => ({ useProductStore: { getState: () => mocks.product } }))

beforeEach(() => {
  for (const value of Object.values(mocks)) if (vi.isMockFunction(value)) value.mockReset()
  mocks.address.selectedAddress = null
  mocks.product.kitchen = null
  for (const method of ['get', 'post', 'patch', 'delete']) mocks[method].mockResolvedValue({ data: { ok: true } })
})

describe('cart API', () => {
  it.each([
    ['no address', null, null, {}],
    ['saved address with kitchen', { type: 'saved', kitchenId: 'saved-kitchen' }, null, { kitchenId: 'saved-kitchen' }],
    ['saved address without kitchen', { type: 'saved' }, null, {}],
    ['current location with nearby kitchen', { type: 'current_location', coords: { lat: 12, lng: 77 } }, { id: 'nearby-kitchen' }, { kitchenId: 'nearby-kitchen', lat: 12, lng: 77 }],
    ['current location without nearby kitchen', { type: 'current_location', coords: { lat: 0, lng: 0 } }, null, { lat: 0, lng: 0 }],
    ['current location without coordinates', { type: 'current_location' }, null, {}],
  ])('requests cart for %s', async (_name, address, kitchen, params) => {
    mocks.address.selectedAddress = address
    mocks.product.kitchen = kitchen
    expect(await getCart()).toEqual({ ok: true })
    expect(mocks.get).toHaveBeenCalledWith('/cart', { params })
  })

  it('sends add, update, removal, and clear requests with the expected payloads', async () => {
    await addToCart('product-1')
    await addToCart('product-2', 3)
    await updateItem('line-1', 2)
    await removeItem('line-1')
    await clearCart()
    expect(mocks.post).toHaveBeenNthCalledWith(1, '/cart', { productId: 'product-1', quantity: 1 })
    expect(mocks.post).toHaveBeenNthCalledWith(2, '/cart', { productId: 'product-2', quantity: 3 })
    expect(mocks.patch).toHaveBeenCalledWith('/cart/line-1', { quantity: 2 })
    expect(mocks.delete).toHaveBeenCalledWith('/cart/line-1')
    expect(mocks.delete).toHaveBeenCalledWith('/cart')
  })

  it('sends availability and coupon requests with kitchen and item data', async () => {
    const items = [{ productId: 'product-1', quantity: 2 }]
    const address = { type: 'saved', kitchenId: 'kitchen-1' }
    await checkAvailability('kitchen-1', items, address)
    await applyCoupon('SAVE', 'kitchen-1')
    await removeCoupon()
    await getAvailableCoupons()
    expect(mocks.post).toHaveBeenCalledWith('/cart/check-availability', { kitchenId: 'kitchen-1', items, selectedAddress: address })
    expect(mocks.post).toHaveBeenCalledWith('/coupon', { code: 'SAVE', kitchenId: 'kitchen-1' })
    expect(mocks.post).toHaveBeenCalledWith('/coupon/remove')
    expect(mocks.get).toHaveBeenCalledWith('/coupon/available')
  })

  it('propagates server failures to callers', async () => {
    mocks.post.mockRejectedValue(new Error('server error'))
    await expect(addToCart('product-1')).rejects.toThrow('server error')
  })
})
