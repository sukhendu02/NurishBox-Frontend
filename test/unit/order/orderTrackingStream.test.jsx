import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useOrderTracking } from '../../../src/store/orderTracking'

let sources

class FakeEventSource {
  constructor(url) {
    this.url = url
    this.listeners = {}
    this.close = vi.fn()
    sources.push(this)
  }

  addEventListener(name, callback) {
    this.listeners[name] = callback
  }

  emit(data) {
    this.listeners.order_update({ data: JSON.stringify(data) })
  }
}

beforeEach(() => {
  sources = []
  localStorage.setItem('nb_access_token', 'a token')
  vi.stubGlobal('EventSource', FakeEventSource)
})

afterEach(() => {
  localStorage.clear()
  vi.unstubAllGlobals()
})

it('applies live status events and closes the stream on a final status', () => {
  const { result, unmount } = renderHook(() => useOrderTracking('order-1'))
  expect(sources).toHaveLength(1)
  expect(sources[0].url).toContain('/order/track/order-1?token=a%20token')

  act(() => sources[0].emit({ orderId: 'order-1', status: 'PREPARING', isFinal: false }))
  expect(result.current.status).toBe('PREPARING')
  act(() => sources[0].emit({ orderId: 'order-1', status: 'DELIVERED', isFinal: true }))
  expect(result.current.status).toBe('DELIVERED')
  expect(sources[0].close).toHaveBeenCalledOnce()

  unmount()
  expect(sources[0].close).toHaveBeenCalledTimes(2)
})

it('does not show another order’s status after the route changes', () => {
  const { result, rerender } = renderHook(({ orderId }) => useOrderTracking(orderId), {
    initialProps: { orderId: 'order-1' },
  })
  act(() => sources[0].emit({ orderId: 'order-1', status: 'PREPARING' }))
  rerender({ orderId: 'order-2' })
  expect(result.current).toBeNull()
  expect(sources[0].close).toHaveBeenCalled()
  expect(sources).toHaveLength(2)
})
