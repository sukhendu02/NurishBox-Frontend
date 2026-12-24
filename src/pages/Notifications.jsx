import { ArrowLeft } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import useNotificationStore from '../store/notificationStore'
import NotificationList from '../components/notifications/NotificationList'

export default function Notifications() {
  const { state } = useLocation()
  const unreadCount = useNotificationStore(store => store.unreadCount)
  const from = typeof state?.from === 'string' && state.from.startsWith('/') && !state.from.startsWith('//') && !state.from.startsWith('/notifications') ? state.from : '/'

  return (
    <div className="min-h-dvh bg-white lg:bg-gray-50 lg:px-6 lg:py-8">
      <section className="mx-auto min-h-dvh w-full max-w-3xl bg-white lg:min-h-0 lg:overflow-hidden lg:rounded-2xl lg:border lg:border-gray-200" aria-labelledby="notification-heading">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-gray-200 bg-white px-4 py-4 sm:px-6">
          <Link to={from} aria-label="Back" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-brand-dark hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-brand-dark"><ArrowLeft size={23} /></Link>
          <div className="min-w-0 flex-1">
            <h1 id="notification-heading" className="text-lg font-bold tracking-tight text-text-brand sm:text-xl">Notifications</h1>
            <p className="mt-0.5 text-xs text-gray-600" aria-live="polite">{unreadCount} unread</p>
          </div>
        </header>
        <NotificationList />
      </section>
    </div>
  )
}
