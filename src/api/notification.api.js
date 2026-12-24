import api from './axios'

const timeout = 15_000

export async function getNotifications({ before, unreadOnly = false, limit = 20 } = {}) {
  const response = await api.get('/notifications', {
    params: { limit, before: before || undefined, unreadOnly: unreadOnly ? 'true' : undefined },
    timeout,
  })
  return response.data
}

export async function getUnreadNotificationCount() {
  const response = await api.get('/notifications/unread-count', { timeout })
  return response.data
}

export async function markNotificationRead(id) {
  const response = await api.patch(`/notifications/${encodeURIComponent(id)}/read`, undefined, { timeout })
  return response.data
}

export async function markAllNotificationsRead() {
  const response = await api.patch('/notifications/read-all', undefined, { timeout })
  return response.data
}
