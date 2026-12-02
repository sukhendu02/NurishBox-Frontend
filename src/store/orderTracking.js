import { useEffect, useState } from 'react'
import { getAccessToken } from '../utils/token'

export function useOrderTracking(orderId) {
  const [update, setUpdate] = useState(null)

  useEffect(() => {
    const token = getAccessToken()
    if (!orderId || !token) return

    const source = new EventSource(
      `${import.meta.env.VITE_API_URL}/order/track/${encodeURIComponent(orderId)}?token=${encodeURIComponent(token)}`,
      { withCredentials: true },
    )

    const onUpdate = (event) => {
      try {
        const data = JSON.parse(event.data)
        setUpdate(data)
        if (data.isFinal) source.close()
      } catch {
        // Ignore malformed events; the order detail request remains authoritative.
      }
    }

    source.addEventListener('order_update', onUpdate)
    source.onerror = () => source.close()

    return () => source.close()
  }, [orderId])

  return update?.orderId === orderId ? update : null
}
