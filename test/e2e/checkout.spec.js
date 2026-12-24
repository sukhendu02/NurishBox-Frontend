import { expect, test } from '@playwright/test'

const apiRoot = 'http://localhost:3000/api/v1'
const savedAddress = {
  id: 'address-1', isDefault: true, kitchenId: 'kitchen-1', label: 'Home',
  receiversName: 'Test Customer', receiversPhone: '9999999999',
  line1: '1 Main Street', city: 'Delhi', state: 'Delhi', pincode: '110001',
}
const cart = {
  items: [{ id: 'line-1', quantity: 1, itemTotal: 200, product: { id: 'product-1', name: 'Test Meal', imageUrl: '', isAvailable: true } }],
  itemCount: 1, subtotal: 200, deliveryFee: 30, totalAmount: 230,
  freeDeliveryIn: 99, unavailableItems: [], couponDiscount: 0,
}
const order = {
  id: 'order-1', orderNumber: 'NB-1001', status: 'PLACED', totalAmount: 230,
  payment: { method: 'COD', status: 'PENDING' }, items: cart.items,
}

async function setupCheckout(page, { addresses = [savedAddress], cartData = cart, canOrder = true, status = 'serviceable', orderResponse, verifyResponse, razorpay = 'success', delayOrder = 0 } = {}) {
  const requests = { place: [], verify: [] }
  let pendingOrder = null
  await page.addInitScript(() => { localStorage.setItem('nb_access_token', 'checkout-test-token') })
  await page.route('https://checkout.razorpay.com/v1/checkout.js', async (route) => {
    await route.fulfill({ contentType: 'application/javascript', body: `
      window.Razorpay = class {
        constructor(options) { window.__razorpayOptions = options }
        open() {
          window.__razorpayOpened = true;
          if (${JSON.stringify(razorpay)} === 'success') {
            this.constructor.lastOptions = window.__razorpayOptions;
            window.__razorpayOptions.handler({ razorpay_order_id: 'rzp-order-1', razorpay_payment_id: 'rzp-payment-1', razorpay_signature: 'test-signature' });
          } else if (${JSON.stringify(razorpay)} === 'dismiss') {
            window.__razorpayOptions.modal.ondismiss();
          }
        }
      };
    ` })
  })
  await page.route(`${apiRoot}/**`, async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname.replace('/api/v1', '')
    const respond = (data, statusCode = 200) => route.fulfill({ status: statusCode, contentType: 'application/json', body: JSON.stringify(data) })
    if (path === '/user/me/addresses') return respond({ data: { allAddresses: addresses } })
    if (path === '/user/me') return respond({ success: true, data: { phone: '9999999999', name: 'Test Customer' } })
    if (path === '/menu') return respond({ data: [], pagination: { total: 0, page: 1, hasNextPage: false }, status, canOrder, kitchen: { id: 'kitchen-1' } })
    if (path === '/menu/suggested') return respond({ suggestedItems: [] })
    if (path === '/cart') return respond({ data: cartData })
    if (path === '/user/my-orders') return respond({ success: true, data: pendingOrder ? [pendingOrder] : [], pagination: { totalPage: 1, hasNext: false } })
    if (path === '/order/place-order' && request.method() === 'POST') {
      requests.place.push({ body: request.postDataJSON(), key: request.headers()['x-idempotency-key'] })
      if (delayOrder) await new Promise((resolve) => setTimeout(resolve, delayOrder))
      if (request.postDataJSON().paymentMethod === 'RAZORPAY') pendingOrder = {
        ...order, status: 'PENDING', placedAt: null,
        payment: { method: 'RAZORPAY', status: 'PENDING' },
        paymentMethod: 'RAZORPAY', paymentStatus: 'PENDING', canRetryPayment: true,
        paymentExpiresAt: new Date(Date.now() + 300_000).toISOString(),
      }
      return respond(orderResponse ?? { success: true, data: { order: request.postDataJSON().paymentMethod === 'RAZORPAY' ? pendingOrder : order, keyId: 'rzp-key', amount: 230, currency: 'INR', razorpayOrderId: 'rzp-order-1' } })
    }
    if (path === '/payment/verify' && request.method() === 'POST') {
      requests.verify.push(request.postDataJSON())
      return respond(verifyResponse ?? { success: true, data: { ...order, payment: { method: 'RAZORPAY', status: 'SUCCESS' } } })
    }
    if (path === '/order/order-1') return respond({ success: true, data: pendingOrder ?? order })
    if (path === '/order/track/order-1') return respond({ status: 'PLACED' })
    return respond({ data: {} })
  })
  await page.goto('/cart')
  return requests
}

async function chooseCash(page) {
  await page.getByRole('button', { name: 'Pay online' }).last().click()
  await page.getByRole('button', { name: 'Cash on delivery' }).last().click()
}

test('cash on delivery places one order and redirects to tracking', async ({ page }) => {
  const requests = await setupCheckout(page, { delayOrder: 300 })
  await chooseCash(page)
  await page.getByRole('button', { name: 'Place Order' }).last().click()
  await expect(page.getByRole('dialog', { name: 'Order placement status' })).toBeVisible()
  await expect(page.getByText('Your order is placed')).toBeVisible({ timeout: 8000 })
  await expect(page.getByText('Redirecting to tracking in 3s')).toBeVisible({ timeout: 8000 })
  await expect(page).toHaveURL(/\/account\/orders\/track\/order-1$/, { timeout: 10000 })
  expect(requests.place).toHaveLength(1)
  expect(requests.place[0].body).toMatchObject({ addressId: 'address-1', paymentMethod: 'COD' })
  expect(requests.place[0].key).toBeTruthy()
  expect(requests.verify).toHaveLength(0)
})

test('online payment verifies Razorpay response before tracking', async ({ page }) => {
  const requests = await setupCheckout(page)
  await page.getByRole('button', { name: 'Place Order' }).last().click()
  await expect(page).toHaveURL(/\/account\/orders\/track\/order-1$/, { timeout: 12000 })
  expect(requests.place).toHaveLength(1)
  expect(requests.place[0].body.paymentMethod).toBe('RAZORPAY')
  expect(requests.verify).toEqual([{
    orderId: 'order-1', razorpayOrderId: 'rzp-order-1',
    razorpayPaymentId: 'rzp-payment-1', razorpaySignature: 'test-signature',
  }])
  const prefill = await page.evaluate(() => window.__razorpayOptions?.prefill)
  expect(prefill.contact).toContain('9999999999')
})

test('checkout is blocked without a saved address', async ({ page }) => {
  const requests = await setupCheckout(page, { addresses: [] })
  await expect(page.getByText('Add a delivery address to place your order').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Place Order' }).last()).toBeDisabled()
  expect(requests.place).toHaveLength(0)
})

test('checkout is blocked when the kitchen cannot accept orders', async ({ page }) => {
  const requests = await setupCheckout(page, { canOrder: false, status: 'not_accepting' })
  await expect(page.getByText('Kitchen is not accepting orders right now').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Place Order' }).last()).toBeDisabled()
  expect(requests.place).toHaveLength(0)
})

test('checkout is blocked for unavailable items', async ({ page }) => {
  const requests = await setupCheckout(page, { cartData: { ...cart, unavailableItems: ['product-1'] } })
  await expect(page.getByText('Remove unavailable items to place your order').first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Place Order' }).last()).toBeDisabled()
  expect(requests.place).toHaveLength(0)
})

test('an empty cart cannot place an order', async ({ page }) => {
  const requests = await setupCheckout(page, { cartData: { ...cart, items: [], itemCount: 0, subtotal: 0, totalAmount: 0 } })
  await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Place Order' })).toHaveCount(0)
  const browse = page.getByRole('link', { name: 'Browse Menu' })
  await expect(browse).toBeInViewport()
  await page.setViewportSize({ width: 320, height: 568 })
  await expect(browse).toBeInViewport()
  await expect(page.getByRole('heading', { name: 'Your cart is empty' })).toBeInViewport()
  const emptyCart = page.getByRole('region', { name: 'Your cart is empty' })
  expect(await emptyCart.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  expect(requests.place).toHaveLength(0)
})

test('rapid double click sends only one order request', async ({ page }) => {
  const requests = await setupCheckout(page, { delayOrder: 500 })
  await chooseCash(page)
  await page.getByRole('button', { name: 'Place Order' }).last().evaluate((button) => {
    button.click()
    button.click()
  })
  await expect(page.getByRole('dialog', { name: 'Order placement status' })).toBeVisible()
  await expect(page.getByText('Your order is placed')).toBeVisible({ timeout: 8000 })
  expect(requests.place).toHaveLength(1)
})

test('order API rejection shows failure without opening payment', async ({ page }) => {
  const requests = await setupCheckout(page, { orderResponse: { success: false, error: { message: 'Kitchen is closed' } } })
  await page.getByRole('button', { name: 'Place Order' }).last().click()
  await expect(page.getByText('Kitchen is closed')).toBeVisible()
  expect(await page.evaluate(() => window.__razorpayOpened)).toBeUndefined()
  expect(requests.place).toHaveLength(1)
  expect(requests.verify).toHaveLength(0)
})

test('dismissed payment stays in My Orders while a new checkout remains available', async ({ page }) => {
  test.setTimeout(60000)
  const requests = await setupCheckout(page, { razorpay: 'dismiss' })
  await page.getByRole('button', { name: 'Place Order' }).last().click()
  await expect.poll(() => page.evaluate(() => window.__razorpayOpened)).toBe(true)
  await expect(page.getByRole('button', { name: 'Place Order' }).last()).toBeVisible()
  expect(requests.place).toHaveLength(1)
  expect(requests.verify).toHaveLength(0)
  await page.goto('/account/orders')
  await expect(page.locator('span:visible').filter({ hasText: 'Awaiting Payment' }).first()).toBeVisible()
  await page.goto('/cart')
  await chooseCash(page)
  await page.getByRole('button', { name: 'Place Order' }).last().click()
  await expect.poll(() => requests.place.length).toBe(2)
  expect(requests.place.map(({ body }) => body.paymentMethod)).toEqual(['RAZORPAY', 'COD'])
})

test('failed payment verification shows failure and does not navigate', async ({ page }) => {
  const requests = await setupCheckout(page, { verifyResponse: { success: false, error: { message: 'Payment could not be verified' } } })
  await page.getByRole('button', { name: 'Place Order' }).last().click()
  await expect(page.getByText('Payment could not be verified')).toBeVisible()
  await expect(page).toHaveURL(/\/cart$/)
  expect(requests.place).toHaveLength(1)
  expect(requests.verify).toHaveLength(1)
})
