import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { downloadInvoice, getOrderDetail } from '../../api/order.api'
import { submitOrderReview } from '../../api/user.api'
import RateOrderPopup from '../account/RateOrderPopup'
import OrderDetailPage from './OrderDetailPage'

function formatDate(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function formatAddress(address) {
  if (!address) return null
  return [address.line1, address.line2, address.landmark, address.city,
    address.state, address.pincode, address.country].filter(Boolean).join(', ')
}

function toDetailOrder(order) {
  const payment = order.payment
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    isRated: order.isReviewed,
    rating: order.rating,
    placedAt: formatDate(order.placedAt || order.createdAt),
    items: (order.items || []).map((item) => ({
      id: item.id,
      name: item.productName,
      imageUrl: item.productImage,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: item.totalPrice,
    })),
    bill: {
      subtotal: order.subtotal,
      deliveryFee: order.deliveryFee,
      tax: order.taxAmt,
      couponCode: order.couponCode,
      couponDiscount: order.couponDiscountAmount,
      totalAmount: order.totalAmt,
      totalSavings: Number(order.couponDiscountAmount || 0) + Number(order.discountAmt || 0),
    },
    customer: {
      name: order.address?.receiversName,
      phone: order.address?.receiversPhone,
    },
    deliveryAddress: formatAddress(order.address),
    paymentMethod: payment?.method,
    paymentStatus: payment?.status,
    paymentDate: formatDate(payment?.paidAt),
    specialInstructions: order.specialInstr,
    cancellationReason: order.cancellationReason,
    cancelledAt: formatDate(order.cancelledAt),
    refunds: (order.refunds || []).map((refund) => ({
      id: refund.id,
      amount: refund.amount,
      status: refund.status,
      reason: refund.reason,
      reference: refund.razorpayRefundId,
      processedAt: formatDate(refund.processedAt),
    })),
  }
}

export default function OrderDetailRoute() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const [result, setResult] = useState(null)
  const [ratingOpen, setRatingOpen] = useState(false)
  const [downloadingInvoice, setDownloadingInvoice] = useState(false)
  const current = result?.orderId === orderId ? result : null

  useEffect(() => {
    let active = true
    getOrderDetail(orderId).then((response) => {
      if (!active) return
      setResult({
        orderId,
        rawOrder: response.data,
        order: response.success && response.data ? toDetailOrder(response.data) : null,
        error: response.success && response.data ? null : response.error?.message || 'Order details are unavailable.',
      })
    }).catch((error) => {
      if (active) setResult({
        orderId, order: null,
        error: error.response?.data?.error?.message || error.response?.data?.message || 'Unable to load this order.',
      })
    })
    return () => { active = false }
  }, [orderId])

  const back = () => navigate('/account/orders')
  const submitRating = async (payload) => {
    const response = await submitOrderReview(payload)
    if (!response.success) throw new Error(response.error?.message || 'Unable to submit your review.')
    const ratings = payload.dishes.filter(dish => dish.stars > 0).map(dish => dish.stars)
    setResult(previous => previous?.orderId === orderId ? {
      ...previous,
      order: { ...previous.order, isRated: true,
        rating: ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length },
    } : previous)
    setRatingOpen(false)
  }

  const handleDownloadInvoice = async () => {
    if (downloadingInvoice || current?.order?.status !== 'DELIVERED') return
    setDownloadingInvoice(true)
    try {
      const pdf = await downloadInvoice(orderId)
      const url = URL.createObjectURL(pdf)
      const link = document.createElement('a')
      link.href = url
      link.download = `nurishbox-invoice-${orderId}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      const revokeObjectURL = URL.revokeObjectURL.bind(URL)
      window.setTimeout(() => revokeObjectURL(url), 5_000)
    } catch (error) {
      toast.error(error.message || 'Unable to download invoice. Please try again.')
    } finally {
      setDownloadingInvoice(false)
    }
  }

  if (!current) return <OrderDetailPage loading onBack={back} />
  if (current.error && !current.order) return (
    <div className="space-y-3 p-4">
      <p role="alert" className="text-text-brand">{current.error}</p>
      <button type="button" onClick={back} className="text-brand-primary">Back to orders</button>
    </div>
  )

  return <>
    <OrderDetailPage order={current.order} onBack={back}
      onDownloadInvoice={current.order.status === 'DELIVERED'
        ? handleDownloadInvoice : undefined}
      downloadingInvoice={downloadingInvoice}
      onRate={['DELIVERED', 'REFUNDED'].includes(current.order.status) && !current.order.isRated
        ? () => setRatingOpen(true) : undefined} />
    <RateOrderPopup key={ratingOpen ? orderId : 'closed'} open={ratingOpen} order={current.rawOrder}
      onClose={() => setRatingOpen(false)} onSubmit={submitRating} />
  </>
}
