import { useEffect, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { getOrderDetail } from '../api/order.api'
import { useOrderTracking } from '../store/orderTracking'
import LiveTrackingMap from '../components/orderTracking/LiveTrackingMap'
import DeliveryETACard from '../components/orderTracking/DeliveryETACard'
import OrderProgress from '../components/orderTracking/OrderProgress'
import OrderDetailsCard from '../components/orderTracking/OrderDetailsCard'
import DeliveryOTP from '../components/orderTracking/DeliveryOTP'

function TrackingSkeleton() {
  return (
    <div role="status" aria-label="Loading order tracking" className="mx-auto grid max-w-7xl animate-pulse grid-cols-1 gap-4 px-4 pb-8 sm:px-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-6">
      <div className="h-[340px] rounded-2xl border border-gray-100 bg-white ring-1 ring-black/5 sm:h-[440px] lg:h-[calc(100dvh-120px)] lg:min-h-[500px]" />
      <div className="space-y-4">
        <div className="space-y-4 rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-black/5">
          <div className="h-5 w-36 rounded bg-gray-200" />
          <div className="h-4 w-52 rounded bg-gray-100" />
        </div>
        <div className="space-y-4 rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-black/5">
          <div className="h-5 w-32 rounded bg-gray-200" />
          {[0, 1, 2, 3, 4, 5, 6].map((step) => <div key={step} className="flex items-center gap-3">
            <div className="size-9 rounded-full bg-gray-200" />
            <div className="h-3 w-28 rounded bg-gray-100" />
          </div>)}
        </div>
        <div className="space-y-5 rounded-2xl border border-gray-100 bg-white p-6 ring-1 ring-black/5">
          <div className="h-5 w-32 rounded bg-gray-200" />
          <div className="flex gap-2">
            {[0, 1, 2].map((item) => <div key={item} className="size-14 rounded-xl bg-gray-100" />)}
          </div>
          <div className="h-4 w-44 rounded bg-gray-100" />
          <div className="h-4 w-2/3 rounded bg-gray-100" />
        </div>
      </div>
    </div>
  )
}

export default function OrderTrackingPage() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const update = useOrderTracking(orderId)
  const [result, setResult] = useState(null)
  const order = result?.orderId === orderId ? result.order : null
  const error = result?.orderId === orderId ? result.error : ''

  useEffect(() => {
    let active = true
    getOrderDetail(orderId).then((response) => {
      if (!active) return
      if (response.success && response.data) setResult({ orderId, order: response.data, error: '' })
      else setResult((previous) => previous?.orderId === orderId && previous.order
        ? previous
        : { orderId, order: null, error: response.error?.message || 'Unable to load this order.' })
    }).catch(() => {
      if (active) setResult((previous) => previous?.orderId === orderId && previous.order
        ? previous
        : { orderId, order: null, error: 'Unable to load this order.' })
    })

    return () => { active = false }
  }, [orderId, update?.status])

  const status = order?.status === 'PENDING' && order?.payment?.status === 'FAILED'
    ? 'FAILED'
    : update?.status ?? order?.status

  return (
    <main className="min-h-dvh">
      <header>
        <div className="mx-auto flex min-h-20 max-w-7xl items-center gap-3 px-4 py-4 sm:px-6">
          <button type="button" aria-label="Go back" onClick={() => navigate('/account/orders')}
            className="cursor-pointer rounded-full p-2 hover:bg-gray-100">
            <ArrowLeft size={22} />
          </button>
          <div>
            <h1 className="font-semibold text-brand-dark">Track your order</h1>
            {order && <p className="text-xs text-gray-500">#{order.orderNumber}</p>}
          </div>
        </div>
      </header>

      {error ? (
        <p role="alert" className="mx-auto max-w-7xl p-6 text-red-600">{error}</p>
      ) : !order ? (
        <TrackingSkeleton />
      ) : (
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-4 px-4 pb-8 sm:px-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-6">
          <div className="min-w-0 lg:sticky lg:top-24">
            <LiveTrackingMap />
          </div>
          <section className="min-w-0 space-y-4" aria-label="Order tracking details">
            <DeliveryETACard status={status} />
            <OrderProgress status={status} order={order} />
            {status === 'OUT_FOR_DELIVERY' && order.deliveryOtp != null && order.deliveryOtp !== '' && (
              <DeliveryOTP otp={order.deliveryOtp} />
            )}
            <OrderDetailsCard order={order} />
          </section>
        </div>
      )}
    </main>
  )
}
