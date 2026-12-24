import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, LoaderCircle } from 'lucide-react'
import useNotificationStore from '../../store/notificationStore'
import NotificationCard, { notificationPath } from './NotificationCard'

export default function NotificationList({ onNavigate, compact = false }) {
  const {
    items, nextCursor, isLoading, isLoadingMore, isUpdating, hasLoaded,
    error, actionError, fetchNotifications, markRead,
  } = useNotificationStore()
  const navigate = useNavigate()
  const busy = isLoading || isLoadingMore || isUpdating

  useEffect(() => {
    fetchNotifications({ unreadOnly: false })
  }, [fetchNotifications])

  async function openNotification(notification) {
    if (!notification.readAt && !await markRead(notification.id)) return
    const path = notificationPath(notification)
    if (path) {
      onNavigate?.()
      navigate(path)
    }
  }

  return (
    <div className="flex min-h-0 flex-col">
      <div className={compact ? 'max-h-[min(65dvh,32rem)] min-h-0 overflow-y-auto overscroll-contain' : 'min-h-0'}>
        {actionError && <p role="alert" className="m-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">{actionError}</p>}
        {isLoading || (!hasLoaded && !error) ? (
          <div role="status" aria-label="Loading notifications" className="space-y-4 p-4">
            {[0, 1, 2].map(index => <div key={index} className="flex animate-pulse gap-3"><div className="h-11 w-11 shrink-0 rounded-xl bg-gray-100" /><div className="flex-1 space-y-2 py-1"><div className="h-3 w-2/3 rounded bg-gray-100" /><div className="h-3 w-full rounded bg-gray-100" /><div className="h-2 w-1/3 rounded bg-gray-100" /></div></div>)}
          </div>
        ) : (
          <>
            {items.length > 0 && <ul className="divide-y divide-gray-100">{items.map(notification => <li key={notification.id}><NotificationCard notification={notification} disabled={busy} onClick={() => openNotification(notification)} /></li>)}</ul>}
            {!error && items.length === 0 && !nextCursor && (
              <div className="flex flex-col items-center gap-3 px-5 py-12 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-surface text-brand-dark"><Bell size={28} strokeWidth={1.5} /></span>
                <p className="text-sm font-bold text-text-brand">No notifications yet</p>
                <p className="max-w-xs text-xs leading-5 text-gray-600">Order updates and other notifications will appear here.</p>
              </div>
            )}
            {error && <div role="alert" className="flex flex-col items-center gap-3 px-4 py-6 text-center"><p className="text-xs text-gray-600">{error}</p><button type="button" className="rounded-lg border border-brand-primary px-4 py-2 text-xs font-semibold text-brand-dark cursor-pointer" onClick={() => fetchNotifications({ more: Boolean(nextCursor) })}>Try again</button></div>}
            {!error && nextCursor && <div className="border-t border-gray-100 p-3 text-center"><button type="button" disabled={busy} onClick={() => fetchNotifications({ more: true })} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-5 text-xs font-semibold text-brand-dark hover:bg-brand-surface cursor-pointer disabled:opacity-50">{isLoadingMore ? <><LoaderCircle size={16} className="animate-spin" />Loading…</> : 'Load more'}</button></div>}
          </>
        )}
      </div>
    </div>
  )
}
