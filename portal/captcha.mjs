const tokenHeader = 'x-studio-captcha'
const verifyUrl = 'https://captcha.ddos-guard.net/siteverify'

export class CaptchaError extends Error {
  constructor(status, code, message, siteKey) {
    super(message)
    this.status = status
    this.body = { code, error: message, ...(siteKey ? { siteKey } : {}) }
  }
}

export function createStudioCaptcha({
  siteKey = process.env.DDG_CAPTCHA_SITE_KEY?.trim(),
  privateKey = process.env.DDG_CAPTCHA_PRIVATE_KEY?.trim(),
  hostname,
  fetchResponse = fetch,
} = {}) {
  if (!siteKey && !privateKey) return null
  if (!siteKey || !privateKey) throw new Error('Set both DDG_CAPTCHA_SITE_KEY and DDG_CAPTCHA_PRIVATE_KEY')

  function requireToken(request) {
    const token = request.headers[tokenHeader]
    if (!token) throw new CaptchaError(403, 'captcha_required', 'Пройдите проверку, чтобы продолжить.', siteKey)
    if (typeof token !== 'string' || !/^[!-~]{1,4096}$/.test(token) || token.includes(',')) {
      throw new CaptchaError(400, 'captcha_invalid', 'Проверка не пройдена. Пройдите её ещё раз.')
    }
    return token
  }

  return {
    siteKey,
    requireToken,
    async verify(request, signal) {
      const token = requireToken(request)

      const timeout = AbortSignal.timeout(5000)
      let result
      try {
        const response = await fetchResponse(verifyUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ response: token, private_key: privateKey }),
          redirect: 'error',
          signal: signal ? AbortSignal.any([timeout, signal]) : timeout,
        })
        if (!response.ok) await response.body?.cancel()
        else result = await response.json()
      } catch { /* The response below also covers network errors. */ }

      const codes = result?.['error-codes']
      const configurationError = Array.isArray(codes) && codes.some(code => ['missing-input-secret', 'invalid-input-secret', 'bad-request'].includes(code))
      if (typeof result?.success !== 'boolean' || configurationError) {
        throw new CaptchaError(503, 'captcha_unavailable', 'Сервис проверки временно недоступен. Попробуйте позже.')
      }
      const expectedHost = hostname ?? new URL(`http://${request.headers.host}`).hostname
      if (!result.success || typeof result.hostname !== 'string' || result.hostname.toLowerCase() !== expectedHost.toLowerCase()) {
        throw new CaptchaError(400, 'captcha_invalid', 'Проверка не пройдена или истекла. Пройдите её ещё раз.')
      }
    },
  }
}
