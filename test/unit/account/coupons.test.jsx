import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import Coupons from '../../../src/pages/account/Coupons.jsx'
import CouponCard from '../../../src/components/coupon/CouponCard.jsx'
import { getAvailableCoupons } from '../../../src/api/cart.api.js'

vi.mock('../../../src/api/cart.api.js', () => ({ getAvailableCoupons: vi.fn() }))

const personal = {
  id: 'personal', code: 'ONLYYOU', title: 'Your special offer',
  description: 'Enjoy a discount.', discountType: 'FLAT', discountValue: 100,
  minOrderValue: 300, endAt: null,
}
const publicOffer = { ...personal, id: 'public', code: 'WELCOME', title: 'Welcome offer' }

beforeEach(() => getAvailableCoupons.mockReset())
afterEach(() => vi.restoreAllMocks())

it('renders personalized coupons first and public coupons below', async () => {
  getAvailableCoupons.mockResolvedValue({ success: true, data: { userCoupon: [personal], availableCoupon: [publicOffer] } })
  render(<Coupons />)
  const privateGroup = await screen.findByRole('region', { name: 'Only for you' })
  const publicGroup = screen.getByRole('region', { name: 'Available Coupons' })
  expect(within(privateGroup).getByText('ONLYYOU')).toBeInTheDocument()
  expect(within(publicGroup).getByText('WELCOME')).toBeInTheDocument()
  expect(privateGroup.compareDocumentPosition(publicGroup) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  expect(screen.getAllByText('₹100 off')).toHaveLength(2)
})

it('shows a loading state followed by an empty state', async () => {
  getAvailableCoupons.mockResolvedValue({ success: true, data: { userCoupon: [], availableCoupon: [] } })
  render(<Coupons />)
  expect(screen.getByRole('status')).toBeInTheDocument()
  expect(await screen.findByText('No coupons available yet')).toBeInTheDocument()
  expect(screen.queryByText('Only for you')).not.toBeInTheDocument()
})

it('allows retry after a request fails and omits empty groups', async () => {
  getAvailableCoupons.mockRejectedValueOnce(new Error('Network error'))
    .mockResolvedValueOnce({ success: true, data: { userCoupon: [], availableCoupon: [publicOffer] } })
  render(<Coupons />)
  await screen.findByRole('alert')
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByText('WELCOME')).toBeInTheDocument()
  expect(screen.queryByText('Only for you')).not.toBeInTheDocument()
})

it('expands and collapses a long description without losing its line breaks', () => {
  // JSDOM does not calculate text layout. Simulate overflow on the preview.
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(100)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(60)
  const description = 'Terms and conditions\n- First point\n- Second point\n- Third point\n- Fourth point'
  render(<CouponCard offer={{ ...personal, description }} />)
  const button = screen.getByRole('button', { name: 'Read more' })
  const paragraph = document.getElementById(button.getAttribute('aria-controls'))
  expect(paragraph).toHaveClass('line-clamp-3', 'whitespace-pre-wrap')
  fireEvent.click(button)
  expect(paragraph).not.toHaveClass('line-clamp-3')
  expect(paragraph.textContent).toBe(description)
  fireEvent.click(screen.getByRole('button', { name: 'Read less' }))
  expect(paragraph).toHaveClass('line-clamp-3')
})

it('does not show Read more for a short description', () => {
  render(<CouponCard offer={personal} />)
  expect(screen.queryByRole('button', { name: 'Read more' })).not.toBeInTheDocument()
})
