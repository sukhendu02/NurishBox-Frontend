import { create } from 'zustand'
import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
} from '../api/notification.api'

const initialState = {
  items: [], unreadCount: 0, nextCursor: null, unreadOnly: false,
  isLoading: false, isLoadingMore: false, isUpdating: false, hasLoaded: false,
  error: null, actionError: null,
}

// Ignore responses that belong to an earlier login, filter or count request.
let session = 0
let listRequest = 0
let countRequest = 0
let pendingCount = null

function errorMessage(error, fallback) {
  return error?.response?.data?.error?.message || fallback
}

const useNotificationStore = create((set, get) => ({
  ...initialState,

  reset: () => {
    session++
    listRequest++
    countRequest++
    pendingCount = null
    set({ ...initialState })
  },

  fetchUnreadCount: async () => {
    const { isLoading, isLoadingMore, isUpdating } = get()
    if (pendingCount || isLoading || isLoadingMore || isUpdating) return
    const currentSession = session
    const request = ++countRequest
    pendingCount = request
    try {
      const result = await getUnreadNotificationCount()
      if (session === currentSession && request === countRequest && Number.isInteger(result.unreadCount) && result.unreadCount >= 0) set({ unreadCount: result.unreadCount })
    } catch {
      // The next scheduled refresh can recover a temporary network failure.
    } finally {
      if (pendingCount === request) pendingCount = null
    }
  },

  fetchNotifications: async ({ unreadOnly = get().unreadOnly, more = false } = {}) => {
    const state = get()
    if (state.isUpdating || (more && (state.isLoading || state.isLoadingMore || !state.nextCursor || unreadOnly !== state.unreadOnly))) return
    const currentSession = session
    const request = ++listRequest
    ++countRequest
    const before = more ? state.nextCursor : undefined
    set({ unreadOnly, isLoading: !more, isLoadingMore: more, error: null, actionError: null,
      ...(more ? {} : { items: [], nextCursor: null, hasLoaded: false }) })
    try {
      const result = await getNotifications({ before, unreadOnly })
      if (session !== currentSession || request !== listRequest) return
      if (!Array.isArray(result.items) || !Number.isInteger(result.unreadCount)) throw new Error('Invalid notification response')
      set(current => ({
        items: more ? [...current.items, ...result.items.filter(item => !current.items.some(existing => existing.id === item.id))] : result.items,
        nextCursor: result.nextCursor,
        unreadCount: result.unreadCount,
        hasLoaded: true,
      }))
    } catch (error) {
      if (session === currentSession && request === listRequest) set({ error: errorMessage(error, 'Could not load notifications. Please try again.') })
    } finally {
      if (session === currentSession && request === listRequest) set({ isLoading: false, isLoadingMore: false })
    }
  },

  markRead: async (id) => {
    const state = get()
    if (state.isLoading || state.isLoadingMore || state.isUpdating) return false
    const currentSession = session
    ++countRequest
    set({ isUpdating: true, actionError: null })
    try {
      const result = await markNotificationRead(id)
      if (session !== currentSession) return false
      set(current => ({
        items: current.unreadOnly ? current.items.filter(item => item.id !== id) : current.items.map(item => item.id === id ? result.notification : item),
        unreadCount: result.unreadCount,
      }))
      return true
    } catch (error) {
      if (session === currentSession) set({ actionError: errorMessage(error, 'Could not mark the notification as read.') })
      return false
    } finally {
      if (session === currentSession) set({ isUpdating: false })
    }
  },

  markAllRead: async () => {
    const state = get()
    if (state.isLoading || state.isLoadingMore || state.isUpdating || !state.unreadCount) return false
    const currentSession = session
    ++countRequest
    set({ isUpdating: true, actionError: null })
    try {
      const result = await markAllNotificationsRead()
      if (session !== currentSession) return false
      const readAt = new Date().toISOString()
      set(current => ({
        items: current.unreadOnly ? [] : current.items.map(item => item.readAt ? item : { ...item, readAt }),
        ...(current.unreadOnly ? { nextCursor: null } : {}),
        unreadCount: result.unreadCount,
      }))
      return true
    } catch (error) {
      if (session === currentSession) set({ actionError: errorMessage(error, 'Could not mark all notifications as read.') })
      return false
    } finally {
      if (session === currentSession) set({ isUpdating: false })
    }
  },
}))

export default useNotificationStore
