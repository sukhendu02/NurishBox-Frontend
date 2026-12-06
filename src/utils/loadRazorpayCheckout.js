let loading

export function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay)
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => window.Razorpay ? resolve(window.Razorpay) : reject(new Error('Payment checkout is unavailable'))
    script.onerror = () => reject(new Error('Payment checkout is unavailable'))
    document.body.appendChild(script)
  }).catch(error => {
    loading = null
    throw error
  })
  return loading
}
