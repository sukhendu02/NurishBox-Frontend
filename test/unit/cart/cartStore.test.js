import { beforeEach, describe, expect, it, vi } from 'vitest'
import useCartStore from '../../../src/store/cartStore'

const mocks = vi.hoisted(() => ({
  getCart: vi.fn(), addToCart: vi.fn(), updateItem: vi.fn(), removeItem: vi.fn(),
  clearCart: vi.fn(), checkAvailability: vi.fn(), applyCoupon: vi.fn(),
  removeCoupon: vi.fn(), getSuggestedItems: vi.fn(), toastError: vi.fn(),
  address: { selectedAddress: null }, product: { kitchen: null },
}))

vi.mock('../../../src/api/cart.api', () => ({
  getCart: mocks.getCart, addToCart: mocks.addToCart, updateItem: mocks.updateItem,
  removeItem: mocks.removeItem, clearCart: mocks.clearCart,
  checkAvailability: mocks.checkAvailability, applyCoupon: mocks.applyCoupon,
  removeCoupon: mocks.removeCoupon,
}))
vi.mock('../../../src/api/menu.api.js', () => ({ getSuggestedItems: mocks.getSuggestedItems }))
vi.mock('../../../src/store/addressStrore', () => ({ default: { getState: () => mocks.address } }))
vi.mock('../../../src/store/productStore', () => ({ useProductStore: { getState: () => mocks.product } }))
vi.mock('react-hot-toast', () => ({ default: { error: mocks.toastError } }))

const item = { id: 'line-1', product: { id: 'product-1' }, quantity: 2 }
const cart = {
  items: [item], itemCount: 2, subtotal: 200, deliveryFee: 30,
  totalAmount: 230, unavailableItems: [], appliedCoupon: null, couponDiscount: 0,
}

beforeEach(() => {
  for (const value of Object.values(mocks)) if (vi.isMockFunction(value)) value.mockReset()
  mocks.address.selectedAddress = null
  mocks.product.kitchen = null
  useCartStore.setState({
    items: [], itemCount: 0, subtotal: 0, totalSavings: 0, deliveryFee: 30,
    totalAmount: 0, freeDeliveryIn: 299, eta: null, unavailableIds: [],
    appliedCoupon: null, couponDiscount: 0, isLoading: false, error: null,
    suggestions: [], isSuggestionsLoading: false, isApplyingCoupon: false,
    applyingCouponCode: null, couponError: null,
  })
  mocks.getCart.mockResolvedValue({ data: cart })
  mocks.getSuggestedItems.mockResolvedValue({ data: { suggestedItems: [] } })
})

describe('cart store', () => {
  it('loads server totals and suggestions and finds an item by product id', async () => {
    mocks.getSuggestedItems.mockResolvedValue({ data: { suggestedItems: [{ id: 'product-2' }] } })
    await useCartStore.getState().fetchCart()
    expect(useCartStore.getState()).toMatchObject({ itemCount: 2, totalAmount: 230, isLoading: false, error: null })
    expect(useCartStore.getState().getItemByProductId('product-1')).toEqual(item)
    expect(useCartStore.getState().suggestions).toEqual([{ id: 'product-2' }])
  })

  it('reports a failed cart fetch and clears loading', async () => {
    mocks.getCart.mockRejectedValue(new Error('offline'))
    await useCartStore.getState().fetchCart()
    expect(useCartStore.getState()).toMatchObject({ error: 'offline', isLoading: false })
  })

  it('uses safe defaults for a partial cart and returns null for a missing product', () => {
    useCartStore.getState().setCart({ items: [item] })
    expect(useCartStore.getState()).toMatchObject({ itemCount: 0, subtotal: 0, totalAmount: 0, unavailableIds: [] })
    expect(useCartStore.getState().getItemByProductId('missing')).toBeNull()
    useCartStore.getState().setCart(null)
    expect(useCartStore.getState().items).toEqual([item])
  })

  it('adds a product and reconciles cart state with the server', async () => {
    mocks.addToCart.mockResolvedValue({ data: cart })
    await useCartStore.getState().addItem('product-1', 2)
    expect(mocks.addToCart).toHaveBeenCalledWith('product-1', 2)
    expect(useCartStore.getState()).toMatchObject({ itemCount: 2, isLoading: false })
  })

  it('reports an add failure and clears loading', async () => {
    mocks.addToCart.mockRejectedValue(new Error('Out of stock'))
    await useCartStore.getState().addItem('product-1')
    expect(useCartStore.getState().items).toEqual([])
    expect(useCartStore.getState().isLoading).toBe(false)
    expect(mocks.toastError).toHaveBeenCalledWith('Out of stock', expect.any(Object))
  })

  it('reconciles a successful quantity change with the server', async () => {
    useCartStore.getState().setCart(cart)
    const changed = { ...cart, items: [{ ...item, quantity: 3 }], itemCount: 3 }
    mocks.updateItem.mockResolvedValue({ data: changed })
    mocks.getCart.mockResolvedValue({ data: changed })
    await useCartStore.getState().updateQuantity('line-1', 3)
    expect(mocks.updateItem).toHaveBeenCalledWith('line-1', 3)
    expect(useCartStore.getState()).toMatchObject({ itemCount: 3, isLoading: false })
    expect(useCartStore.getState().items[0].quantity).toBe(3)
  })

  it('optimistically updates quantity, then rolls back when the request fails', async () => {
    useCartStore.getState().setCart(cart)
    let rejectUpdate
    mocks.updateItem.mockReturnValue(new Promise((_, reject) => { rejectUpdate = reject }))
    const pending = useCartStore.getState().updateQuantity('line-1', 3)
    expect(useCartStore.getState().items[0].quantity).toBe(3)
    rejectUpdate(new Error('stock changed'))
    await pending
    expect(useCartStore.getState().items[0].quantity).toBe(2)
    expect(useCartStore.getState().isLoading).toBe(false)
    expect(mocks.toastError).toHaveBeenCalledWith('stock changed', expect.any(Object))
  })

  it('waits for removal when quantity reaches zero', async () => {
    useCartStore.getState().setCart(cart)
    let finishRemove
    mocks.removeItem.mockReturnValue(new Promise((resolve) => { finishRemove = resolve }))
    let settled = false
    const pending = useCartStore.getState().updateQuantity('line-1', 0).then(() => { settled = true })
    expect(mocks.updateItem).not.toHaveBeenCalled()
    expect(mocks.removeItem).toHaveBeenCalledWith('line-1')
    expect(settled).toBe(false)
    finishRemove({ data: { ...cart, items: [], itemCount: 0 } })
    await pending
    expect(settled).toBe(true)
    expect(useCartStore.getState().isLoading).toBe(false)
  })

  it('restores a removed item when the API fails', async () => {
    useCartStore.getState().setCart(cart)
    mocks.removeItem.mockRejectedValue(new Error('remove failed'))
    await useCartStore.getState().removeItem('line-1')
    expect(useCartStore.getState().items).toEqual([item])
    expect(useCartStore.getState().isLoading).toBe(false)
  })

  it('removes an item and refreshes the cart after server success', async () => {
    useCartStore.getState().setCart(cart)
    const empty = { ...cart, items: [], itemCount: 0, totalAmount: 0 }
    mocks.removeItem.mockResolvedValue({ data: empty })
    mocks.getCart.mockResolvedValue({ data: empty })
    await useCartStore.getState().removeItem('line-1')
    expect(useCartStore.getState()).toMatchObject({ items: [], itemCount: 0, isLoading: false })
  })

  it('clears the cart only after the server confirms it', async () => {
    useCartStore.getState().setCart(cart)
    useCartStore.setState({ suggestions: [{ id: 'stale' }] })
    mocks.clearCart.mockResolvedValue({})
    await useCartStore.getState().clearCart()
    expect(useCartStore.getState()).toMatchObject({ items: [], itemCount: 0, totalAmount: 0, suggestions: [], isLoading: false })
  })

  it('restores the cart if clearing fails', async () => {
    useCartStore.getState().setCart(cart)
    mocks.clearCart.mockRejectedValue(new Error('offline'))
    await useCartStore.getState().clearCart()
    expect(useCartStore.getState()).toMatchObject({ items: [item], itemCount: 2, totalAmount: 230, isLoading: false })
    expect(mocks.toastError).toHaveBeenCalledWith('offline', expect.any(Object))
  })

  it('skips availability requests for an empty cart and clears stale unavailable items', async () => {
    useCartStore.setState({ unavailableIds: ['old'] })
    await useCartStore.getState().checkCartAvailability()
    expect(useCartStore.getState().unavailableIds).toEqual([])
    expect(mocks.checkAvailability).not.toHaveBeenCalled()
  })

  it('marks items unavailable without an address instead of crashing', async () => {
    useCartStore.getState().setCart(cart)
    await useCartStore.getState().checkCartAvailability()
    expect(useCartStore.getState().unavailableIds).toEqual(['product-1'])
    expect(mocks.checkAvailability).not.toHaveBeenCalled()
  })

  it('checks availability against the selected kitchen', async () => {
    useCartStore.getState().setCart(cart)
    mocks.address.selectedAddress = { type: 'saved', kitchenId: 'kitchen-1' }
    mocks.checkAvailability.mockResolvedValue({ eta: 20, unavailable: [{ productId: 'product-1' }] })
    await useCartStore.getState().checkCartAvailability()
    expect(mocks.checkAvailability).toHaveBeenCalledWith('kitchen-1', [{ productId: 'product-1', quantity: 2 }], mocks.address.selectedAddress)
    expect(useCartStore.getState()).toMatchObject({ eta: 20, unavailableIds: ['product-1'] })
  })

  it('checks current-location availability using the nearby kitchen', async () => {
    useCartStore.getState().setCart(cart)
    mocks.address.selectedAddress = { type: 'current_location', coords: { lat: 1, lng: 2 } }
    mocks.product.kitchen = { id: 'nearby-kitchen' }
    mocks.checkAvailability.mockResolvedValue({ unavailable: [] })
    await useCartStore.getState().checkCartAvailability()
    expect(mocks.checkAvailability).toHaveBeenCalledWith('nearby-kitchen', [{ productId: 'product-1', quantity: 2 }], mocks.address.selectedAddress)
    expect(useCartStore.getState().unavailableIds).toEqual([])
  })

  it('clears stale availability results after a failed availability request', async () => {
    useCartStore.getState().setCart(cart)
    useCartStore.setState({ unavailableIds: ['old'] })
    mocks.address.selectedAddress = { type: 'saved', kitchenId: 'kitchen-1' }
    mocks.checkAvailability.mockRejectedValue(new Error('offline'))
    await useCartStore.getState().checkCartAvailability()
    expect(useCartStore.getState().unavailableIds).toEqual([])
  })

  it('applies a valid coupon and refreshes server totals', async () => {
    mocks.address.selectedAddress = { type: 'saved', kitchenId: 'kitchen-1' }
    mocks.applyCoupon.mockResolvedValue({ response: { valid: true } })
    mocks.getCart.mockResolvedValue({ data: { ...cart, couponDiscount: 25, totalAmount: 205 } })
    expect(await useCartStore.getState().applyCoupon('SAVE25')).toEqual({ success: true })
    expect(mocks.applyCoupon).toHaveBeenCalledWith('SAVE25', 'kitchen-1')
    expect(useCartStore.getState()).toMatchObject({ couponDiscount: 25, totalAmount: 205, isApplyingCoupon: false })
  })

  it('returns the coupon rejection and resets its loading state', async () => {
    mocks.address.selectedAddress = { type: 'saved', kitchenId: 'kitchen-1' }
    mocks.applyCoupon.mockResolvedValue({ response: { valid: false, message: 'Expired coupon' } })
    expect(await useCartStore.getState().applyCoupon('OLD')).toEqual({ error: 'Expired coupon' })
    expect(useCartStore.getState()).toMatchObject({ couponError: 'Expired coupon', isApplyingCoupon: false, applyingCouponCode: null })
  })

  it('applies a coupon with the nearby kitchen for current location', async () => {
    mocks.address.selectedAddress = { type: 'current_location' }
    mocks.product.kitchen = { id: 'nearby-kitchen' }
    mocks.applyCoupon.mockResolvedValue({ response: { valid: true } })
    await useCartStore.getState().applyCoupon('SAVE')
    expect(mocks.applyCoupon).toHaveBeenCalledWith('SAVE', 'nearby-kitchen')
  })

  it('reports a coupon API failure and resets its loading state', async () => {
    mocks.address.selectedAddress = { type: 'saved', kitchenId: 'kitchen-1' }
    mocks.applyCoupon.mockRejectedValue(new Error('offline'))
    expect(await useCartStore.getState().applyCoupon('SAVE')).toEqual({ error: 'Failed to apply coupon' })
    expect(useCartStore.getState()).toMatchObject({ couponError: 'Failed to apply coupon', isApplyingCoupon: false, applyingCouponCode: null })
  })

  it('does not crash when applying a coupon without a selected address', async () => {
    const result = await useCartStore.getState().applyCoupon('SAVE')
    expect(result).toEqual({ error: 'Select a delivery address to use a coupon' })
    expect(useCartStore.getState().isApplyingCoupon).toBe(false)
    expect(mocks.applyCoupon).not.toHaveBeenCalled()
  })

  it('removes a coupon and refreshes the cart', async () => {
    mocks.removeCoupon.mockResolvedValue({})
    await useCartStore.getState().removeCoupon()
    expect(mocks.removeCoupon).toHaveBeenCalledOnce()
    expect(mocks.getCart).toHaveBeenCalledOnce()
    expect(useCartStore.getState().isLoading).toBe(false)
  })

  it('clears loading after removing a coupon fails', async () => {
    mocks.removeCoupon.mockRejectedValue(new Error('offline'))
    await useCartStore.getState().removeCoupon()
    expect(useCartStore.getState().isLoading).toBe(false)
    expect(mocks.getCart).not.toHaveBeenCalled()
    expect(mocks.toastError).toHaveBeenCalledWith('offline', expect.any(Object))
  })

  it('clears stale suggestions when fetching suggestions fails', async () => {
    useCartStore.setState({ suggestions: [{ id: 'stale' }] })
    mocks.getSuggestedItems.mockRejectedValue(new Error('offline'))
    await useCartStore.getState().fetchProductSuggestion()
    expect(useCartStore.getState()).toMatchObject({ suggestions: [], isSuggestionsLoading: false })
  })
})
