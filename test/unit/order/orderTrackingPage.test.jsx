import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import OrderTrackingPage from '../../../src/pages/OrderTrackingPage'

const { getOrderDetail, useOrderTracking } = vi.hoisted(() => ({
  getOrderDetail: vi.fn(),
  useOrderTracking: vi.fn(),
}))

vi.mock('../../../src/api/order.api', () => ({ getOrderDetail }))
vi.mock('../../../src/store/orderTracking', () => ({ useOrderTracking }))

const order = {
  id: 'order-1',
  orderNumber: 'NB-123',
  status: 'PREPARING',
  subtotal: '250.00',
  deliveryFee: '30.00',
  discountAmt: '20.00',
  totalAmt: '260.00',
  payment: { status: 'PAID' },
  address: { label: 'Home', line1: '12 Main Road', city: 'Pune', pincode: '411001' },
  items: [{ id: 'item-1', productName: 'Healthy Bowl', quantity: 2, totalPrice: '250.00' }],
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/account/orders/track/order-1']}>
      <Routes>
        <Route path="/account/orders/track/:orderId" element={<OrderTrackingPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  getOrderDetail.mockReset()
  useOrderTracking.mockReset()
  useOrderTracking.mockReturnValue(null)
  getOrderDetail.mockResolvedValue({ success: true, data: order })
})

it('renders real order details without an unavailable OTP or invented ETA', async () => {
  renderPage()
  expect(await screen.findByText('#NB-123')).toBeInTheDocument()
  expect(getOrderDetail).toHaveBeenCalledWith('order-1')
  expect(screen.getByText('Preparing your order')).toBeInTheDocument()
  expect(screen.getByText('Map unavailable')).toBeInTheDocument()
  expect(screen.queryByText('Delivery OTP')).not.toBeInTheDocument()
  expect(screen.queryByText('Updating...')).not.toBeInTheDocument()

  expect(screen.getByRole('button', { name: 'Go back' })).toHaveClass('cursor-pointer')
  expect(screen.getByRole('button', { name: 'View more' })).toHaveClass('cursor-pointer')

  fireEvent.click(screen.getByRole('button', { name: 'View more' }))
  expect(screen.getByText('Healthy Bowl')).toBeInTheDocument()
  expect(screen.getByText('12 Main Road, Pune, 411001')).toBeInTheDocument()
  expect(screen.getByText('Total amount paid')).toBeInTheDocument()
  expect(screen.getByText('Order details').closest('section')).toHaveClass('ring-1', 'bg-white')
  expect(screen.getByRole('region', { name: 'Order tracking details' })).not.toHaveClass('bg-white')
})

it('shows separate skeleton cards while the order request is pending', () => {
  getOrderDetail.mockReturnValue(new Promise(() => {}))
  renderPage()
  const skeleton = screen.getByRole('status', { name: 'Loading order tracking' })
  expect(skeleton).toHaveClass('grid', 'animate-pulse')
  expect(skeleton.querySelectorAll('.ring-1')).toHaveLength(4)
  expect(screen.queryByText('Loading order...')).not.toBeInTheDocument()
})

it('shows the delivery OTP only when it is available during delivery', async () => {
  useOrderTracking.mockReturnValue({ orderId: 'order-1', status: 'OUT_FOR_DELIVERY' })
  getOrderDetail.mockResolvedValue({ success: true, data: { ...order, deliveryOtp: '1234' } })
  renderPage()
  expect(await screen.findByText('Order on the way')).toBeInTheDocument()
  expect(screen.getByLabelText('Delivery OTP 1234')).toBeInTheDocument()
  await waitFor(() => expect(getOrderDetail).toHaveBeenCalled())
})

it('shows a failed payment as the pending branch', async () => {
  getOrderDetail.mockResolvedValue({ success: true, data: { ...order, status: 'PENDING', payment: { status: 'FAILED' } } })
  renderPage()
  expect(await screen.findByText('Order failed')).toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'Order progress' }).querySelector('[aria-current="step"]')).toHaveTextContent('Failed')
  expect(screen.queryByText('Preparing')).not.toBeInTheDocument()
})

it('shows a request error instead of an empty tracking page', async () => {
  getOrderDetail.mockRejectedValue(new Error('offline'))
  renderPage()
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load this order.')
})
