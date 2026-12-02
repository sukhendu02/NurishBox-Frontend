import {
  Bike, Check, ChefHat, CircleX, ClipboardCheck, Clock3,
  PackageCheck, ShoppingBag,
} from 'lucide-react'

const STEPS = [
  { status: 'PENDING', label: 'Pending', icon: Clock3 },
  { status: 'PLACED', label: 'Placed', icon: ShoppingBag },
  { status: 'CONFIRMED', label: 'Confirmed', icon: ClipboardCheck },
  { status: 'PREPARING', label: 'Preparing', icon: ChefHat },
  { status: 'PREPARED', label: 'Prepared', icon: PackageCheck },
  { status: 'OUT_FOR_DELIVERY', label: 'Out for delivery', icon: Bike },
  { status: 'DELIVERED', label: 'Delivered', icon: Check },
]

const COMPLETED_AT = [
  null, null, 'confirmedAt', 'preparingAt', 'preparedAt',
  'outForDeliveryAt', 'deliveredAt',
]

function lastReachedIndex(order) {
  for (let index = COMPLETED_AT.length - 1; index >= 2; index -= 1) {
    if (order?.[COMPLETED_AT[index]]) return index
  }
  return order?.payment?.status === 'PAID' || order?.payment?.method === 'COD' ? 1 : 0
}

export default function OrderProgress({ status, order }) {
  const failed = status === 'FAILED'
  const terminal = status === 'CANCELLED' || status === 'REFUNDED'
  const activeIndex = STEPS.findIndex((step) => step.status === status)
  const reachedIndex = terminal ? lastReachedIndex(order) : activeIndex
  const visibleSteps = failed
    ? [STEPS[0], { status: 'FAILED', label: 'Failed', icon: CircleX }]
    : terminal
      ? [...STEPS.slice(0, reachedIndex + 1), { status, label: status === 'CANCELLED' ? 'Cancelled' : 'Refunded', icon: CircleX }]
      : STEPS

  return (
    <section aria-label="Order progress" className="rounded-2xl border border-gray-100 bg-white p-5 ring-1 ring-black/5 sm:p-6">
      <h2 className="mb-5 text-base font-semibold text-brand-dark">Order progress</h2>
      <ol className="space-y-0">
        {visibleSteps.map(({ status: stepStatus, label, icon: Icon }, index) => {
          const isActive = stepStatus === status
          const isComplete = failed ? index === 0 : terminal ? index <= reachedIndex : index < activeIndex
          const isError = isActive && (failed || terminal)
          const reached = isActive || isComplete

          return (
            <li key={stepStatus} aria-current={isActive ? 'step' : undefined} className="flex gap-3">
              <div className="flex w-9 shrink-0 flex-col items-center">
                <span className={`relative z-10 flex size-9 items-center justify-center rounded-full ${isError
                  ? 'bg-red-50 text-red-600 ring-2 ring-red-100'
                  : reached
                    ? 'bg-brand-primary text-white'
                    : 'bg-gray-100 text-gray-400'}`}>
                  {isComplete ? <Check size={17} strokeWidth={2.5} /> : <Icon size={17} />}
                </span>
                {index < visibleSteps.length - 1 && <span aria-hidden="true" className={`min-h-5 w-0.5 flex-1 ${isComplete ? 'bg-brand-primary' : 'bg-gray-200'}`} />}
              </div>
              <span className={`pb-5 pt-2 text-sm ${isError ? 'font-semibold text-red-600' : reached ? 'font-semibold text-brand-dark' : 'text-gray-400'}`}>
                {label}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
