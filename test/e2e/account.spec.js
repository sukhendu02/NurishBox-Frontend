import { expect, test } from '@playwright/test'
const accountExpect = expect.configure({ timeout: 15000 })
test.beforeEach(() => test.setTimeout(60000))

const apiRoot = 'http://localhost:3000/api/v1'
const address = { id: 'home', isDefault: true, label: 'Home', line1: '1 Main Street', city: 'Delhi', state: 'Delhi', pincode: '110001' }
const initialProfile = {
  name: 'Asha', phone: '9999999999', email: 'asha@example.com', isEmailVerified: true,
  dob: '1995-06-15T00:00:00.000Z', dietary_pref: 'veg', fitness_goal: 'maintenance',
}

async function setupAccount(page, { updateResponse } = {}) {
  const updates = []
  let profile = { ...initialProfile }
  await page.addInitScript(() => localStorage.setItem('nb_access_token', 'account-test-token'))
  await page.route(`${apiRoot}/**`, async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname.replace('/api/v1', '')
    const respond = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })
    if (path === '/user/me/addresses') return respond({ success: true, data: { allAddresses: [address] } })
    if (path === '/user/me' && request.method() === 'GET') return respond({ success: true, data: profile })
    if (path === '/user/me' && request.method() === 'PATCH') {
      const patch = request.postDataJSON()
      updates.push(patch)
      if (updateResponse) return respond(updateResponse)
      profile = { ...profile, ...patch }
      return respond({ success: true, data: profile })
    }
    if (path === '/menu') return respond({ data: [], pagination: { total: 0, page: 1, hasNextPage: false }, status: 'serviceable', canOrder: true, kitchen: { id: 'kitchen-1' } })
    if (path === '/menu/suggested') return respond({ suggestedItems: [] })
    if (path === '/cart') return respond({ data: { items: [], itemCount: 0, subtotal: 0, totalAmount: 0 } })
    return respond({ data: {} })
  })
  await page.goto('/account')
  return updates
}

test('account overview loads the signed in profile and opens settings', async ({ page }) => {
  await setupAccount(page)
  await accountExpect(page.getByRole('complementary').getByText('Asha')).toBeVisible()
  await accountExpect(page.getByRole('complementary').getByText('+91-9999999999')).toBeVisible()
  await page.getByRole('link', { name: /Edit/ }).last().click()
  await expect(page).toHaveURL(/\/account\/settings$/)
  await accountExpect(page.getByPlaceholder('Your name').last()).toHaveValue('Asha')
  await expect(page.getByRole('button', { name: 'Save Changes' })).toHaveCount(0)
})

test('settings saves profile edits and retains the server result', async ({ page }) => {
  const updates = await setupAccount(page)
  await page.getByRole('complementary').getByRole('link', { name: 'Settings' }).click()
  await page.getByPlaceholder('Your name').last().fill('Asha Rao')
  await page.getByRole('button', { name: 'Vegan' }).click()
  await page.getByRole('button', { name: 'Save Changes' }).click()
  await expect.poll(() => updates.length).toBe(1)
  expect(updates[0]).toMatchObject({ name: 'Asha Rao', dietary_pref: 'vegan', fitness_goal: 'maintenance' })
  await page.getByRole('complementary').getByRole('link', { name: 'Overview' }).click()
  await accountExpect(page.getByRole('complementary').getByText('Asha Rao')).toBeVisible()
})

test('a rejected profile edit shows the error and preserves the saved profile', async ({ page }) => {
  const updates = await setupAccount(page, { updateResponse: { success: false, error: { message: 'Name rejected' } } })
  await page.getByRole('complementary').getByRole('link', { name: 'Settings' }).click()
  await page.getByPlaceholder('Your name').last().fill('Bad Name')
  await page.getByRole('button', { name: 'Save Changes' }).click()
  await expect(page.getByText('Name rejected').last()).toBeVisible()
  expect(updates).toHaveLength(1)
  await page.getByRole('complementary').getByRole('link', { name: 'Overview' }).click()
  await accountExpect(page.getByRole('complementary').getByText('Asha')).toBeVisible()
})

test('logout removes credentials and returns to login', async ({ page }) => {
  await setupAccount(page)
  await page.getByRole('button', { name: 'Logout' }).last().click()
  await expect(page).toHaveURL(/\/login$/)
  expect(await page.evaluate(() => localStorage.getItem('nb_access_token'))).toBeNull()
})
