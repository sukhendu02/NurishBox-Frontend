import { useLayoutEffect } from 'react'
import { useAuth } from './useAuth'
import useNotificationStore from '../store/notificationStore'

const REFRESH_INTERVAL = 60_000

export function useNotificationSync() {
  const { isAuthenticated, isLoading, user } = useAuth()
  const userId = user?.id

  useLayoutEffect(() => {
    const { reset, fetchUnreadCount } = useNotificationStore.getState()
    reset()
    if (isLoading || !isAuthenticated) return

    let lastRefresh = 0
    const refresh = () => {
      if (document.visibilityState === 'hidden' || Date.now() - lastRefresh < 5_000) return
      lastRefresh = Date.now()
      fetchUnreadCount()
    }
    refresh()
    const timer = window.setInterval(refresh, REFRESH_INTERVAL)
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
      reset()
    }
  }, [isAuthenticated, isLoading, userId])
}
