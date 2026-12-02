import { expect, it } from 'vitest'
import { buildRazorpayPrefill } from '../../../src/utils/razorpayPrefill'

it('prefills checkout from the logged-in user', () => {
  expect(buildRazorpayPrefill({
    name: '  Test User  ',
    phone: '9876543210',
    email: 'user@example.com',
  })).toEqual({
    name: 'Test User',
    contact: '+919876543210',
    email: 'user@example.com',
  })
})

it('preserves an existing country code and ignores missing contact details', () => {
  expect(buildRazorpayPrefill({ phone: '+91 98765 43210' }).contact).toBe('+919876543210')
  expect(buildRazorpayPrefill({ phone: '' })).toEqual({})
})
