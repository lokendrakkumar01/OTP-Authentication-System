export async function verifyMsg91AccessToken(accessToken) {
  if (!process.env.MSG91_AUTH_KEY) throw new Error('Set MSG91_AUTH_KEY in backend/.env to enable OTP sign-in.')
  const response = await fetch('https://api.msg91.com/api/v5/widget/verifyAccessToken', {
    method: 'POST',
    headers: { authkey: process.env.MSG91_AUTH_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ 'access-token': accessToken }),
  })
  const result = await response.json().catch(() => ({}))
  if (response.status === 401 || response.status === 403 || /authenticationfailure|invalid auth/i.test(String(result.message || ''))) {
    const error = new Error('MSG91 rejected the backend Auth Key. Check MSG91_AUTH_KEY in backend/.env, then restart the backend.')
    error.status = 503
    throw error
  }
  if (!response.ok || result.type !== 'success' || !result.message) throw new Error('MSG91 could not validate this OTP token.')
  return String(result.message)
}
