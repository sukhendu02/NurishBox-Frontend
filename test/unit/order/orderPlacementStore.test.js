import { beforeEach, expect, it, vi } from 'vitest'
import useOrderStore from '../../../src/store/orderStore'

const { placeOrder, verifyPayment } = vi.hoisted(() => ({
  placeOrder: vi.fn(),
  verifyPayment: vi.fn(),
}))

vi.mock('../../../src/api/order.api', () => ({
  placeOrder,
  verifyPayment,
  getOrderDetail: vi.fn(),
  cancelOrder: vi.fn(),
}))
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }))

beforeEach(() => {
  placeOrder.mockReset()
  verifyPayment.mockReset()
  useOrderStore.setState({ currentOrder: null, checkoutStatus: null, error: null, isPlacing: false, isVerifying: false })
})

it('shows the COD order after placement succeeds', async () => {
  const order = { id: 'order-1', orderNumber: 'NB-123', totalAmt: '260.00' }
  placeOrder.mockResolvedValue({ success: true, data: order })
  await useOrderStore.getState().placeOrderAction({ paymentMethod: 'COD' }, 'key-1')
  expect(useOrderStore.getState()).toMatchObject({ currentOrder: order, checkoutStatus: 'success', isPlacing: false })
})

it('keeps the pending online order until payment is verified', async () => {
  const order = { id: 'order-2', status: 'PENDING' }
  const paidOrder = { ...order, status: 'PLACED', payment: { status: 'PAID' } }
  placeOrder.mockResolvedValue({ success: true, data: { order, razorpayOrderId: 'rzp-1' } })
  verifyPayment.mockResolvedValue({ success: true, data: paidOrder })
  await useOrderStore.getState().placeOrderAction({ paymentMethod: 'RAZORPAY' }, 'key-2')
  expect(useOrderStore.getState()).toMatchObject({ currentOrder: order, checkoutStatus: null })
  await useOrderStore.getState().verifyPaymentAction({ orderId: order.id })
  expect(useOrderStore.getState()).toMatchObject({ currentOrder: paidOrder, checkoutStatus: 'success', isVerifying: false })
})
