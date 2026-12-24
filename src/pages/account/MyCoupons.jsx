import { useEffect, useState } from 'react'
import { TicketPercent } from 'lucide-react'
import { getAvailableCoupons } from '../../api/cart.api.js'
import CouponCard from '../../components/coupon/CouponCard.jsx'

function CouponSection({ title, coupons }) {
  if (!coupons.length) return null
  return (
    <section className="space-y-3" aria-label={title}>
      <h2 className="text-base font-semibold text-gray-900">{title}</h2>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
        {coupons.map(coupon => <CouponCard key={coupon.id} offer={coupon} />)}
      </div>
    </section>
  )
}

export default function MyCoupons() {
  const [coupons, setCoupons] = useState(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    getAvailableCoupons().then(result => {
      if (active) {
        if (!result?.success || !result.data) setError(true)
        else setCoupons(result.data)
      }
    }).catch(() => {
      if (active) setError(true)
    })
    return () => { active = false }
  }, [attempt])

  if (error) return (
    <div className="flex flex-col items-center gap-3 py-16 text-center" role="alert">
      <p className="text-sm text-gray-600">Could not load your coupons.</p>
      <button type="button" className="rounded-lg border border-brand-primary px-4 py-2 text-sm font-semibold text-brand-dark cursor-pointer" onClick={() => {
        setError(false)
        setCoupons(null)
        setAttempt(value => value + 1)
      }}>Try again</button>
    </div>
  )

  if (!coupons) return (
    <div className="space-y-3" role="status" aria-label="Loading coupons">
      {[0, 1].map(index => <div key={index} className="h-36 animate-pulse rounded-xl border border-gray-100 bg-gray-100" />)}
      <span className="sr-only">Loading coupons…</span>
    </div>
  )

  const { userCoupon = [], availableCoupon = [] } = coupons
  if (!userCoupon.length && !availableCoupon.length) return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-gray-100 bg-white px-5 py-12 text-center">
      <div className="rounded-full bg-brand-surface p-4 text-brand-dark"><TicketPercent size={30} /></div>
      <h2 className="text-base font-semibold text-gray-900">No coupons available yet</h2>
      <p className="text-sm text-gray-500">Check back later for new offers.</p>
    </div>
  )

  return (
    <div className="space-y-7">
      <CouponSection title="Only for you" coupons={userCoupon} />
      <CouponSection title="Available Coupons" coupons={availableCoupon} />
    </div>
  )
}
