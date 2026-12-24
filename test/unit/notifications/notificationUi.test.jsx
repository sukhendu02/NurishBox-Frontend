import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import NotificationBell from '../../../src/components/notifications/NotificationBell'
import Notifications from '../../../src/pages/Notifications'
import useNotificationStore from '../../../src/store/notificationStore'
import { getNotifications, markNotificationRead } from '../../../src/api/notification.api'

vi.mock('../../../src/api/notification.api', () => ({
  getNotifications: vi.fn(), getUnreadNotificationCount: vi.fn(),
  markNotificationRead: vi.fn(), markAllNotificationsRead: vi.fn(),
}))

const orderId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const item = {
  id: 'notice', eventType: 'CUSTOMER_ORDER_PLACED', title: 'Order placed', body: 'Your order has been placed.',
  createdAt: '2026-12-24T10:00:00Z', readAt: null,
  data: { target: { resource: 'ORDER', id: orderId } },
}

beforeEach(() => {
  vi.resetAllMocks()
  useNotificationStore.getState().reset()
  getNotifications.mockResolvedValue({ items: [], nextCursor: null, unreadCount: 0 })
})
afterEach(() => vi.unstubAllGlobals())

function viewport(desktop) {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: desktop, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
}

it('shows the unread badge and navigates to the full page below desktop width', () => {
  viewport(false)
  useNotificationStore.setState({ unreadCount: 120 })
  render(<MemoryRouter><Routes><Route path="/" element={<NotificationBell isAuthenticated />} /><Route path="/notifications" element={<h1>Full notifications</h1>} /></Routes></MemoryRouter>)
  expect(screen.getByText('99+')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Notifications, 120 unread' }))
  expect(screen.getByRole('heading', { name: 'Full notifications' })).toBeInTheDocument()
})

it('opens the desktop dropdown and shows its empty state directly', async () => {
  viewport(true)
  render(<MemoryRouter><NotificationBell isAuthenticated /></MemoryRouter>)
  fireEvent.click(screen.getByRole('button', { name: 'Notifications' }))
  expect(screen.getByRole('dialog', { name: 'Notifications' })).toBeInTheDocument()
  expect(await screen.findByText('No notifications yet')).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'View all notifications' })).not.toBeInTheDocument()
  expect(screen.queryByRole('group', { name: 'Notification filter' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Mark all as read' })).not.toBeInTheDocument()
  fireEvent.keyDown(document, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('marks an unread order notification and opens the order details', async () => {
  getNotifications.mockResolvedValue({ items: [item], nextCursor: null, unreadCount: 1 })
  markNotificationRead.mockResolvedValue({ notification: { ...item, readAt: '2026-12-24T10:01:00Z' }, unreadCount: 0 })
  render(<MemoryRouter initialEntries={['/notifications']}><Routes><Route path="/notifications" element={<Notifications />} /><Route path="/account/orders/:orderId" element={<h1>Order details</h1>} /></Routes></MemoryRouter>)
  fireEvent.click(await screen.findByRole('button', { name: /Order placed/ }))
  expect(await screen.findByRole('heading', { name: 'Order details' })).toBeInTheDocument()
  expect(markNotificationRead).toHaveBeenCalledWith(item.id)
  expect(useNotificationStore.getState().unreadCount).toBe(0)
})
