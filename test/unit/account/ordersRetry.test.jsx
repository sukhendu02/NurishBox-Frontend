import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import Orders from '../../../src/pages/account/Orders'

const mocks = vi.hoisted(() => ({
  orders: [], fetchMyOrders: vi.fn(), fetchProfile: vi.fn(),
  retryPayment: vi.fn(), releaseRetryPayment: vi.fn(), verifyPayment: vi.fn(), loadCheckout: vi.fn(),
  cancelOrder: vi.fn(),
  checkoutOptions: null, open: vi.fn(),
}))

vi.mock('../../../src/store/userStore', () => {
  const state = () => ({
    orders: mocks.orders, ordersPage: 1, ordersHasNext: false,
    isFetchingOrders: false, fetchMyOrders: mocks.fetchMyOrders,
  })
  const store = selector => selector(state())
  store.getState = () => ({ ...state(), profile: null, fetchProfile: mocks.fetchProfile })
  return { default: store }
})
vi.mock('../../../src/store/authStore', () => ({
  default: { getState: () => ({ user: { phone: '9876543210', name: 'Asha' } }) },
}))
vi.mock('../../../src/api/order.api', () => ({
  retryPayment: mocks.retryPayment, releaseRetryPayment: mocks.releaseRetryPayment,
  verifyPayment: mocks.verifyPayment, cancelOrder: mocks.cancelOrder,
}))
vi.mock('../../../src/utils/loadRazorpayCheckout', () => ({ loadRazorpayCheckout: mocks.loadCheckout }))
vi.mock('../../../src/api/user.api', () => ({ submitOrderReview: vi.fn() }))
vi.mock('../../../src/pages/account/RateOrderPopup', () => ({ default: () => null }))

function CurrentPath() {
  return <span>{useLocation().pathname}</span>
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.orders = [{
    id: 'order-1', orderNumber: 'NB-1', status: 'PENDING', paymentMethod: 'RAZORPAY',
    paymentStatus: 'FAILED', canRetryPayment: true,
    paymentExpiresAt: new Date(Date.now() + 120000).toISOString(),
    createdAt: new Date().toISOString(), totalAmt: 100, items: [],
  }]
  mocks.checkoutOptions = null
  mocks.retryPayment.mockResolvedValue({ success: true, data: {
    keyId: 'rzp_test', amount: 100, currency: 'INR', razorpayOrderId: 'rzp-order',
    retryLeaseUntil: '2026-12-05T13:00:30.000Z',
    order: { id: 'order-1', orderNumber: 'NB-1' },
  } })
  mocks.verifyPayment.mockResolvedValue({ success: true, data: { status: 'PLACED' } })
  mocks.releaseRetryPayment.mockResolvedValue({ success: true, data: { released: true } })
  mocks.loadCheckout.mockResolvedValue(class {
    constructor(options) { mocks.checkoutOptions = options }
    on() {}
    open() { mocks.open() }
  })
  globalThis.IntersectionObserver = class {
    observe() {}
    disconnect() {}
  }
})

it('retries the existing order and confirms only after server verification', async () => {
  render(<MemoryRouter><Orders /></MemoryRouter>)
  expect(screen.getByText('Payment Failed')).toBeInTheDocument()
  expect(screen.getByText(/Payment window closes in/)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Retry Payment' }))
  await waitFor(() => expect(mocks.open).toHaveBeenCalledOnce())
  expect(mocks.retryPayment).toHaveBeenCalledWith('order-1')
  expect(mocks.checkoutOptions.order_id).toBe('rzp-order')
  expect(mocks.checkoutOptions.amount).toBe(10000)
  expect(mocks.verifyPayment).not.toHaveBeenCalled()

  await mocks.checkoutOptions.handler({
    razorpay_order_id: 'rzp-order', razorpay_payment_id: 'rzp-payment', razorpay_signature: 'signature',
  })
  expect(mocks.verifyPayment).toHaveBeenCalledWith({
    orderId: 'order-1', razorpayOrderId: 'rzp-order',
    razorpayPaymentId: 'rzp-payment', razorpaySignature: 'signature',
  })
  await waitFor(() => expect(screen.getByText('Payment confirmed.')).toBeInTheDocument())
})

it('hides retry after the server declines or the deadline passes', () => {
  mocks.orders[0].canRetryPayment = false
  render(<MemoryRouter><Orders /></MemoryRouter>)
  expect(screen.queryByRole('button', { name: 'Retry Payment' })).not.toBeInTheDocument()
})

it('hides retry after the deadline even if an old server response allowed it', () => {
  mocks.orders[0].paymentExpiresAt = new Date(Date.now() - 1000).toISOString()
  render(<MemoryRouter><Orders /></MemoryRouter>)
  expect(screen.queryByRole('button', { name: 'Retry Payment' })).not.toBeInTheDocument()
  expect(screen.getByText(/Payment window ended/)).toBeInTheDocument()
})

it('releases the lease when checkout closes so retry can return', async () => {
  render(<MemoryRouter><Orders /></MemoryRouter>)
  fireEvent.click(screen.getByRole('button', { name: 'Retry Payment' }))
  await waitFor(() => expect(mocks.open).toHaveBeenCalledOnce())
  expect(screen.getByRole('button', { name: 'Opening…' })).toBeDisabled()
  await mocks.checkoutOptions.modal.ondismiss()
  expect(mocks.releaseRetryPayment).toHaveBeenCalledWith('order-1', '2026-12-05T13:00:30.000Z')
  await waitFor(() => expect(screen.getByRole('button', { name: 'Retry Payment' })).toBeEnabled())
  expect(mocks.fetchMyOrders).toHaveBeenCalled()
})

it('releases the lease if Razorpay checkout fails to open', async () => {
  mocks.open.mockImplementationOnce(() => { throw new Error('Checkout could not open') })
  render(<MemoryRouter><Orders /></MemoryRouter>)
  fireEvent.click(screen.getByRole('button', { name: 'Retry Payment' }))
  await waitFor(() => expect(mocks.releaseRetryPayment).toHaveBeenCalledWith(
    'order-1', '2026-12-05T13:00:30.000Z'))
  expect(screen.getByText('Checkout could not open')).toBeInTheDocument()
  expect(mocks.verifyPayment).not.toHaveBeenCalled()
})

it('does not release a lease when the server rejects retry before granting one', async () => {
  mocks.retryPayment.mockRejectedValueOnce({ response: { data: { error: { message: 'Payment is still being verified' } } } })
  render(<MemoryRouter><Orders /></MemoryRouter>)
  fireEvent.click(screen.getByRole('button', { name: 'Retry Payment' }))
  await waitFor(() => expect(screen.getByText('Payment is still being verified')).toBeInTheDocument())
  expect(mocks.releaseRetryPayment).not.toHaveBeenCalled()
  expect(mocks.open).not.toHaveBeenCalled()
})

it('shows View Order only for delivered, cancelled, and refunded orders', () => {
  mocks.orders = ['DELIVERED', 'CANCELLED', 'REFUNDED', 'CONFIRMED', 'PENDING'].map((status, index) => ({
    id: `order-${index}`, orderNumber: `NB-${index}`, status,
    createdAt: new Date().toISOString(), totalAmt: 100, items: [],
  }))

  render(<MemoryRouter><Routes>
    <Route path="/" element={<Orders />} />
    <Route path="/account/orders/:orderId" element={<CurrentPath />} />
  </Routes></MemoryRouter>)

  expect(screen.getAllByRole('button', { name: 'View Order' })).toHaveLength(3)
  expect(screen.getByRole('button', { name: 'Track Order' })).toBeInTheDocument()
  fireEvent.click(screen.getAllByRole('button', { name: 'View Order' })[1])
  expect(screen.getByText('/account/orders/order-1')).toBeInTheDocument()
})

it('uses grey chips for refund payment states while keeping ordinary cancellation red', () => {
  mocks.orders = [
    { id: 'pending', orderNumber: 'NB-1', status: 'CANCELLED', paymentMethod: 'RAZORPAY',
      paymentStatus: 'REFUND_PENDING', totalAmt: 100, items: [] },
    { id: 'failed', orderNumber: 'NB-2', status: 'CANCELLED', paymentMethod: 'RAZORPAY',
      paymentStatus: 'REFUND_FAILED', totalAmt: 100, items: [] },
    { id: 'refunded', orderNumber: 'NB-3', status: 'CANCELLED', paymentMethod: 'RAZORPAY',
      paymentStatus: 'REFUNDED', totalAmt: 100, items: [] },
    { id: 'cancelled', orderNumber: 'NB-4', status: 'CANCELLED', paymentMethod: 'COD',
      paymentStatus: 'CANCELLED', totalAmt: 100, items: [] },
  ]
  render(<MemoryRouter><Orders /></MemoryRouter>)
  for (const label of ['Refund Processing', 'Refund Pending Resolution', 'Refunded']) {
    expect(screen.getByText(label)).toHaveClass('bg-gray-100', 'text-gray-600')
  }
  expect(screen.getByText('Cancelled', { exact: true })).toHaveClass('bg-red-50', 'text-red-700')
})

it('does not offer Rate Order again after an order was reviewed', () => {
  mocks.orders = [{
    id: 'order-1', orderNumber: 'NB-1', status: 'DELIVERED', isReviewed: true,
    createdAt: new Date().toISOString(), totalAmt: 100, items: [],
  }]
  render(<MemoryRouter><Orders /></MemoryRouter>)
  expect(screen.getByRole('button', { name: 'View Order' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Rate Order' })).not.toBeInTheDocument()
})

it('offers Rate Order for unreviewed delivered and refunded orders only', () => {
  mocks.orders = ['DELIVERED', 'REFUNDED', 'CANCELLED', 'PLACED'].map((status, index) => ({
    id: `order-${index}`, orderNumber: `NB-${index}`, status, isReviewed: false,
    createdAt: new Date().toISOString(), totalAmt: 100, items: [],
  }))
  render(<MemoryRouter><Orders /></MemoryRouter>)
  expect(screen.getAllByRole('button', { name: 'Rate Order' })).toHaveLength(2)
})

it('shows item stars beside product names and the shared review after all products', () => {
  mocks.orders = [{
    id: 'order-1', orderNumber: 'NB-1', status: 'DELIVERED', isReviewed: true,
    createdAt: new Date().toISOString(), totalAmt: 300,
    items: [
      { id: 'item-1', productName: 'Meal Bowl', productImage: '/meal-bowl.jpg', quantity: 1, totalPrice: 100,
        review: { rating: 4, review: 'Fresh and tasty' } },
      { id: 'item-2', productName: 'Fruit Cup', quantity: 1, totalPrice: 100,
        review: { rating: 5, review: 'Fresh and tasty' } },
      { id: 'item-3', productName: 'Soup', quantity: 1, totalPrice: 100, review: null },
    ],
  }]
  render(<MemoryRouter><Orders /></MemoryRouter>)

  expect(screen.getByText('Meal Bowl')).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Meal Bowl' })).toHaveAttribute('src', '/meal-bowl.jpg')
  expect(screen.getByText('Fruit Cup')).toBeInTheDocument()
  expect(screen.getByLabelText('4 out of 5 stars')).toBeInTheDocument()
  expect(screen.getByLabelText('5 out of 5 stars')).toBeInTheDocument()
  expect(screen.getAllByLabelText(/out of 5 stars/)).toHaveLength(2)
  expect(screen.getByText('Your review')).toBeInTheDocument()
  expect(screen.getAllByText('Fresh and tasty')).toHaveLength(1)
  expect(screen.getByText('Soup').compareDocumentPosition(screen.getByText('Fresh and tasty'))
    & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
})

it('shows the cancellation timer in the button and asks for confirmation before calling the API', async () => {
  mocks.orders = [{
    id: 'order-1', orderNumber: 'NB-1', status: 'PREPARING', canCancel: true,
    cancelBefore: new Date(Date.now() + 90_000).toISOString(),
    placedAt: new Date().toISOString(), totalAmt: 100, items: [],
  }]
  mocks.cancelOrder.mockResolvedValue({ success: true, data: { status: 'CANCELLED' } })
  render(<MemoryRouter><Orders /></MemoryRouter>)

  const cancelButton = screen.getByRole('button', { name: /Cancel Order · 1:/ })
  expect(cancelButton).toHaveClass('bg-red-600')
  fireEvent.click(cancelButton)
  expect(mocks.cancelOrder).not.toHaveBeenCalled()
  expect(screen.getByRole('dialog')).toBeInTheDocument()
  expect(screen.getByText('Cancel order #NB-1?')).toBeInTheDocument()
  const dialog = within(screen.getByRole('dialog'))
  expect(dialog.getByRole('button', { name: 'Keep Order' })).toHaveClass('bg-brand-primary')
  const confirmButton = dialog.getByRole('button', { name: /Cancel Order ·/ })
  expect(confirmButton).toHaveClass('bg-red-600')
  fireEvent.click(confirmButton)
  await waitFor(() => expect(mocks.cancelOrder).toHaveBeenCalledWith('order-1'))
  await waitFor(() => expect(screen.queryByRole('button', { name: /Cancel Order ·/ })).not.toBeInTheDocument())
  expect(mocks.fetchMyOrders).toHaveBeenCalled()
})

it('hides cancellation after the deadline or when server eligibility is false', () => {
  mocks.orders = [
    { id: 'expired', orderNumber: 'NB-1', status: 'PLACED', canCancel: true,
      cancelBefore: new Date(Date.now() - 1000).toISOString(), totalAmt: 100, items: [] },
    { id: 'picked-up', orderNumber: 'NB-2', status: 'PREPARING', canCancel: false,
      cancelBefore: new Date(Date.now() + 60_000).toISOString(), totalAmt: 100, items: [] },
  ]
  render(<MemoryRouter><Orders /></MemoryRouter>)
  expect(screen.queryByRole('button', { name: /Cancel Order ·/ })).not.toBeInTheDocument()
})

it('keeps the confirmation open and shows a server cancellation error', async () => {
  mocks.orders = [{ id: 'order-1', orderNumber: 'NB-1', status: 'PLACED', canCancel: true,
    cancelBefore: new Date(Date.now() + 60_000).toISOString(), totalAmt: 100, items: [] }]
  mocks.cancelOrder.mockRejectedValue({ response: { data: { error: { message: 'Order has already been picked up' } } } })
  render(<MemoryRouter><Orders /></MemoryRouter>)
  fireEvent.click(screen.getByRole('button', { name: /Cancel Order ·/ }))
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Cancel Order ·/ }))
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Order has already been picked up'))
  expect(mocks.fetchMyOrders).toHaveBeenCalled()
})
