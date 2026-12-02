export function buildRazorpayPrefill(user) {
  const digits = String(user?.phone ?? '').replace(/\D/g, '')
  const contact = digits.length === 10
    ? `+91${digits}`
    : digits.length >= 11 && digits.length <= 15
      ? `+${digits}`
      : null

  return {
    ...(user?.name?.trim() ? { name: user.name.trim() } : {}),
    ...(user?.email?.trim() ? { email: user.email.trim() } : {}),
    ...(contact ? { contact } : {}),
  }
}
