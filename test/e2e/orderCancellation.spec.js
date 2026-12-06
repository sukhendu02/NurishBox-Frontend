import { expect, test } from '@playwright/test'

const apiRoot = 'http://localhost:3000/api/v1'

async function setupOrder(page, { status = 'PREPARING', canCancel = true,
  remainingMs = 90_000, cancelError = null } = {}) {
  let calls = 0
  const order = { id: 'order-cancel-1', orderNumber: 'NB-CANCEL-1', status,
    canCancel, cancelBefore: new Date(Date.now() + remainingMs).toISOString(),
    placedAt: new Date(Date.now() - (120_000 - remainingMs)).toISOString(),
    totalAmt: 120, payment: { method: 'COD', status: 'PENDING' }, items: [] }
  await page.addInitScript(() => localStorage.setItem('nb_access_token', 'cancel-test-token'))
  await page.route(`${apiRoot}/**`, route => {
    const request = route.request()
    const path = new URL(request.url()).pathname.replace('/api/v1', '')
    const respond = (body, code = 200) => route.fulfill({ status: code,
      contentType: 'application/json', body: JSON.stringify(body) })
    if (path === '/user/my-orders') return respond({ success: true, data: [order],
      pagination: { totalPage: 1, hasNext: false } })
    if (path === '/order/my/order-cancel-1/cancel' && request.method() === 'POST') {
      calls += 1
      if (cancelError) return respond({ success: false, error: { code: 'ORDER_ALREADY_PICKED_UP', message: cancelError } }, 409)
      order.status = 'CANCELLED'
      order.canCancel = false
      order.payment.status = 'CANCELLED'
      return respond({ success: true, data: { orderId: order.id, status: 'CANCELLED' } })
    }
    if (path === '/user/me/addresses') return respond({ success: true, data: { allAddresses: [] } })
    if (path === '/user/me') return respond({ success: true, data: { name: 'Asha', phone: '9999999999' } })
    return respond({ data: {} })
  })
  await page.goto('/account/orders')
  return { order, get calls() { return calls } }
}

test('My Orders countdown requires confirmation and refreshes after cancellation', async ({ page }) => {
  const state = await setupOrder(page)
  const button = page.getByRole('button', { name: /Cancel Order · 1:/ })
  await expect(button).toBeVisible()
  await button.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(state.calls).toBe(0)
  await page.getByRole('button', { name: 'Keep Order' }).click()
  expect(state.calls).toBe(0)
  await expect(button).toBeVisible()
  await button.click()
  await page.getByRole('dialog').getByRole('button', { name: /Cancel Order ·/ }).click()
  await expect.poll(() => state.calls).toBe(1)
  await expect(page.getByRole('button', { name: 'View Order' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Cancel Order ·/ })).toHaveCount(0)
})

test('countdown disappears at expiry without sending a cancellation', async ({ page }) => {
  await page.clock.install({ time: new Date() })
  const state = await setupOrder(page, { remainingMs: 10_000 })
  await expect(page.getByRole('button', { name: /Cancel Order ·/ })).toBeVisible()
  await page.clock.fastForward(11_000)
  await expect(page.getByRole('button', { name: /Cancel Order ·/ })).toHaveCount(0)
  expect(state.calls).toBe(0)
})

test('accepted delivery keeps cancellation available', async ({ page }) => {
  await setupOrder(page, { status: 'PREPARING', canCancel: true })
  await expect(page.getByRole('button', { name: /Cancel Order ·/ })).toBeVisible()
  await page.getByRole('button', { name: /Cancel Order ·/ }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('server rejection stays visible in the confirmation popup', async ({ page }) => {
  const state = await setupOrder(page, { cancelError: 'This order has already been picked up' })
  await page.getByRole('button', { name: /Cancel Order ·/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: /Cancel Order ·/ }).click()
  await expect(page.getByRole('alert')).toHaveText('This order has already been picked up')
  expect(state.calls).toBe(1)
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('server pickup eligibility hides cancellation', async ({ page }) => {
  const state = await setupOrder(page, { status: 'PREPARED', canCancel: false })
  await expect(page.getByRole('button', { name: /Cancel Order ·/ })).toHaveCount(0)
  expect(state.calls).toBe(0)
})
