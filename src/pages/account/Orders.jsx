import { useEffect, useCallback, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useUserStore from '../../store/userStore'
import { Package2, Star } from 'lucide-react'
import RateOrderPopup from './RateOrderPopup'
import Popup from '../../components/ui/Popup'
import { submitOrderReview } from '../../api/user.api'
import { cancelOrder, releaseRetryPayment, retryPayment, verifyPayment } from '../../api/order.api'
import { buildRazorpayPrefill } from '../../utils/razorpayPrefill'
import { loadRazorpayCheckout } from '../../utils/loadRazorpayCheckout'
import { orderPaymentLabel, remainingPaymentMs } from '../../utils/orderPaymentDisplay'
import useAuthStore from '../../store/authStore'


// ─── Status config ────────────────────────────────────────────────

const STATUS_CONFIG = {
  PENDING:           { label: 'Payment processing', style: 'bg-amber-50 text-amber-800 font-semibold' },
  PLACED:            { label: 'Placed',           style: 'bg-[#E8F8F3] text-[#065443] font-semibold' },
  CONFIRMED:         { label: 'Confirmed',         style: 'bg-[#E8F8F3] text-[#065443] font-semibold' },
  PREPARING:         { label: 'Preparing',         style: 'bg-amber-50 text-amber-800 font-semibold' },
  PREPARED:          { label: 'Prepared',          style: 'bg-amber-50 text-amber-800 font-semibold' },
  OUT_FOR_DELIVERY:  { label: 'Out for Delivery',  style: 'bg-blue-50 text-blue-800 font-semibold' },
  DELIVERED:         { label: 'Delivered',         style: 'bg-green-50 text-green-800 font-semibold' },
  CANCELLED:         { label: 'Cancelled',         style: 'bg-red-50 text-red-700 font-semibold' },
  REFUNDED:          { label: 'Refunded',          style: 'bg-gray-100 text-gray-600 font-semibold' },
}

const TERMINAL_STATUSES = new Set(['DELIVERED', 'CANCELLED', 'FAILED', 'REFUNDED'])

function canTrack(status) {
  return status !== 'PENDING' && !TERMINAL_STATUSES.has(status)
}

function canRate(status) {
  return status === 'DELIVERED' || status === 'REFUNDED'
}

function canView(status) {
  return status === 'DELIVERED' || status === 'CANCELLED' || status === 'REFUNDED'
}

// ─── Helpers ──────────────────────────────────────────────────────

function formatDateTime(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

// ─── Sub-components ───────────────────────────────────────────────

function StatusBadge({ order }) {
  const status = order.status
  const config = STATUS_CONFIG[status] ?? { label: status, style: 'bg-gray-100 text-gray-600' }
  const refundStatus = status === 'REFUNDED' || ['REFUND_PENDING', 'REFUND_FAILED', 'REFUNDED'].includes(order.paymentStatus)
  return (
    <span className={`text-xs font-medium  px-2.5 py-1 rounded-full whitespace-nowrap ${refundStatus ? 'bg-gray-100 text-gray-600 font-semibold' : config.style}`}>
      {orderPaymentLabel(order) || config.label}
    </span>
  )
}

function OrderItemRow({ item }) {
  const rating = Number(item.review?.rating)
  const hasReview = Number.isInteger(rating) && rating >= 1 && rating <= 5

  return (
    <div className="flex items-start gap-3 py-3">
      {item.productImage ? (
        <img src={item.productImage} alt={item.productName}
          loading="lazy" decoding="async"
          className="h-12 w-12 shrink-0 rounded-xl object-cover" />
      ) : (
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-surface"
          aria-hidden="true">
          <Package2 size={20} className="text-brand-primary" />
        </span>
      )}
      <div className="flex-1 min-w-0 pr-4">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="min-w-0 max-w-full truncate text-xs font-medium text-brand-dark">{item.productName}</p>
          {hasReview && (
            <span className="flex shrink-0 items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
              {Array.from({ length: 5 }, (_, index) => (
                <Star key={index} size={13} aria-hidden="true"
                  className={index < rating ? 'fill-accent-energy text-accent-energy' : 'text-brand-tint'} />
              ))}
            </span>
          )}
        </div>
        <p className="text-xs text-gray-400 mt-0.5">Qty {item.quantity}</p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-sm  text-text-brand">{formatCurrency(item.totalPrice)}</p>
      </div>
    </div>
  )
}

function remainingCancelSeconds(order, now) {
  const deadline = Date.parse(order.cancelBefore)
  return Number.isFinite(deadline) ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0
}

function formatCountdown(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

function OrderCard({ order, onTrack, onRate, onView, onRetry, onCancel, retryBusy, now, retryMessage, isReviewed, cancellationRequested }) {
  const itemCount = order.items?.length ?? 0
  const remainingSeconds = Math.ceil(remainingPaymentMs(order, now) / 1000)
  const retryAvailable = order.canRetryPayment && remainingSeconds > 0
  const cancelSeconds = remainingCancelSeconds(order, now)
  const cancelAvailable = order.canCancel && cancelSeconds > 0 && !cancellationRequested
  const reviewText = order.items?.find(item => item.review?.review?.trim())?.review.review.trim()



  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm p-4">

      {/* Card Header */}
      <div className="px-4 pt-4 pb-3 flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-sm tracking-wide">
           Order #{order.orderNumber}
          </p>
          <p className="text-xs  text-gray-400 mt-0.5">{order.status === 'PENDING' ? 'Started' : 'Placed'} on {formatDateTime(order.placedAt ?? order.createdAt)}</p>
        </div>
        <StatusBadge order={order} />
      </div>

      {/* Divider */}
      <div className="h-px bg-gray-100 mx-4" />

      {order.status === 'PENDING' && order.paymentMethod === 'RAZORPAY' && (
        <div className="px-4 pt-3 text-xs text-amber-800" aria-live="polite">
          {remainingSeconds > 0
            ? `Payment window closes in ${Math.floor(remainingSeconds / 60)}:${String(remainingSeconds % 60).padStart(2, '0')}`
            : 'Payment window ended. Checking order status…'}
        </div>
      )}
      {retryMessage && <p className="px-4 pt-2 text-xs text-amber-800" role="status">{retryMessage}</p>}

      {/* Items */}
      <div className="px-4 py-1 divide-y  border-b border-gray-100  p-2 divide-gray-50">
        {order.items?.map((item) => (
          <OrderItemRow key={item.id} item={item} />
        ))}
      </div>

      {reviewText && (
        <div className="px-4 py-3">
          <p className="text-xs font-semibold text-brand-dark">Your review</p>
          <p className="mt-1 break-words text-sm text-text-brand/70">{reviewText}</p>
        </div>
      )}

      {/* Divider */}
      <div className="h-px bg-gray-100 mx-4" />

      {/* Card Footer */}
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs text-gray-400">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
            {order.payment?.method && (
              <span className="ml-2 capitalize">· {order.payment.method}</span>
            )}
          </p>
          <p className="text-base font-semibold text-text-brand mt-0.5"> 
            {formatCurrency(order.totalAmt)}
          </p>
        </div>

        <div className="flex gap-2">
          {cancelAvailable && (
            <button type="button" onClick={() => onCancel(order)}
              className="rounded-full bg-red-600 px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600">
              Cancel Order · {formatCountdown(cancelSeconds)}
            </button>
          )}
          {retryAvailable && (
            <button type="button" onClick={() => onRetry(order)} disabled={retryBusy}
              className="text-xs px-4 py-2.5 rounded-full font-medium bg-brand-dark text-white disabled:opacity-50">
              {retryBusy ? 'Opening…' : 'Retry Payment'}
            </button>
          )}
          {canView(order.status) && (
            <button
              type="button"
              onClick={() => onView(order)}
              className="text-xs px-4 py-2.5 rounded-full font-medium border border-brand-primary text-brand-primary cursor-pointer hover:bg-brand-surface transition-colors"
            >
              View Order
            </button>
          )}
          {canRate(order.status) && !isReviewed && (
            <button
              type="button"
              onClick={() => onRate(order)}
              className="text-xs px-4 py-2.5 rounded-full font-medium bg-accent-energy cursor-pointer text-text-brand hover:opacity-90 transition-opacity"
            >
              Rate Order
            </button>
          )}
          {canTrack(order.status) && (
            <button
              onClick={() => onTrack(order)}
              className="text-xs  px-4 py-2.5 rounded-full font-medium bg-brand-dark shadow-sm shadow-brand-dark cursor-pointer text-white hover:bg-brand-deeper transition-colors"
            >
              Track Order
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden animate-pulse">
      <div className="px-4 pt-4 pb-3 flex items-start justify-between">
        <div>
          <div className="h-3.5 w-28 bg-gray-100 rounded" />
          <div className="h-3 w-20 bg-gray-100 rounded mt-2" />
        </div>
        <div className="h-6 w-20 bg-gray-100 rounded-full" />
      </div>
      <div className="h-px bg-gray-50 mx-4" />
      <div className="px-4 py-3 space-y-3">
        {[1, 2].map((i) => (
          <div key={i} className="flex justify-between">
            <div className="h-3 w-40 bg-gray-100 rounded" />
            <div className="h-3 w-16 bg-gray-100 rounded" />
          </div>
        ))}
      </div>
      <div className="h-px bg-gray-50 mx-4" />
      <div className="px-4 py-3 flex justify-between items-center">
        <div className="h-4 w-16 bg-gray-100 rounded" />
        <div className="h-8 w-24 bg-gray-100 rounded-xl" />
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-brand-surface flex items-center justify-center mb-4">
      <Package2 className='text-brand-dark' />
      
      </div>
      <p className="text-base  text-text-brand">No orders yet</p>
      <p className="text-sm text-gray-400 mt-1">Your placed orders will appear here</p>
      {/* <button
        onClick={onShop}
        className="mt-6 bg-brand-primary text-white text-sm  px-6 py-3 rounded-xl hover:bg-brand-dark transition-colors"
      >
        Start Shopping
      </button> */}
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────

export default function Orders() {
  const navigate    = useNavigate()
  const loaderRef   = useRef(null)
  const observerRef = useRef(null)
  const expiredRefreshes = useRef(new Set())
  const retryInFlight = useRef(new Set())
  const [now, setNow] = useState(Date.now())
  const [retryingOrderId, setRetryingOrderId] = useState(null)
  const [checkoutOrderId, setCheckoutOrderId] = useState(null)
  const [retryMessages, setRetryMessages] = useState({})
  const [confirmOrder, setConfirmOrder] = useState(null)
  const [isCancelling, setIsCancelling] = useState(false)
  const [cancelError, setCancelError] = useState('')
  const [cancelledOrderIds, setCancelledOrderIds] = useState(() => new Set())

  const orders           = useUserStore((s) => s.orders)
  const ordersPage       = useUserStore((s) => s.ordersPage)
  const ordersHasNext    = useUserStore((s) => s.ordersHasNext)
  const isFetchingOrders = useUserStore((s) => s.isFetchingOrders)
  const fetchMyOrders    = useUserStore((s) => s.fetchMyOrders)

  // Initial fetch
  useEffect(() => {
    fetchMyOrders(1)
  }, [fetchMyOrders])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const expired = orders.some(order => {
      if (order.status !== 'PENDING' || order.paymentMethod !== 'RAZORPAY' ||
          !order.paymentExpiresAt || remainingPaymentMs(order, now) > 0 ||
          expiredRefreshes.current.has(order.id)) return false
      expiredRefreshes.current.add(order.id)
      return true
    })
    if (expired) fetchMyOrders(1)
  }, [orders, now, fetchMyOrders])

  useEffect(() => {
    const refreshOnFocus = () => fetchMyOrders(1)
    window.addEventListener('focus', refreshOnFocus)
    return () => window.removeEventListener('focus', refreshOnFocus)
  }, [fetchMyOrders])

  const handleRetry = async (order) => {
    if (retryInFlight.current.has(order.id)) return
    retryInFlight.current.add(order.id)
    setRetryingOrderId(order.id)
    setRetryMessages(messages => ({ ...messages, [order.id]: '' }))
    let leaseToRelease = null
    try {
      let prefill = buildRazorpayPrefill(useAuthStore.getState().user)
      if (!prefill.contact) {
        await useUserStore.getState().fetchProfile()
        prefill = buildRazorpayPrefill(useUserStore.getState().profile)
      }
      if (!prefill.contact) throw new Error('Your account phone number is unavailable. Please reload and try again.')
      const Razorpay = await loadRazorpayCheckout()
      const response = await retryPayment(order.id)
      if (!response.success || !response.data) throw new Error(response.error?.message || 'Unable to retry payment')
      const checkout = response.data
      leaseToRelease = checkout.retryLeaseUntil
      const refresh = () => fetchMyOrders(1)
      const instance = new Razorpay({
        key: checkout.keyId,
        amount: Math.round(checkout.amount * 100),
        currency: checkout.currency || 'INR',
        name: 'NurishBox',
        description: `Order ${checkout.order.orderNumber}`,
        order_id: checkout.razorpayOrderId,
        prefill,
        readonly: { contact: true },
        handler: async (payment) => {
          setRetryMessages(messages => ({ ...messages, [order.id]: 'Verifying payment…' }))
          try {
            const verified = await verifyPayment({
              orderId: checkout.order.id,
              razorpayOrderId: payment.razorpay_order_id,
              razorpayPaymentId: payment.razorpay_payment_id,
              razorpaySignature: payment.razorpay_signature,
            })
            if (!verified.success || !['PLACED', 'CONFIRMED', 'PREPARING', 'PREPARED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(verified.data?.status)) {
              throw new Error('Verification is still in progress')
            }
            setRetryMessages(messages => ({ ...messages, [order.id]: 'Payment confirmed.' }))
          } catch {
            setRetryMessages(messages => ({ ...messages, [order.id]: 'Payment is being checked. Refresh the order status before retrying.' }))
          } finally {
            setCheckoutOrderId(null)
            refresh()
          }
        },
        modal: {
          ondismiss: async () => {
            setCheckoutOrderId(null)
            try {
              const release = await releaseRetryPayment(order.id, checkout.retryLeaseUntil)
              if (release.data?.released) {
                setRetryMessages(messages => messages[order.id] ? messages :
                  ({ ...messages, [order.id]: 'Checkout closed. You can retry while the payment window is open.' }))
              } else {
                setRetryMessages(messages => ({ ...messages, [order.id]: 'Checkout closed. Checking order status…' }))
              }
            } catch {
              setRetryMessages(messages => ({ ...messages, [order.id]: 'Checkout closed. Checking when retry is available…' }))
              window.setTimeout(refresh, 31000)
            } finally {
              refresh()
            }
          },
        },
      })
      instance.on('payment.failed', () => {
        setRetryMessages(messages => ({ ...messages, [order.id]: 'Payment failed. Checking order status…' }))
        refresh()
        window.setTimeout(refresh, 31000)
      })
      setCheckoutOrderId(order.id)
      instance.open()
      leaseToRelease = null
    } catch (error) {
      setCheckoutOrderId(null)
      setRetryMessages(messages => ({ ...messages, [order.id]: error.response?.data?.error?.message || error.response?.data?.message || error.message || 'Unable to open payment checkout.' }))
      if (leaseToRelease) {
        try { await releaseRetryPayment(order.id, leaseToRelease) }
        catch { window.setTimeout(() => fetchMyOrders(1), 31000) }
      }
      fetchMyOrders(1)
    } finally {
      retryInFlight.current.delete(order.id)
      setRetryingOrderId(null)
    }
  }

  // Infinite scroll
  const loadMore = useCallback(() => {
    if (isFetchingOrders || !ordersHasNext) return
    fetchMyOrders(ordersPage + 1)
  }, [isFetchingOrders, ordersHasNext, ordersPage, fetchMyOrders])

  useEffect(() => {
    const el = loaderRef.current
    if (!el) return
    observerRef.current = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) loadMore() },
      { threshold: 0.1 }
    )
    observerRef.current.observe(el)
    return () => observerRef.current?.disconnect()
  }, [loadMore])
  
  const handleviewOrder = (order)=> navigate(`/account/orders/${order.id}`)
  const handleTrack = (order) => navigate(`/account/orders/track/${order.id}`)
  const handleConfirmCancel = async () => {
    if (!confirmOrder || isCancelling) return
    const currentOrder = orders.find(order => order.id === confirmOrder.id)
    if (!currentOrder?.canCancel || remainingCancelSeconds(currentOrder, Date.now()) <= 0) {
      setConfirmOrder(null)
      fetchMyOrders(1)
      return
    }
    setIsCancelling(true)
    setCancelError('')
    try {
      const response = await cancelOrder(confirmOrder.id)
      if (!response.success) throw new Error(response.error?.message || 'Unable to cancel the order.')
      setCancelledOrderIds(previous => new Set(previous).add(confirmOrder.id))
      setConfirmOrder(null)
      await fetchMyOrders(1)
    } catch (error) {
      setCancelError(error.response?.data?.error?.message || error.message || 'Unable to cancel the order.')
      fetchMyOrders(1)
    } finally {
      setIsCancelling(false)
    }
  }
  const [ratingOrder, setRatingOrder] = useState(null);
  const [reviewedOrderIds, setReviewedOrderIds] = useState([])
  
const handleRate = (order) => {
  setRatingOrder(order);
};

const handleSubmitRating = async (payload) => {
  const response = await submitOrderReview(payload)
  if (!response.success) throw new Error(response.error?.message || 'Unable to submit your review.')

  setReviewedOrderIds((prev) => [
    ...prev,
    payload.orderId,
  ])

  setRatingOrder(null)
  fetchMyOrders(1)
}



  // Initial loading skeleton
  if (isFetchingOrders && orders.length === 0) {
    return (
      <div className="max-w-xl mx-auto">
        {/* <p className="text-lg  text-[#033428] mb-4">My Orders</p> */}
        <div className="flex flex-col gap-3">
          {[1, 2, 3].map((i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    )
  }

  if (!isFetchingOrders && orders.length === 0) {
    return <EmptyState />
  }

  return (
    <div className="mx-auto ">
      <div className="flex flex-col gap-3">
        {orders.map((order) => (
          <OrderCard
            key={order.id}
            order={order}
            onTrack={handleTrack}
            onRate={handleRate}
            onRetry={handleRetry}
            onCancel={order => { setCancelError(''); setConfirmOrder(order) }}
            cancellationRequested={cancelledOrderIds.has(order.id)}
            retryBusy={retryingOrderId === order.id || checkoutOrderId === order.id}
            retryMessage={retryMessages[order.id]}
            now={now}
           
    onView={handleviewOrder}
    isReviewed={
      order.isReviewed ||
      reviewedOrderIds.includes(order.id)
    }
          />
        ))}



<RateOrderPopup
  key={ratingOrder?.id || 'closed'}
  open={Boolean(ratingOrder)}
  order={ratingOrder}
  onClose={() => setRatingOrder(null)}
  onSubmit={handleSubmitRating}
/>
<Popup open={Boolean(confirmOrder)} onClose={() => { if (!isCancelling) setConfirmOrder(null) }} labelledBy="cancel-order-title"
  footer={<div className="flex justify-end gap-3">
    <button type="button" onClick={() => setConfirmOrder(null)} disabled={isCancelling}
      className="rounded-full bg-brand-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-dark disabled:opacity-50">Keep Order</button>
    <button type="button" onClick={handleConfirmCancel} disabled={isCancelling || !confirmOrder?.canCancel || remainingCancelSeconds(confirmOrder, now) <= 0}
      className="rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50">
      {isCancelling ? 'Cancelling…' : `Cancel Order · ${formatCountdown(remainingCancelSeconds(confirmOrder || {}, now))}`}
    </button>
  </div>}>
  <div className="mx-auto max-w-md px-6 py-8 text-text-brand">
    <h2 id="cancel-order-title" className="text-lg font-semibold">Cancel order #{confirmOrder?.orderNumber}?</h2>
    <p className="mt-2 text-sm">This action cannot be undone.</p>
    {cancelError && <p role="alert" className="mt-3 text-sm text-red-700">{cancelError}</p>}
  </div>
</Popup>
      </div>

      {/* Infinite scroll sentinel */}
      <div ref={loaderRef} className="flex items-center justify-center h-12 mt-2">
        {isFetchingOrders && (
          <div
            className="w-6 h-6 rounded-full border-2 border-brand-surface border-t-brand-primary"
            style={{ animation: 'spin 1s linear infinite' }}
          />
        )}
      </div>
    </div>
  )
}
