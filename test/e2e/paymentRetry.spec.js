import { expect, test } from '@playwright/test'

const apiRoot = 'http://localhost:3000/api/v1'
test.describe.configure({ mode: 'serial' })
test.setTimeout(60_000)

async function setupRetry(page, { retryError = null, releaseError = false, verifyPending = false, paymentWindowMs = 120_000 } = {}) {
  const calls = { retry: [], release: [], verify: [], place: [] }
  const order = {
    id: 'order-retry-1', orderNumber: 'NB-RETRY-1', status: 'PENDING',
    paymentMethod: 'RAZORPAY', paymentStatus: 'FAILED', canRetryPayment: true,
    paymentExpiresAt: new Date(Date.now() + paymentWindowMs).toISOString(),
    createdAt: new Date().toISOString(), totalAmt: 190.5,
    payment: { method: 'RAZORPAY', status: 'FAILED' }, items: [],
  }
  await page.addInitScript(() => localStorage.setItem('nb_access_token', 'retry-test-token'))
  await page.route('https://checkout.razorpay.com/v1/checkout.js', route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.Razorpay = class {
      constructor(options) { window.__checkoutOptions = options }
      on(event, handler) { if (event === 'payment.failed') window.__paymentFailed = handler }
      open() { window.__checkoutOpened = true }
    }`,
  }))
  await page.route(`${apiRoot}/**`, route => {
    const request = route.request()
    const path = new URL(request.url()).pathname.replace('/api/v1', '')
    const respond = (body, status = 200) => route.fulfill({
      status, contentType: 'application/json', body: JSON.stringify(body),
    })
    if (path === '/user/me/addresses') return respond({ success: true, data: { allAddresses: [] } })
    if (path === '/user/me') return respond({ success: true, data: { name: 'Asha', phone: '9999999999' } })
    if (path === '/user/my-orders') return respond({ success: true, data: [order], pagination: { totalPage: 1, hasNext: false } })
    if (path === '/payment/order-retry-1/retry' && request.method() === 'POST') {
      calls.retry.push(request.postDataJSON())
      if (retryError) return respond({ success: false, error: { message: retryError } }, 409)
      order.canRetryPayment = false
      return respond({ success: true, data: {
        keyId: 'rzp_test_key', amount: 190.5, currency: 'INR', razorpayOrderId: 'rzp-order-original',
        retryLeaseUntil: '2026-12-05T13:00:30.000Z', order: { id: order.id, orderNumber: order.orderNumber },
      } })
    }
    if (path === '/payment/order-retry-1/retry/release' && request.method() === 'POST') {
      calls.release.push(request.postDataJSON())
      if (releaseError) return respond({ success: false, error: { message: 'Release unavailable' } }, 503)
      order.canRetryPayment = true
      return respond({ success: true, data: { released: true } })
    }
    if (path === '/payment/verify' && request.method() === 'POST') {
      calls.verify.push(request.postDataJSON())
      if (verifyPending) return respond({ success: false, error: { message: 'Verification pending' } }, 503)
      order.status = 'PLACED'
      order.paymentStatus = 'PAID'
      order.canRetryPayment = false
      return respond({ success: true, data: { ...order } })
    }
    if (path === '/order/place-order') {
      calls.place.push(request.postDataJSON())
      return respond({ success: false }, 500)
    }
    if (path === '/menu') return respond({ data: [], pagination: { total: 0, page: 1, hasNextPage: false } })
    if (path === '/menu/suggested') return respond({ suggestedItems: [] })
    if (path === '/cart') return respond({ data: { items: [], itemCount: 0, subtotal: 0, totalAmount: 0 } })
    return respond({ data: {} })
  })
  await page.goto('/account/orders')
  return calls
}

test('My Orders retry survives dismissal and confirms only the existing order', async ({ page }) => {
  const calls = await setupRetry(page)
  const button = page.getByRole('button', { name: 'Retry Payment' })
  await expect(button).toBeVisible()
  await button.click()
  await expect.poll(() => page.evaluate(() => window.__checkoutOpened)).toBe(true)
  await expect(page.getByRole('button', { name: 'Opening…' })).toBeDisabled()
  expect(calls.retry).toHaveLength(1)
  expect(calls.place).toHaveLength(0)

  await page.evaluate(() => window.__checkoutOptions.modal.ondismiss())
  await expect(button).toBeEnabled()
  expect(calls.release).toEqual([{ retryLeaseUntil: '2026-12-05T13:00:30.000Z' }])
  await button.click()
  await expect.poll(() => calls.retry.length).toBe(2)
  const options = await page.evaluate(() => ({
    orderId: window.__checkoutOptions.order_id,
    amount: window.__checkoutOptions.amount,
  }))
  expect(options).toEqual({ orderId: 'rzp-order-original', amount: 19050 })

  await page.evaluate(() => window.__checkoutOptions.handler({
    razorpay_order_id: 'rzp-order-original', razorpay_payment_id: 'pay-success', razorpay_signature: 'signature',
  }))
  await expect(page.getByText('Payment confirmed.')).toBeVisible()
  await expect(page.getByText('Placed', { exact: true }).last()).toBeVisible()
  await expect(button).toHaveCount(0)
  expect(calls.verify).toEqual([{
    orderId: 'order-retry-1', razorpayOrderId: 'rzp-order-original',
    razorpayPaymentId: 'pay-success', razorpaySignature: 'signature',
  }])
  expect(calls.place).toHaveLength(0)
})

test('server retry rejection does not open checkout or create an order', async ({ page }) => {
  const calls = await setupRetry(page, { retryError: 'Payment is still being verified' })
  await page.getByRole('button', { name: 'Retry Payment' }).click()
  await expect(page.getByRole('status').getByText('Payment is still being verified')).toBeVisible()
  expect(calls.retry).toHaveLength(1)
  expect(calls.place).toHaveLength(0)
  expect(await page.evaluate(() => Boolean(window.__checkoutOpened))).toBe(false)
})

test('release failure keeps retry unavailable and reports the uncertain state', async ({ page }) => {
  const calls = await setupRetry(page, { releaseError: true })
  await page.getByRole('button', { name: 'Retry Payment' }).click()
  await expect.poll(() => page.evaluate(() => window.__checkoutOpened)).toBe(true)
  await page.evaluate(() => window.__checkoutOptions.modal.ondismiss())
  await expect(page.getByRole('status').getByText(/Checking when retry is available/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Retry Payment' })).toHaveCount(0)
  expect(calls.release).toHaveLength(1)
  expect(calls.place).toHaveLength(0)
})

test('uncertain verification never claims payment success', async ({ page }) => {
  const calls = await setupRetry(page, { verifyPending: true })
  await page.getByRole('button', { name: 'Retry Payment' }).click()
  await expect.poll(() => page.evaluate(() => window.__checkoutOpened)).toBe(true)
  await page.evaluate(() => window.__checkoutOptions.handler({
    razorpay_order_id: 'rzp-order-original', razorpay_payment_id: 'pay-pending', razorpay_signature: 'signature',
  }))
  await expect(page.getByRole('status').getByText(/Payment is being checked/)).toBeVisible()
  await expect(page.getByText('Payment confirmed.')).toHaveCount(0)
  expect(calls.verify).toHaveLength(1)
  expect(calls.place).toHaveLength(0)
})
