import { expect, test } from '@playwright/test'

test('customer bell opens desktop dropdown and mobile full page with synchronized unread count', async ({ page }) => {
  test.setTimeout(90_000)
  const address = { id: 'address-1', isDefault: true, kitchenId: 'kitchen-1', label: 'Home', line1: '1 Main Street', city: 'Delhi', state: 'Delhi', pincode: '110001' }
  const notification = { id: 'notice-1', eventType: 'CUSTOMER_ORDER_PLACED', title: 'Order placed', body: 'Your order has been placed.', createdAt: '2026-12-24T10:00:00Z', readAt: null, data: {} }
  const older = Array.from({ length: 12 }, (_, index) => ({ ...notification, id: `older-${index}`, title: `Previous update ${index + 1}`, readAt: notification.createdAt }))

  await page.addInitScript(() => localStorage.setItem('nb_access_token', 'notification-test-token'))
  await page.route('**/api/v1/**', async route => {
    const path = new URL(route.request().url()).pathname.replace('/api/v1', '')
    const respond = body => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) })
    if (path === '/user/me/addresses') return respond({ success: true, data: { allAddresses: [address] } })
    if (path === '/user/me') return respond({ success: true, data: { id: 'customer-1', name: 'Test Customer' } })
    if (path === '/menu') return respond({ data: [], pagination: { total: 0, page: 1, hasNextPage: false }, status: 'serviceable', canOrder: true, kitchen: { id: 'kitchen-1' } })
    if (path === '/menu/suggested') return respond({ suggestedItems: [] })
    if (path === '/cart') return respond({ data: { items: [], itemCount: 0, subtotal: 0, totalAmount: 0, unavailableItems: [] } })
    if (path === '/notifications/unread-count') return respond({ success: true, unreadCount: notification.readAt ? 0 : 1 })
    if (path === '/notifications') return respond({ success: true, items: [notification, ...older], nextCursor: null, unreadCount: notification.readAt ? 0 : 1 })
    if (path === '/notifications/notice-1/read') {
      notification.readAt = new Date().toISOString()
      return respond({ success: true, notification, unreadCount: 0 })
    }
    return respond({ data: {} })
  })

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/cart')
  const bell = page.getByRole('button', { name: 'Notifications, 1 unread' })
  await expect(bell).toBeVisible({ timeout: 30_000 })
  await bell.click()
  const dropdown = page.getByRole('dialog', { name: 'Notifications' })
  await expect(dropdown.getByText('Order placed', { exact: true })).toBeVisible()
  await expect(dropdown.getByRole('link', { name: 'View all notifications' })).toHaveCount(0)
  await expect(dropdown.getByRole('group', { name: 'Notification filter' })).toHaveCount(0)
  const canScroll = await dropdown.getByRole('list').evaluate(list => {
    const container = list.parentElement
    container.scrollTop = container.scrollHeight
    return container.scrollHeight > container.clientHeight && container.scrollTop > 0
  })
  expect(canScroll).toBe(true)
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(dropdown).toBeHidden()
  await bell.click()
  await expect(page).toHaveURL(/\/notifications$/)
  await expect(page.getByRole('heading', { name: 'Notifications', exact: true })).toBeVisible()
  await expect(page.getByText('Order placed', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Profile' })).toHaveCount(0)
  await expect(page.getByRole('navigation')).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  await page.setViewportSize({ width: 768, height: 1024 })
  await expect(page.getByRole('heading', { name: 'Notifications', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Mark all as read' })).toHaveCount(0)
  await page.getByRole('button', { name: /Order placed/ }).click()
  await expect(page.getByText('0 unread', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Back' }).click()
  await expect(page).toHaveURL(/\/cart$/)
  await expect(page.getByRole('button', { name: 'Notifications', exact: true })).toBeVisible()
})
