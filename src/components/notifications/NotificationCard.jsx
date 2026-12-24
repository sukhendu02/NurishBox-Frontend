import { Bell, ChevronRight, CircleX, CreditCard, PackageCheck, ShoppingBag, Truck, UtensilsCrossed } from 'lucide-react'
import { formatDateTime } from '../../helpers/formatDateTime'

const eventIcons = {
  CUSTOMER_ORDER_PLACED: ShoppingBag,
  CUSTOMER_ORDER_CONFIRMED: PackageCheck,
  CUSTOMER_ORDER_PREPARING: UtensilsCrossed,
  CUSTOMER_ORDER_OUT_FOR_DELIVERY: Truck,
  CUSTOMER_ORDER_DELIVERED: PackageCheck,
  CUSTOMER_ORDER_CANCELLED: CircleX,
  CUSTOMER_PAYMENT_FAILED: CreditCard,
  CUSTOMER_REFUND_UPDATED: CreditCard,
}

export function notificationPath(notification) {
  const target = notification.data?.target
  if (target?.resource !== 'ORDER' || typeof target.id !== 'string') return null
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(target.id)) return null
  return `/account/orders/${encodeURIComponent(target.id)}`
}

export default function NotificationCard({ notification, onClick, disabled }) {
  const Icon = Object.hasOwn(eventIcons, notification.eventType) ? eventIcons[notification.eventType] : Bell
  const unread = !notification.readAt
  const hasTarget = Boolean(notificationPath(notification))
  const actionable = unread || hasTarget
  const time = notification.createdAt && !Number.isNaN(Date.parse(notification.createdAt)) ? formatDateTime(notification.createdAt) : ''

  const content = (
    <>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${unread ? 'bg-brand-surface text-brand-dark' : 'bg-gray-100 text-gray-500'}`}>
        <Icon size={20} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1 text-left">
        <div className="flex items-start gap-2">
          <p className={`min-w-0 flex-1 break-words text-sm ${unread ? 'font-bold text-text-brand' : 'font-semibold text-gray-800'}`}>{notification.title}</p>
          {unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-primary"><span className="sr-only">Unread</span></span>}
        </div>
        <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-5 text-gray-600">{notification.body}</p>
        {time && <time dateTime={notification.createdAt} className="mt-1.5 block text-xs text-gray-500">{time}</time>}
      </div>
      {hasTarget && <ChevronRight size={17} className="mt-1 shrink-0 text-gray-400" aria-hidden="true" />}
    </>
  )

  const className = `flex w-full items-start gap-3 px-4 py-4 ${unread ? 'bg-brand-surface/30' : 'bg-white'}`
  if (!actionable) return <article className={className}>{content}</article>
  return <button type="button" disabled={disabled} onClick={onClick} className={`${className} cursor-pointer transition-colors hover:bg-brand-surface/60 focus-visible:outline-2 focus-visible:outline-brand-dark disabled:cursor-default disabled:opacity-70`}>{content}</button>
}
