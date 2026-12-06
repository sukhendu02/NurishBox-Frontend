import { expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import OrderDetailPage from '../../../src/pages/order/OrderDetailPage'

const order = {
  orderNumber: 'NB-1001', status: 'DELIVERED', displayStatus: 'Delivered',
  paymentStatus: 'PAID', paymentMethod: 'RAZORPAY',
  placedAt: '5 Dec 2026', items: [{ id: 'item-1', name: 'Meal Bowl', quantity: 1, unitPrice: 190, total: 190 }],
  bill: { subtotal: 190, deliveryFee: 0, totalAmount: 190 },
  customer: { name: 'Asha', phone: '9999999999' },
  deliveryAddress: 'Delhi', actions: { canDownloadInvoice: true },
}

it('renders the assembled order detail components and invokes available actions', () => {
  const onDownloadInvoice = vi.fn()
  const onRate = vi.fn()
  render(<OrderDetailPage order={order} onBack={vi.fn()} onRate={onRate}
    onDownloadInvoice={onDownloadInvoice} />)

  expect(screen.getByText('Order Items')).toBeInTheDocument()
  expect(screen.getByText('Meal Bowl')).toBeInTheDocument()
  expect(screen.getByText('Bill Summary')).toBeInTheDocument()
  expect(screen.getByText('Asha')).toBeInTheDocument()
  fireEvent.click(screen.getAllByRole('button', { name: 'Rate Order' })[0])
  fireEvent.click(screen.getAllByRole('button', { name: 'Download Invoice' })[0])
  expect(onRate).toHaveBeenCalledOnce()
  expect(onDownloadInvoice).toHaveBeenCalledOnce()
})

it('shows cancellation and refund details when present', () => {
  render(<OrderDetailPage order={{ ...order, status: 'CANCELLED', paymentStatus: 'REFUND_PENDING',
    actions: { canDownloadInvoice: false }, cancellationReason: 'Payment expired',
    refunds: [{ id: 'refund-1', status: 'PENDING', amount: 190 }],
  }} />)

  expect(screen.getByText('Cancellation Details')).toBeInTheDocument()
  expect(screen.getByText('Refund pending')).toBeInTheDocument()
  expect(screen.getByText('Refund pending')).toHaveClass('bg-gray-100', 'text-gray-600')
  expect(screen.queryByRole('button', { name: 'Download Invoice' })).not.toBeInTheDocument()
})
