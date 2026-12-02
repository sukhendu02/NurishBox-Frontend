import { beforeEach, expect, it, vi } from 'vitest'
import { completeProfile, logout, sendOTP, verifyOTP } from '../../../src/api/auth.api'
import { saveTempToken } from '../../../src/utils/token'

const { post } = vi.hoisted(() => ({ post: vi.fn() }))
vi.mock('../../../src/api/axios', () => ({ default: { post } }))

beforeEach(() => {
  post.mockReset()
  sessionStorage.clear()
})

it('sends and verifies OTP with the expected request bodies', async () => {
  post.mockResolvedValue({ data: { ok: true } })
  await expect(sendOTP('9876543210')).resolves.toEqual({ data: { ok: true } })
  await verifyOTP('9876543210', '012345')
  expect(post).toHaveBeenNthCalledWith(1, '/auth/send-otp', { phone: '9876543210' })
  expect(post).toHaveBeenNthCalledWith(2, '/auth/verify-otp', { phone: '9876543210', otp: '012345' })
})

it('uses the temporary token for profile completion and forwards logout token', async () => {
  saveTempToken('temporary')
  await completeProfile('Alex', 'alex@example.com')
  await logout('refresh-token')
  expect(post).toHaveBeenNthCalledWith(1, '/auth/register-user',
    { name: 'Alex', email: 'alex@example.com' },
    { headers: { Authorization: 'Bearer temporary' } })
  expect(post).toHaveBeenNthCalledWith(2, '/auth/logout', { refreshToken: 'refresh-token' })
})

it('propagates API rejection', async () => {
  const error = new Error('network down')
  post.mockRejectedValue(error)
  await expect(sendOTP('9876543210')).rejects.toBe(error)
})
