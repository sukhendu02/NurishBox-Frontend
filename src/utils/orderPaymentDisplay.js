const ORDER_LABELS = {
  PLACED: 'Placed', CONFIRMED: 'Confirmed', PREPARING: 'Preparing',
  PREPARED: 'Prepared', OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered', CANCELLED: 'Cancelled', REFUNDED: 'Refunded',
}

export function orderPaymentLabel(order) {
  if (order.paymentMethod !== 'RAZORPAY') return ORDER_LABELS[order.status] || 'Awaiting Payment'
  if (order.status === 'CANCELLED' || order.status === 'PENDING') {
    const paymentLabels = {
      PENDING: 'Awaiting Payment', FAILED: 'Payment Failed',
      PROCESSING: 'Verifying Payment', EXPIRED: 'Payment Expired',
      CANCELLED: 'Cancelled', REFUND_PENDING: 'Refund Processing',
      REFUND_FAILED: 'Refund Pending Resolution', REFUNDED: 'Refunded',
    }
    return paymentLabels[order.paymentStatus] || ORDER_LABELS[order.status] || 'Verifying Payment'
  }
  return ORDER_LABELS[order.status] || order.status
}

export function remainingPaymentMs(order, now = Date.now()) {
  const deadline = Date.parse(order.paymentExpiresAt || '')
  return Number.isFinite(deadline) ? Math.max(0, deadline - now) : 0
}
