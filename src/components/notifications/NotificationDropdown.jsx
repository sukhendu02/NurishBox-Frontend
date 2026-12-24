import { X } from 'lucide-react'
import useNotificationStore from '../../store/notificationStore'
import NotificationList from './NotificationList'

export default function NotificationDropdown({ onClose }) {
  const unreadCount = useNotificationStore(state => state.unreadCount)

  return (
    <div role="dialog" aria-label="Notifications" className="absolute right-0 top-full mt-3 hidden w-96 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl lg:block">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <div>
          <h2 className="text-base font-bold text-text-brand">Notifications</h2>
          <p className="mt-0.5 text-xs text-gray-600">{unreadCount} unread</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close notifications" className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"><X size={19} /></button>
      </div>
      <NotificationList compact onNavigate={onClose} />
    </div>
  )
}
