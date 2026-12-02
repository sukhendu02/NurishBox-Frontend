import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import OrderPlacementStatus from '../../../src/pages/order/OrderPlacementStatus'

const codOrder = {
  id: 'order-1',
  orderNumber: 'NB-123',
  totalAmt: '260.00',
  payment: { method: 'COD', status: 'PENDING' },
}

afterEach(() => vi.useRealTimers())

it('shows the placement state for cash on delivery', () => {
  render(<OrderPlacementStatus status="loading" paymentMethod="COD" />)
  expect(screen.getByText('Placing your cash on delivery order')).toBeInTheDocument()
  expect(screen.getByText('Setting up cash on delivery')).toBeInTheDocument()
  expect(screen.getByText('Confirming with the kitchen')).toBeInTheDocument()
  expect(screen.queryByText('Processing payment')).not.toBeInTheDocument()
})

it('animates the processing steps while online payment is being verified', () => {
  vi.useFakeTimers()
  render(<OrderPlacementStatus status="loading" paymentMethod="RAZORPAY" isVerifying />)
  expect(screen.getByText('Processing payment').closest('li')).toHaveAttribute('aria-current', 'step')
  act(() => vi.advanceTimersByTime(850))
  expect(screen.getByText('Confirming with the kitchen').closest('li')).toHaveAttribute('aria-current', 'step')
})

it('shows real order data after the success animation and passes its id to tracking', () => {
  vi.useFakeTimers()
  const onTrackOrder = vi.fn()
  const onViewOrder = vi.fn()
  render(<OrderPlacementStatus status="success" order={codOrder}
    onTrackOrder={onTrackOrder} onViewOrder={onViewOrder} />)
  expect(screen.getByText('Order successful!')).toBeInTheDocument()
  act(() => vi.advanceTimersByTime(2500))
  expect(screen.getByText('NB-123')).toBeInTheDocument()
  expect(screen.getByText('Cash on delivery')).toBeInTheDocument()
  expect(screen.getByText('Pay on delivery')).toBeInTheDocument()
  expect(screen.getByText(/₹260\.00/)).toBeInTheDocument()
  expect(screen.queryByText('Estimated delivery')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /track my order/i }))
  expect(onTrackOrder).toHaveBeenCalledWith('order-1')
  fireEvent.click(screen.getByRole('button', { name: /view all orders/i }))
  expect(onViewOrder).toHaveBeenCalledWith('order-1')
})

it('counts down from the confirmation card and opens tracking after three seconds', () => {
  vi.useFakeTimers()
  const onTrackOrder = vi.fn()
  render(<OrderPlacementStatus status="success" order={codOrder} onTrackOrder={onTrackOrder} />)

  act(() => vi.advanceTimersByTime(2500))
  expect(screen.getByRole('status')).toHaveTextContent('Redirecting to tracking in 3s')
  act(() => vi.advanceTimersByTime(1000))
  expect(screen.getByRole('status')).toHaveTextContent('Redirecting to tracking in 2s')
  expect(onTrackOrder).not.toHaveBeenCalled()
  act(() => vi.advanceTimersByTime(2000))
  expect(onTrackOrder).toHaveBeenCalledOnce()
  expect(onTrackOrder).toHaveBeenCalledWith('order-1')
})

it('shows a safe payment failure state for an order created before verification', () => {
  const onTrackOrder = vi.fn()
  render(<OrderPlacementStatus status="failed" order={codOrder}
    error="Verification failed" onTrackOrder={onTrackOrder} onClose={vi.fn()} />)
  expect(screen.getByText("Couldn't confirm your payment")).toBeInTheDocument()
  expect(screen.getByText('Verification failed')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /view order status/i }))
  expect(onTrackOrder).toHaveBeenCalledWith('order-1')
})
