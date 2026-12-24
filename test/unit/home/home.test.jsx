import { beforeEach, afterEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import Home from '../../../src/pages/Home'

const mocks = vi.hoisted(() => ({
  product: {},
  cart: { items: [], addItem: vi.fn(), updateQuantity: vi.fn(), removeItem: vi.fn() },
  fetchProducts: vi.fn(),
  loadMore: vi.fn(),
  setFilter: vi.fn(),
  resetFilters: vi.fn(),
}))

vi.mock('../../../src/store/productStore', () => ({ useProductStore: () => mocks.product }))
vi.mock('../../../src/store/cartStore', () => ({ default: (selector) => selector(mocks.cart) }))

let observerCallback
const observe = vi.fn()
const disconnect = vi.fn()

beforeEach(() => {
  mocks.product = {
    products: [], total: 0, isLoading: false, isFetchingMore: false, hasNext: false,
    filters: { category: 'All Items', type: '', sortBy: '', discounted: '' },
    fetchProducts: mocks.fetchProducts, loadMore: mocks.loadMore,
    setFilter: mocks.setFilter, resetFilters: mocks.resetFilters,
    status: 'serviceable', canOrder: true, message: '',
  }
  mocks.cart.items = []
  Object.values(mocks).forEach((value) => {
    if (typeof value === 'function') value.mockReset()
  })
  mocks.cart.addItem.mockReset()
  mocks.cart.updateQuantity.mockReset()
  mocks.cart.removeItem.mockReset()
  observe.mockReset()
  disconnect.mockReset()
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback) { observerCallback = callback }
    observe = observe
    disconnect = disconnect
  })
})

afterEach(() => vi.unstubAllGlobals())

const meal = {
  id: 'meal-1', name: 'Protein Bowl', category: 'BOWLS', type: 'VEG',
  description: 'A balanced meal', basePrice: '250', discountPrice: '200',
  caloriesKcal: 400, proteinG: '30', carbsG: '40', fatG: '10',
  inventory: [{ quantity: 4, isAvailable: true }],
}

const renderHome = () => render(<MemoryRouter><Home /></MemoryRouter>)

it('loads products and shows the loading skeleton', () => {
  mocks.product.isLoading = true
  renderHome()
  expect(mocks.fetchProducts).toHaveBeenCalledOnce()
  expect(screen.getByRole('heading', { name: 'Featured Meals' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'View details for Protein Bowl' })).not.toBeInTheDocument()
})

it('renders product data and adds an available meal to the cart', () => {
  mocks.product.products = [meal]
  mocks.product.total = 1
  renderHome()
  const card = screen.getByRole('button', { name: 'View details for Protein Bowl' })
  expect(screen.getByText('1 item matched')).toBeInTheDocument()
  expect(within(card).getByText('Protein Bowl')).toBeInTheDocument()
  expect(within(card).getByText('30g')).toBeInTheDocument()
  fireEvent.click(within(card).getByRole('button', { name: 'Add' }))
  expect(mocks.cart.addItem).toHaveBeenCalledWith('meal-1', 1)
})

it('blocks adding when the kitchen cannot accept orders', () => {
  mocks.product.products = [meal]
  mocks.product.canOrder = false
  mocks.product.message = 'Kitchen closed'
  renderHome()
  const card = screen.getByRole('button', { name: 'View details for Protein Bowl' })
  expect(within(card).getByRole('button', { name: 'Kitchen closed' })).toBeDisabled()
  expect(mocks.cart.addItem).not.toHaveBeenCalled()
})

it('opens product details from the card and keeps cart actions available in the popup', () => {
  mocks.product.products = [meal]
  const { rerender } = renderHome()
  fireEvent.click(screen.getByRole('button', { name: 'View details for Protein Bowl' }))

  const popup = screen.getByRole('dialog', { name: 'Protein Bowl' })
  expect(within(popup).getByText('A balanced meal')).toBeInTheDocument()
  expect(within(popup).getByRole('heading', { name: 'Nutrition' })).toBeInTheDocument()
  expect(within(popup).getByText('20% off')).toBeInTheDocument()
  fireEvent.click(within(popup).getByRole('button', { name: 'Add to Cart' }))
  expect(mocks.cart.addItem).toHaveBeenCalledWith('meal-1', 1)

  mocks.cart.items = [{ id: 'cart-item', product: meal, quantity: 2 }]
  rerender(<MemoryRouter><Home /></MemoryRouter>)
  fireEvent.click(within(popup).getByRole('button', { name: 'Increase quantity' }))
  fireEvent.click(within(popup).getByRole('button', { name: 'Decrease quantity' }))
  expect(mocks.cart.updateQuantity).toHaveBeenCalledWith('cart-item', 3)
  expect(mocks.cart.updateQuantity).toHaveBeenCalledWith('cart-item', 1)

  mocks.product.canOrder = false
  mocks.product.message = 'Kitchen closed'
  rerender(<MemoryRouter><Home /></MemoryRouter>)
  expect(within(popup).getByRole('button', { name: 'Kitchen closed' })).toBeDisabled()
})

it('applies category, food type, sort, and discount filters', () => {
  renderHome()
  fireEvent.click(screen.getAllByRole('button', { name: 'Bowls' })[0])
  expect(mocks.setFilter).toHaveBeenCalledWith('category', 'Bowls')
  fireEvent.click(screen.getByRole('button', { name: 'Veg Only' }))
  expect(mocks.setFilter).toHaveBeenCalledWith('type', 'veg')
  fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: 'price_asc' } })
  expect(mocks.setFilter).toHaveBeenCalledWith('sortBy', 'price_asc')
  fireEvent.click(screen.getAllByRole('checkbox')[0])
  expect(mocks.setFilter).toHaveBeenCalledWith('discounted', 'true')
})

it('shows an empty filtered result and allows resetting filters', () => {
  mocks.product.filters.category = 'Bowls'
  renderHome()
  expect(screen.getByText('No meals found')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Reset Filters' }))
  expect(mocks.resetFilters).toHaveBeenCalledOnce()
})

it('loads another page only when more products are available', () => {
  mocks.product.products = [meal]
  mocks.product.hasNext = true
  const { rerender } = renderHome()
  observerCallback([{ isIntersecting: true }])
  expect(mocks.loadMore).toHaveBeenCalledOnce()
  mocks.product.isFetchingMore = true
  rerender(<MemoryRouter><Home /></MemoryRouter>)
  observerCallback([{ isIntersecting: true }])
  expect(mocks.loadMore).toHaveBeenCalledOnce()
  expect(disconnect).toHaveBeenCalled()
})
