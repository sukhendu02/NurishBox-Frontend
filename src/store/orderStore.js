import { create } from 'zustand'
import { placeOrder, verifyPayment, getOrderDetail, cancelOrder } from '../api/order.api'
import toast from 'react-hot-toast'

const useOrderStore = create((set) => ({
  currentOrder: null,
  orders: [],
  isPlacing: false,
  isVerifying: false,
  checkoutStatus: null,
  error: null,

  placeOrderAction: async (payload, idemKey) => {
    try {
      set({ checkoutStatus: 'loading', isPlacing: true, currentOrder: null, error: null })
      const response = await placeOrder(payload, idemKey)

      if (response.success) {
        set({ currentOrder: response.data.order ?? response.data })

        if (payload.paymentMethod === 'COD') {
          set({ checkoutStatus: 'success' })
        } else if (payload.paymentMethod === 'RAZORPAY') {
          if (response.data.order?.status !== 'PENDING') {
            set({ checkoutStatus: 'success' })
            return null
          }
          set({ checkoutStatus: null })
        }

        return response.data
      } else {
        set({ checkoutStatus: 'failed', error: response.error?.message })
        return null
      }
    } catch (error) {
      set({ checkoutStatus: 'failed', error: error.message })
      return null
    } finally {
      set({ isPlacing: false })
    }
  },

  verifyPaymentAction: async (verifyData) => {
    try {
      set({ isVerifying: true, checkoutStatus: 'loading', error: null })
      const response = await verifyPayment(verifyData)

      if (response.success) {
        set({ currentOrder: response.data, checkoutStatus: 'success' })
      } else {
        set({ checkoutStatus: 'failed', error: response.error?.message })
      }
    } catch (error) {
      set({ checkoutStatus: 'failed', error: error.message })
    } finally {
      set({ isVerifying: false })
    }
  },


  fetchOrderDetail: async (orderId) => {
    try {
      const response = await getOrderDetail(orderId)
      if (response.success) {
        set({ currentOrder: response.data })
      }
    } catch (error) {
      console.error('Failed to fetch order detail:', error)
    }
  },

  cancelOrderAction: async (orderId) => {
    try {
      const response = await cancelOrder(orderId)
      if (response.success) {
        set({ currentOrder: response.data })
        toast.success('Order cancelled', {
          style: { background: '#0D9E7E', color: 'white' },
        })
        return true
      } else {
        toast.error(response.error?.message || 'Failed to cancel order', {
          style: { background: '#ef4444', color: 'white' },
        })
        return false
      }
    } catch (error) {
      toast.error(error.message || 'Failed to cancel order', {
        style: { background: '#ef4444', color: 'white' },
      })
      return false
    }
  },

  resetCheckout: () => {
    set({ checkoutStatus: null, currentOrder: null, error: null })
  },
})



)



export default useOrderStore
