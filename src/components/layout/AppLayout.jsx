import TopBar from './TopBar'
import BottomNav from './BottomNav'
import { useLocation } from 'react-router-dom'
import { useNotificationSync } from '../../hooks/useNotificationSync'

const AUTH_PATHS = ['/login', '/verify-otp', '/onboarding']

export default function AppLayout({ children }) {
  const location = useLocation()
  const isAuthPage = AUTH_PATHS.includes(location.pathname)
  const isNotificationPage = location.pathname === '/notifications'
  useNotificationSync()

  return (
    <div className="min-h-screen">
      {!isAuthPage && !isNotificationPage && <TopBar />}
      <main>
        {children}
      </main>
      {!isNotificationPage && <BottomNav />}
    </div>
  )
}
