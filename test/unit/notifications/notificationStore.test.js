import { beforeEach, expect, it, vi } from 'vitest'
import useNotificationStore from '../../../src/store/notificationStore'
import { getNotifications, getUnreadNotificationCount, markNotificationRead, markAllNotificationsRead } from '../../../src/api/notification.api'

vi.mock('../../../src/api/notification.api', () => ({
  getNotifications: vi.fn(), getUnreadNotificationCount: vi.fn(),
  markNotificationRead: vi.fn(), markAllNotificationsRead: vi.fn(),
}))

const first = { id: 'first', title: 'New order', readAt: null }
const second = { id: 'second', title: 'Order delivered', readAt: null }
const get = useNotificationStore.getState

beforeEach(() => {
  vi.resetAllMocks()
  get().reset()
})

it('loads pages without duplicates and keeps the server unread count', async () => {
  getNotifications.mockResolvedValueOnce({ items: [first], nextCursor: 'cursor', unreadCount: 4 })
    .mockResolvedValueOnce({ items: [first, second], nextCursor: null, unreadCount: 5 })
  await get().fetchNotifications({ unreadOnly: true })
  await get().fetchNotifications({ more: true })
  expect(getNotifications).toHaveBeenLastCalledWith({ before: 'cursor', unreadOnly: true })
  expect(get().items).toEqual([first, second])
  expect(get().unreadCount).toBe(5)
  expect(get().nextCursor).toBeNull()
})

it('updates the badge and removes a read item from the unread list', async () => {
  getNotifications.mockResolvedValue({ items: [first, second], nextCursor: null, unreadCount: 2 })
  markNotificationRead.mockResolvedValue({ notification: { ...first, readAt: '2026-12-24T10:00:00Z' }, unreadCount: 1 })
  markAllNotificationsRead.mockResolvedValue({ updatedCount: 1, unreadCount: 0 })
  await get().fetchNotifications({ unreadOnly: true })
  expect(await get().markRead(first.id)).toBe(true)
  expect(get().items).toEqual([second])
  expect(get().unreadCount).toBe(1)
  expect(await get().markAllRead()).toBe(true)
  expect(get().items).toEqual([])
  expect(get().unreadCount).toBe(0)
})

it('ignores stale count requests after a read or logout', async () => {
  getNotifications.mockResolvedValue({ items: [first], nextCursor: null, unreadCount: 1 })
  await get().fetchNotifications()
  let resolveCount
  getUnreadNotificationCount.mockReturnValue(new Promise(resolve => { resolveCount = resolve }))
  const oldCount = get().fetchUnreadCount()
  markNotificationRead.mockResolvedValue({ notification: { ...first, readAt: '2026-12-24T10:00:00Z' }, unreadCount: 0 })
  await get().markRead(first.id)
  resolveCount({ unreadCount: 1 })
  await oldCount
  expect(get().unreadCount).toBe(0)

  let resolveList
  getNotifications.mockReturnValue(new Promise(resolve => { resolveList = resolve }))
  const oldList = get().fetchNotifications()
  get().reset()
  resolveList({ items: [second], nextCursor: null, unreadCount: 8 })
  await oldList
  expect(get().items).toEqual([])
  expect(get().unreadCount).toBe(0)
})

it('keeps the latest filter when overlapping requests finish out of order', async () => {
  let resolveAll
  getNotifications.mockReturnValueOnce(new Promise(resolve => { resolveAll = resolve }))
    .mockResolvedValueOnce({ items: [second], nextCursor: null, unreadCount: 1 })
  const oldAll = get().fetchNotifications({ unreadOnly: false })
  await get().fetchNotifications({ unreadOnly: true })
  resolveAll({ items: [first], nextCursor: null, unreadCount: 7 })
  await oldAll
  expect(get().items).toEqual([second])
  expect(get().unreadOnly).toBe(true)
  expect(get().unreadCount).toBe(1)
})
