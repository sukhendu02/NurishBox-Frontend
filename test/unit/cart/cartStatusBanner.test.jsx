import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { CartStatusBanner } from '../../../src/components/cart/CartStatusBanner'

const mocks = vi.hoisted(() => ({
  cart: { unavailableIds: [] },
  address: { selectedAddress: null },
  product: { status: 'serviceable', canOrder: true, message: '' },
  navigate: vi.fn(),
}))
vi.mock('../../../src/store/cartStore', () => ({ default: (select) => select(mocks.cart) }))
vi.mock('../../../src/store/addressStrore', () => ({ default: (select) => select(mocks.address) }))
vi.mock('../../../src/store/productStore', () => ({ useProductStore: () => mocks.product }))
vi.mock('react-router-dom', () => ({ useNavigate: () => mocks.navigate }))

beforeEach(() => {
  mocks.cart.unavailableIds = []
  mocks.address.selectedAddress = null
  mocks.product.status = 'serviceable'
  mocks.product.canOrder = true
  mocks.product.message = ''
  mocks.navigate.mockReset()
})

describe('cart status banner', () => {
  it('prompts for a saved address and opens address management', () => {
    render(<CartStatusBanner />)
    expect(screen.getByText('Add a delivery address')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Add Address' }))
    expect(mocks.navigate).toHaveBeenCalledWith('/account/manage-address')
  })

  it('treats current location as requiring a saved delivery address', () => {
    mocks.address.selectedAddress = { type: 'current_location' }
    render(<CartStatusBanner />)
    expect(screen.getByText('Add a delivery address')).toBeInTheDocument()
  })

  it('shows an unserviceable address before item availability', () => {
    mocks.address.selectedAddress = { type: 'saved' }
    mocks.product.status = 'not_serviceable'
    mocks.cart.unavailableIds = ['product-1']
    render(<CartStatusBanner />)
    expect(screen.getByText('Not serviceable at this location')).toBeInTheDocument()
    expect(screen.queryByText('Some items are unavailable at this location')).not.toBeInTheDocument()
  })

  it('shows the kitchen closure message', () => {
    mocks.address.selectedAddress = { type: 'saved' }
    mocks.product.status = 'not_accepting'
    mocks.product.message = 'Closed for the day'
    render(<CartStatusBanner />)
    expect(screen.getByText('Closed for the day')).toBeInTheDocument()
  })

  it.each([
    [['product-1'], '1 item is not available. Remove them to place your order.'],
    [['product-1', 'product-2'], '2 items are not available. Remove them to place your order.'],
  ])('reports unavailable cart products', (ids, message) => {
    mocks.address.selectedAddress = { type: 'saved' }
    mocks.cart.unavailableIds = ids
    render(<CartStatusBanner />)
    expect(screen.getByText(message)).toBeInTheDocument()
  })

  it('shows no warning when the cart is orderable', () => {
    mocks.address.selectedAddress = { type: 'saved' }
    const { container } = render(<CartStatusBanner />)
    expect(container).toBeEmptyDOMElement()
  })
})
