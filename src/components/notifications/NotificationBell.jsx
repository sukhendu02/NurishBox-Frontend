import { useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import useNotificationStore from '../../store/notificationStore'
import NotificationDropdown from './NotificationDropdown'

const desktopQuery = '(min-width: 1024px)'

export default function NotificationBell({ isAuthenticated }) {
  const unreadCount = useNotificationStore(state => state.unreadCount)
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const location = useLocation()
  const navigate = useNavigate()
  const count = isAuthenticated ? unreadCount : 0

  useEffect(() => {
    setOpen(false)
  }, [location.pathname, isAuthenticated])

  useEffect(() => {
    if (!open) return
    const outside = event => {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    const escape = event => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    const media = window.matchMedia?.(desktopQuery)
    const resize = event => { if (!event.matches) setOpen(false) }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    media?.addEventListener?.('change', resize)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
      media?.removeEventListener?.('change', resize)
    }
  }, [open])

  function handleClick() {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }
    if (!(window.matchMedia?.(desktopQuery).matches ?? window.innerWidth >= 1024)) {
      navigate('/notifications', { state: { from: location.pathname + location.search } })
      return
    }
    setOpen(value => !value)
  }

  return (
    <div className="relative" ref={rootRef}>
      <button ref={buttonRef} type="button" onClick={handleClick} aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'} aria-expanded={open} className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-gray-50 text-gray-700 transition-colors hover:bg-brand-surface hover:text-brand-dark focus-visible:outline-2 focus-visible:outline-brand-dark">
        <Bell size={19} strokeWidth={2} aria-hidden="true" />
        {count > 0 && <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-brand-dark px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white" aria-hidden="true">{count > 99 ? '99+' : count}</span>}
      </button>
      {open && isAuthenticated && <NotificationDropdown onClose={() => setOpen(false)} />}
    </div>
  )
}
