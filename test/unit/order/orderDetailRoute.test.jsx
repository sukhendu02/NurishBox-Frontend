import { expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import OrderDetailRoute from '../../../src/pages/order/OrderDetailRoute'

const mocks = vi.hoisted(() => ({ getOrderDetail: vi.fn() }))
vi.mock('../../../src/api/order.api', () => ({ getOrderDetail: mocks.getOrderDetail }))

function renderRoute() {
  return render(<MemoryRouter initialEntries={['/account/orders/order-1']}><Routes>
    <Route path="/account/orders/:orderId" element={<OrderDetailRoute />} />
  </Routes></MemoryRouter>)
}

it('loads an order and maps API fields into the detail cards', async () => {
  mocks.getOrderDetail.mockResolvedValueOnce({ success: true, data: {
    id: 'order-1', orderNumber: 'NB-1001', status: 'DELIVERED',
    createdAt: '2026-12-05T08:00:00Z', subtotal: '190.00', deliveryFee: '0.00',
    taxAmt: '10.00', totalAmt: '200.00', couponDiscountAmount: '0.00',
    items: [{ id: 'item-1', productName: 'Meal Bowl', quantity: 1,
      unitPrice: '190.00', totalPrice: '190.00' }],
    payment: { method: 'RAZORPAY', status: 'PAID', paidAt: '2026-12-05T08:02:00Z' },
    address: { receiversName: 'Asha', receiversPhone: '9999999999',
      line1: '12 Market Road', city: 'Delhi', pincode: '110001' },
  } })

  renderRoute()
  expect(screen.getByRole('status')).toHaveTextContent('Loading order details')
  expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true')
  expect(screen.getByRole('heading', { name: 'Order Details' })).toBeInTheDocument()
  expect(await screen.findByText('Meal Bowl')).toBeInTheDocument()
  expect(screen.getByText('Asha')).toBeInTheDocument()
  expect(screen.getByText(/12 Market Road, Delhi, 110001/)).toBeInTheDocument()
  expect(screen.getByText('RAZORPAY')).toBeInTheDocument()
  expect(mocks.getOrderDetail).toHaveBeenCalledWith('order-1')
})

it('shows a useful error when the order cannot be loaded', async () => {
  mocks.getOrderDetail.mockResolvedValueOnce({ success: false, error: { message: 'Order not found' } })
  renderRoute()
  expect(await screen.findByRole('alert')).toHaveTextContent('Order not found')
  expect(screen.getByRole('button', { name: 'Back to orders' })).toBeInTheDocument()
})

it('shows cancellation and refund data returned by the order API', async () => {
  mocks.getOrderDetail.mockResolvedValueOnce({ success: true, data: {
    id: 'order-1', orderNumber: 'NB-1001', status: 'CANCELLED',
    totalAmt: '200.00', cancellationReason: 'Kitchen unavailable',
    items: [], payment: { method: 'RAZORPAY', status: 'REFUND_PENDING' },
    refunds: [{ id: 'refund-1', amount: '200.00', status: 'PENDING', reason: 'ORDER_CANCELLED' }],
  } })

  renderRoute()
  expect(await screen.findByText('Kitchen unavailable')).toBeInTheDocument()
  expect(screen.getByText('Refund pending')).toBeInTheDocument()
})

it('shows an existing rating instead of another review action', async () => {
  mocks.getOrderDetail.mockResolvedValueOnce({ success: true, data: {
    id: 'order-1', orderNumber: 'NB-1001', status: 'DELIVERED',
    isReviewed: true, rating: 4, items: [], totalAmt: '200.00',
  } })
  renderRoute()
  expect(await screen.findAllByText('Your feedback')).toHaveLength(2)
  expect(screen.queryByRole('button', { name: 'Rate Order' })).not.toBeInTheDocument()
})

it('offers a review for an unreviewed refunded order', async () => {
  mocks.getOrderDetail.mockResolvedValueOnce({ success: true, data: {
    id: 'order-1', orderNumber: 'NB-1001', status: 'REFUNDED',
    isReviewed: false, items: [], totalAmt: '200.00',
  } })
  renderRoute()
  expect(await screen.findAllByRole('button', { name: 'Rate Order' })).toHaveLength(2)
})
